package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.DraftProperties;
import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.draft.RecipeDraftDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.RecipeDraftMapper;
import hexletstd.mypet.receiptbook.model.RecipeDraft;
import hexletstd.mypet.receiptbook.model.RecipeDraftScreenshot;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.repository.RecipeDraftRepository;
import hexletstd.mypet.receiptbook.repository.RecipeDraftScreenshotRepository;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Временные рецепты (черновики) со скриншотами.
 * <p>
 * Черновик принадлежит одному пользователю, живёт ограниченное время и удаляется
 * планировщиком вместе с файлами. Разбор скриншотов появится отдельным этапом;
 * сервис пока хранит только изображения.
 */
@Service
@Transactional(readOnly = true)
@Slf4j
public class RecipeDraftService {
	private static final int MAX_PAGE_SIZE = 50;
	private final RecipeDraftRepository draftRepository;
	private final RecipeDraftScreenshotRepository screenshotRepository;
	private final RecipeDraftMapper draftMapper;
	private final FileStorageService fileStorageService;
	private final NotificationService notificationService;
	private final DraftProperties properties;

	public RecipeDraftService(
			RecipeDraftRepository draftRepository,
			RecipeDraftScreenshotRepository screenshotRepository,
			RecipeDraftMapper draftMapper,
			FileStorageService fileStorageService,
			NotificationService notificationService,
			DraftProperties properties
	) {
		this.draftRepository = draftRepository;
		this.screenshotRepository = screenshotRepository;
		this.draftMapper = draftMapper;
		this.fileStorageService = fileStorageService;
		this.notificationService = notificationService;
		this.properties = properties;
	}

	/**
	 * Создаёт пустой черновик текущего пользователя.
	 *
	 * @param currentUser текущий пользователь
	 * @return созданный черновик
	 */
	@Transactional
	public RecipeDraftDTO create(User currentUser) {
		long drafts = draftRepository.countByAuthorId(currentUser.getId());
		if (drafts >= properties.getMaxDrafts()) {
			throw new BadRequestException("Maximum number of drafts per user is " + properties.getMaxDrafts());
		}
		RecipeDraft draft = new RecipeDraft();
		draft.setAuthor(currentUser);
		return toDTO(draftRepository.save(draft));
	}

