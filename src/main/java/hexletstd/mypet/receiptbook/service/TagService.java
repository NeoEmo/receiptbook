package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.tag.TagCreateDTO;
import hexletstd.mypet.receiptbook.dto.tag.TagDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.TagMapper;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.TagRepository;
import hexletstd.mypet.receiptbook.util.LikePattern;
import hexletstd.mypet.receiptbook.util.SearchLimits;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class TagService {
	private final TagRepository tagRepository;
	private final TagMapper tagMapper;

	public TagService(TagRepository tagRepository, TagMapper tagMapper) {
		this.tagRepository = tagRepository;
		this.tagMapper = tagMapper;
	}

	public List<TagDTO> search(String q, int limit, User currentUser) {
		Pageable pageable = PageRequest.of(0, SearchLimits.clamp(limit), Sort.by(Sort.Direction.ASC, "title"));
		return tagMapper.toDTOList(tagRepository.searchVisible(
				LikePattern.contains(q == null ? "" : q),
				currentUser == null ? null : currentUser.getId(),
				currentUser != null && currentUser.getRole() == Role.ADMIN,
				BookVisibility.PUBLIC,
				pageable
		));
	}

	/**
	 * Возвращает тег по идентификатору, если он виден пользователю.
	 *
	 * @param id идентификатор тега
	 * @param currentUser текущий пользователь или {@code null} для гостя
	 * @return DTO тега
	 * @throws hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException если тег не найден
	 */
	public TagDTO findById(Long id, User currentUser) {
		return tagMapper.toDTO(tagRepository
			.findVisibleById(
				 id,
				 currentUser == null ? null : currentUser.getId(),
				 currentUser != null && currentUser.getRole() == Role.ADMIN,
				 BookVisibility.PUBLIC
		 )
		 .orElseThrow(() -> new ResourceNotFoundException("Tag with id " + id + " not found"))
		);
	}

	@Transactional
	public TagDTO create(TagCreateDTO dto) {
		String title = dto.getTitle() == null ? null : dto.getTitle().trim();
		if (title == null || title.isBlank()) {
			throw new BadRequestException("Tag title must not be blank");
		}
		if (tagRepository.existsByTitleIgnoreCase(title)) {
			throw new ResourceAlreadyExistsException("Tag with title \"" + title + "\" already exists");
		}

		Tag tag = tagMapper.toEntity(dto);
		tag.setTitle(title);
		return tagMapper.toDTO(tagRepository.save(tag));
	}
}
