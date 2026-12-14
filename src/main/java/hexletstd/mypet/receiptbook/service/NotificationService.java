package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.notification.NotificationDTO;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.Notification;
import hexletstd.mypet.receiptbook.model.Proposal;
import hexletstd.mypet.receiptbook.model.RecipeDraft;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookPermission;
import hexletstd.mypet.receiptbook.model.enums.NotificationTargetType;
import hexletstd.mypet.receiptbook.model.enums.NotificationType;
import hexletstd.mypet.receiptbook.model.enums.ProposalStatus;
import hexletstd.mypet.receiptbook.repository.BookCollaboratorRepository;
import hexletstd.mypet.receiptbook.repository.NotificationRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * In-app уведомления.
 */
@Service
@Transactional(readOnly = true)
public class NotificationService {
	private static final DateTimeFormatter DRAFT_DATE =
			DateTimeFormatter.ofPattern("d MMMM", Locale.forLanguageTag("ru"));
	private final NotificationRepository notificationRepository;
	private final BookCollaboratorRepository collaboratorRepository;

	public NotificationService(
			NotificationRepository notificationRepository,
			BookCollaboratorRepository collaboratorRepository
	) {
		this.notificationRepository = notificationRepository;
		this.collaboratorRepository = collaboratorRepository;
	}

	@Transactional
	public void proposalCreated(Proposal proposal) {
		Set<User> recipients = new HashSet<>();
		recipients.add(proposal.getTargetRecipe().getBook().getAuthor());
		for (BookCollaborator collaborator :
				collaboratorRepository.findByBookId(proposal.getTargetRecipe().getBook().getId())) {
			if (BookAccess.normalize(collaborator.getPermissions()).contains(BookPermission.WRITE)) {
				recipients.add(collaborator.getUser());
			}
		}
		recipients.remove(proposal.getProposer());
		for (User recipient : recipients) {
			create(
					recipient,
					NotificationType.PROPOSAL_CREATED,
					"Новое предложение к рецепту «" + proposal.getTargetRecipe().getTitle() + "»",
					NotificationTargetType.PROPOSAL,
					proposal.getId()
			);
		}
	}

	@Transactional
	public void proposalDecided(Proposal proposal) {
		if (proposal.getStatus() == ProposalStatus.ACCEPTED) {
			create(
					proposal.getProposer(),
					NotificationType.PROPOSAL_ACCEPTED,
					"Предложение к рецепту «" + proposal.getTargetRecipe().getTitle() + "» принято",
					NotificationTargetType.PROPOSAL,
					proposal.getId()
			);
		} else if (proposal.getStatus() == ProposalStatus.REJECTED) {
			create(
					proposal.getProposer(),
					NotificationType.PROPOSAL_REJECTED,
					"Предложение к рецепту «" + proposal.getTargetRecipe().getTitle() + "» отклонено",
					NotificationTargetType.PROPOSAL,
					proposal.getId()
			);
		}
	}

	@Transactional
	public void collaboratorAdded(BookCollaborator collaborator) {
		create(
				collaborator.getUser(),
				NotificationType.COLLABORATOR_ADDED,
				"Вас добавили со-автором книги «" + collaborator.getBook().getTitle() + "»",
				NotificationTargetType.BOOK,
				collaborator.getBook().getId()
		);
	}

	/**
	 * Напоминает о скором удалении черновика.
	 * <p>
	 * Уведомление не создаётся, если по этому черновику уже есть непрочитанное
	 * напоминание: иначе за неделю их накопилось бы по одному в день на каждый черновик.
	 *
	 * @param draft черновик
	 * @param daysLeft сколько дней осталось до удаления
	 */
	@Transactional
	public void draftExpiring(RecipeDraft draft, long daysLeft) {
		boolean alreadyNotified = notificationRepository.existsByUserIdAndTypeAndTargetTypeAndTargetIdAndReadAtIsNull(
				draft.getAuthor().getId(),
				NotificationType.DRAFT_EXPIRING,
				NotificationTargetType.RECIPE_DRAFT,
				draft.getId()
		);
		if (alreadyNotified) {
			return;
		}
		long screenshots = draft.getScreenshots().size();
		String payload = "Черновик с "
				+ screenshots
				+ " "
				+ plural(screenshots, "скриншотом", "скриншотами", "скриншотами")
				+ " от "
				+ DRAFT_DATE.format(draft.getCreatedAt())
				+ " удалится "
				+ deadline(daysLeft);
		create(
				draft.getAuthor(),
				NotificationType.DRAFT_EXPIRING,
				payload,
				NotificationTargetType.RECIPE_DRAFT,
				draft.getId()
		);
	}

	private static String deadline(long daysLeft) {
		if (daysLeft <= 0) {
			return "сегодня";
		}
		if (daysLeft == 1) {
			return "завтра";
		}
		return "через " + daysLeft + " " + plural(daysLeft, "день", "дня", "дней");
	}

	private static String plural(long value, String one, String few, String many) {
		long mod100 = Math.abs(value) % 100;
		if (mod100 >= 11 && mod100 <= 14) {
			return many;
		}
		long mod10 = mod100 % 10;
		if (mod10 == 1) {
			return one;
		}
		if (mod10 >= 2 && mod10 <= 4) {
			return few;
		}
		return many;
	}

	public PageDTO<NotificationDTO> findAll(User currentUser, int page, int size) {
		Pageable pageable = PageRequest.of(
				Math.max(page, 1) - 1,
				Math.clamp(size, 1, 50),
				Sort.by(Sort.Direction.DESC, "createdAt")
		);
		Page<Notification> notifications =
				notificationRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId(), pageable);
		return PageDTO.of(
				notifications.getContent().stream().map(this::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				notifications.getTotalElements()
		);
	}

	public long unreadCount(User currentUser) {
		return notificationRepository.countByUserIdAndReadAtIsNull(currentUser.getId());
	}

	@Transactional
	public NotificationDTO markRead(Long id, User currentUser) {
		Notification notification = notificationRepository
			.findByIdAndUserId(id, currentUser.getId())
		 .orElseThrow(() -> new ResourceNotFoundException("Notification with id " + id + " not found"));
		if (notification.getReadAt() == null) {
			notification.setReadAt(Instant.now());
		}
		return toDTO(notification);
	}

	@Transactional
	public void markAllRead(User currentUser) {
		notificationRepository.markAllRead(currentUser.getId(), Instant.now());
	}

	private void create(
			User user,
			NotificationType type,
			String payload,
			NotificationTargetType targetType,
			Long targetId
	) {
		Notification notification = new Notification();
		notification.setUser(user);
		notification.setType(type);
		notification.setPayload(payload);
		notification.setTargetType(targetType);
		notification.setTargetId(targetId);
		notificationRepository.save(notification);
	}

	private NotificationDTO toDTO(Notification notification) {
		NotificationDTO dto = new NotificationDTO();
		dto.setId(notification.getId());
		dto.setType(notification.getType());
		dto.setPayload(notification.getPayload());
		dto.setTargetType(notification.getTargetType());
		dto.setTargetId(notification.getTargetId());
		dto.setCreatedAt(notification.getCreatedAt());
		dto.setReadAt(notification.getReadAt());
		return dto;
	}
}