	/**
	 * Возвращает черновики текущего пользователя, новые первыми.
	 *
	 * @param currentUser текущий пользователь
	 * @param page номер страницы, начиная с 1
	 * @param size размер страницы
	 * @return страница черновиков
	 */
	public PageDTO<RecipeDraftDTO> findAll(User currentUser, int page, int size) {
		Pageable pageable = PageRequest.of(
				Math.max(page, 1) - 1,
				Math.clamp(size, 1, MAX_PAGE_SIZE),
				Sort.by(Sort.Direction.DESC, "createdAt")
		);
		Page<RecipeDraft> drafts = draftRepository.findByAuthorId(currentUser.getId(), pageable);
		return PageDTO.of(
				drafts.getContent().stream().map(this::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				drafts.getTotalElements()
		);
	}

	/**
	 * Возвращает черновик текущего пользователя.
	 *
	 * @param id идентификатор черновика
	 * @param currentUser текущий пользователь
	 * @return черновик
	 */
	public RecipeDraftDTO findById(Long id, User currentUser) {
		return toDTO(findOwned(id, currentUser));
	}

	/**
	 * Добавляет скриншот в конец черновика.
	 *
	 * @param id идентификатор черновика
	 * @param file изображение
	 * @param currentUser текущий пользователь
	 * @return обновлённый черновик
	 */
	@Transactional
	public RecipeDraftDTO addScreenshot(Long id, MultipartFile file, User currentUser) {
		RecipeDraft draft = findOwned(id, currentUser);
		long screenshots = screenshotRepository.countByDraftId(draft.getId());
		if (screenshots >= properties.getMaxScreenshots()) {
			throw new BadRequestException(
					"Maximum number of screenshots per draft is " + properties.getMaxScreenshots()
			);
		}
		checkStorageQuota(currentUser, file);
		StoredImage stored =
				fileStorageService.storeImage(file, properties.getMaxFileBytes(), properties.getMaxFileDimension());
		try {
			RecipeDraftScreenshot screenshot = new RecipeDraftScreenshot();
			screenshot.setDraft(draft);
			screenshot.setUrl(stored.url());
			screenshot.setSizeBytes(stored.sizeBytes());
			screenshot.setSortOrder(nextSortOrder(draft.getId()));
			screenshotRepository.save(screenshot);
			draft.getScreenshots().add(screenshot);
			return toDTO(draft);
		} catch (RuntimeException e) {
			fileStorageService.deleteByUrl(stored.url());
			throw e;
		}
	}

	/**
	 * Удаляет скриншот черновика вместе с файлом.
	 *
	 * @param id идентификатор черновика
	 * @param screenshotId идентификатор скриншота
	 * @param currentUser текущий пользователь
	 * @return обновлённый черновик
	 */
	@Transactional
	public RecipeDraftDTO removeScreenshot(Long id, Long screenshotId, User currentUser) {
		RecipeDraft draft = findOwned(id, currentUser);
		RecipeDraftScreenshot screenshot = screenshotRepository
			.findByIdAndDraftId(screenshotId, draft.getId())
		 .orElseThrow(() -> new ResourceNotFoundException("Screenshot with id "
		 		+ screenshotId
		 		+ " not found"));
		String url = screenshot.getUrl();
		draft.getScreenshots().remove(screenshot);
		screenshotRepository.delete(screenshot);
		screenshotRepository.flush();
		fileStorageService.deleteByUrl(url);
		return toDTO(draft);
	}

	/**
	 * Удаляет черновик вместе со всеми скриншотами.
	 *
	 * @param id идентификатор черновика
	 * @param currentUser текущий пользователь
	 */
	@Transactional
	public void delete(Long id, User currentUser) {
		RecipeDraft draft = findOwned(id, currentUser);
		List<String> urls = screenshotUrls(draft);
		draftRepository.delete(draft);
		draftRepository.flush();
		urls.forEach(fileStorageService::deleteByUrl);
	}

	/**
	 * Удаляет просроченные черновики и их файлы.
	 */
	@Scheduled(cron = "${app.drafts.cleanup-cron:0 30 3 * * *}")
	@Transactional
	public void deleteExpired() {
		LocalDateTime threshold = LocalDateTime.now().minusDays(properties.getTtlDays());
		List<RecipeDraft> expired = draftRepository.findByCreatedAtBefore(threshold);
		if (expired.isEmpty()) {
			return;
		}
		List<String> urls = new ArrayList<>();
		expired.forEach(draft -> urls.addAll(screenshotUrls(draft)));
		draftRepository.deleteAll(expired);
		draftRepository.flush();
		urls.forEach(fileStorageService::deleteByUrl);
		log.info("Deleted {} expired recipe drafts and {} screenshots", expired.size(), urls.size());
	}

	/**
	 * Напоминает о черновиках, которые удалятся в ближайшие дни.
	 */
	@Scheduled(cron = "${app.drafts.notify-cron:0 0 9 * * *}")
	@Transactional
	public void notifyExpiring() {
		LocalDateTime now = LocalDateTime.now();
		LocalDateTime from = now.minusDays(properties.getTtlDays());
		LocalDateTime to = from.plusDays(properties.getNotifyDaysBefore());
		List<RecipeDraft> expiring = draftRepository.findByCreatedAtBetween(from, to);
		for (RecipeDraft draft : expiring) {
			LocalDateTime expiresAt = expiresAt(draft);
			if (!expiresAt.isAfter(now)) {
				continue;
			}
			long minutesLeft = Duration.between(now, expiresAt).toMinutes();
			long daysLeft = minutesLeft / (24 * 60) + (minutesLeft % (24 * 60) == 0 ? 0 : 1);
			notificationService.draftExpiring(draft, daysLeft);
		}
	}

	private void checkStorageQuota(User currentUser, MultipartFile file) {
		if (file == null || file.isEmpty()) {
			return;
		}
		Long used = screenshotRepository.sumSizeBytesByAuthorId(currentUser.getId());
		long usedBytes = used == null ? 0 : used;
		if (usedBytes + file.getSize() > properties.getMaxTotalBytes()) {
			throw new BadRequestException("Draft screenshots storage limit exceeded");
		}
	}

	private int nextSortOrder(Long draftId) {
		Integer max = screenshotRepository.maxSortOrder(draftId);
		return max == null ? 1 : max + 1;
	}

	private List<String> screenshotUrls(RecipeDraft draft) {
		return draft.getScreenshots().stream().map(RecipeDraftScreenshot::getUrl).toList();
	}

	private RecipeDraft findOwned(Long id, User currentUser) {
		return draftRepository
			.findByIdAndAuthorId(id, currentUser.getId())
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe draft with id " + id + " not found"));
	}

	private RecipeDraftDTO toDTO(RecipeDraft draft) {
		RecipeDraftDTO dto = draftMapper.toDTO(draft);
		dto.setExpiresAt(expiresAt(draft));
		return dto;
	}

	private LocalDateTime expiresAt(RecipeDraft draft) {
		return draft.getCreatedAt() == null ? null : draft.getCreatedAt().plusDays(properties.getTtlDays());
	}
}
