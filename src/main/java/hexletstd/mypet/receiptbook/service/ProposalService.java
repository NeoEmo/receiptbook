package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalCreateDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipePatchDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ConflictException;
import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.Proposal;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.ProposalStatus;
import hexletstd.mypet.receiptbook.repository.ProposalRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import org.openapitools.jackson.nullable.JsonNullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Предложения изменений рецептов.
 */
@Service
@Transactional(readOnly = true)
public class ProposalService {
	private final ProposalRepository proposalRepository;
	private final RecipeRepository recipeRepository;
	private final RecipeService recipeService;
	private final BookAccess bookAccess;
	private final ObjectMapper objectMapper;
	private final NotificationService notificationService;

	public ProposalService(
			ProposalRepository proposalRepository,
			RecipeRepository recipeRepository,
			RecipeService recipeService,
			BookAccess bookAccess,
			ObjectMapper objectMapper,
			NotificationService notificationService
	) {
		this.proposalRepository = proposalRepository;
		this.recipeRepository = recipeRepository;
		this.recipeService = recipeService;
		this.bookAccess = bookAccess;
		this.objectMapper = objectMapper;
		this.notificationService = notificationService;
	}

	/**
	 * Создаёт предложение изменений рецепта.
	 *
	 * @param recipeId идентификатор рецепта
	 * @param dto данные предложения
	 * @param currentUser текущий пользователь
	 * @return созданное предложение
	 */
	@Transactional
	public ProposalDTO create(Long recipeId, ProposalCreateDTO dto, User currentUser) {
		Recipe recipe = findRecipe(recipeId);
		Book book = recipe.getBook();
		bookAccess.checkRead(book, currentUser);
		User proposer = bookAccess.requireUser(currentUser);

		if (book.getVisibility() != BookVisibility.PUBLIC) {
			throw new BadRequestException("Proposals are accepted only for public books");
		}
		if (bookAccess.isOwner(book, proposer)) {
			throw new BadRequestException("Book owner edits the recipe directly");
		}
		if (!hasAnyChange(dto.getPayload())) {
			throw new BadRequestException("Proposal payload must contain at least one change");
		}
		if (proposalRepository.existsByTargetRecipeIdAndProposerIdAndStatus(
				recipeId,
				proposer.getId(),
				ProposalStatus.PENDING
		)) {
			throw new ResourceAlreadyExistsException("Pending proposal already exists");
		}

		Proposal proposal = new Proposal();
		proposal.setTargetRecipe(recipe);
		proposal.setProposer(proposer);
		proposal.setBaseVersion(recipe.getVersion() == null ? 0L : recipe.getVersion());
		proposal.setPayload(writePayload(dto.getPayload()));
		proposal.setComment(dto.getComment());
		proposal.setStatus(ProposalStatus.PENDING);
		Proposal saved = proposalRepository.save(proposal);
		notificationService.proposalCreated(saved);
		return toDTO(saved);
	}

	/**
	 * Возвращает предложения рецепта.
	 *
	 * @param recipeId идентификатор рецепта
	 * @param page номер страницы с 1
	 * @param size размер страницы
	 * @param currentUser текущий пользователь
	 * @return страница предложений
	 */
	public PageDTO<ProposalDTO> findByRecipe(Long recipeId, int page, int size, User currentUser) {
		Recipe recipe = findRecipe(recipeId);
		bookAccess.checkRead(recipe.getBook(), currentUser);
		User user = bookAccess.requireUser(currentUser);
		Pageable pageable = PageRequest.of(
				Math.max(page, 1) - 1,
				Math.clamp(size, 1, 50),
				Sort.by(Sort.Direction.DESC, "createdAt")
		);

		Page<Proposal> proposals = bookAccess.canWrite(recipe.getBook(), user)
				? proposalRepository.findByTargetRecipeId(recipeId, pageable)
				: proposalRepository.findByTargetRecipeIdAndProposerId(recipeId, user.getId(), pageable);
		var items = proposals.getContent().stream().map(this::toDTO).toList();
		return PageDTO.of(
				items,
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				proposals.getTotalElements()
		);
	}

	/**
	 * Возвращает предложение по идентификатору.
	 *
	 * @param id идентификатор предложения
	 * @param currentUser текущий пользователь
	 * @return предложение
	 */
	public ProposalDTO findById(Long id, User currentUser) {
		Proposal proposal = findEntity(id);
		User user = bookAccess.requireUser(currentUser);
		if (!canView(proposal, user)) {
			throw new ForbiddenException("You don't have permission to view this proposal");
		}
		return toDTO(proposal);
	}

	/**
	 * Принимает предложение и применяет изменения.
	 *
	 * @param id идентификатор предложения
	 * @param currentUser текущий пользователь
	 * @return обновлённое предложение
	 */
	@Transactional(noRollbackFor = ConflictException.class)
	public ProposalDTO accept(Long id, User currentUser) {
		Proposal proposal = findEntity(id);
		checkDecisionAccess(proposal, currentUser);
		requirePending(proposal);

		Recipe recipe = proposal.getTargetRecipe();
		Long currentVersion = recipe.getVersion() == null ? 0L : recipe.getVersion();
		if (!Objects.equals(proposal.getBaseVersion(), currentVersion)) {
			proposal.setStatus(ProposalStatus.CONFLICTED);
			decide(proposal, currentUser);
			throw new ConflictException("Proposal conflicts with the current recipe version");
		}

		recipeService.update(recipe.getId(), readPayload(proposal.getPayload()), currentUser);
		proposal.setStatus(ProposalStatus.ACCEPTED);
		decide(proposal, currentUser);
		notificationService.proposalDecided(proposal);
		return toDTO(proposal);
	}

	/**
	 * Отклоняет предложение.
	 *
	 * @param id идентификатор предложения
	 * @param currentUser текущий пользователь
	 * @return обновлённое предложение
	 */
	@Transactional
	public ProposalDTO reject(Long id, User currentUser) {
		Proposal proposal = findEntity(id);
		checkDecisionAccess(proposal, currentUser);
		requirePending(proposal);
		proposal.setStatus(ProposalStatus.REJECTED);
		decide(proposal, currentUser);
		notificationService.proposalDecided(proposal);
		return toDTO(proposal);
	}

	/**
	 * Отзывает предложение автором.
	 *
	 * @param id идентификатор предложения
	 * @param currentUser текущий пользователь
	 * @return обновлённое предложение
	 */
	@Transactional
	public ProposalDTO withdraw(Long id, User currentUser) {
		Proposal proposal = findEntity(id);
		User user = bookAccess.requireUser(currentUser);
		if (!proposal.getProposer().getId().equals(user.getId())) {
			throw new ForbiddenException("Only the proposal author can withdraw it");
		}
		requirePending(proposal);
		proposal.setStatus(ProposalStatus.WITHDRAWN);
		decide(proposal, currentUser);
		return toDTO(proposal);
	}

	private void checkDecisionAccess(Proposal proposal, User currentUser) {
		User user = bookAccess.requireUser(currentUser);
		if (!bookAccess.canWrite(proposal.getTargetRecipe().getBook(), user)) {
			throw new ForbiddenException("You don't have permission to decide on this proposal");
		}
	}

	private void requirePending(Proposal proposal) {
		if (proposal.getStatus() != ProposalStatus.PENDING) {
			throw new ConflictException("Proposal is no longer pending");
		}
	}

	private void decide(Proposal proposal, User currentUser) {
		proposal.setDecidedBy(currentUser);
		proposal.setDecidedAt(Instant.now());
	}

	private boolean canView(Proposal proposal, User user) {
		return bookAccess.canWrite(proposal.getTargetRecipe().getBook(), user)
				|| proposal.getProposer().getId().equals(user.getId());
	}

	private Recipe findRecipe(Long id) {
		return recipeRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe with id " + id + " not found"));
	}

	private Proposal findEntity(Long id) {
		return proposalRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Proposal with id " + id + " not found"));
	}

	private String writePayload(RecipePatchDTO payload) {
		try {
			Map<String, Object> present = new LinkedHashMap<>();
			putIfPresent(present, "title", payload.getTitle());
			putIfPresent(present, "description", payload.getDescription());
			putIfPresent(present, "categoryId", payload.getCategoryId());
			putIfPresent(present, "difficulty", payload.getDifficulty());
			putIfPresent(present, "cuisine", payload.getCuisine());
			putIfPresent(present, "portions", payload.getPortions());
			putIfPresent(present, "calories", payload.getCalories());
			putIfPresent(present, "time", payload.getTime());
			putIfPresent(present, "sources", payload.getSources());
			putIfPresent(present, "tagIds", payload.getTagIds());
			putIfPresent(present, "steps", payload.getSteps());
			putIfPresent(present, "ingredients", payload.getIngredients());
			return objectMapper.writeValueAsString(present);
		} catch (Exception e) {
			throw new IllegalStateException("Failed to serialize proposal payload", e);
		}
	}

	private void putIfPresent(Map<String, Object> target, String name, JsonNullable<?> value) {
		if (value != null && value.isPresent()) {
			target.put(name, value.get());
		}
	}

	private RecipePatchDTO readPayload(String payload) {
		try {
			return objectMapper.readValue(payload, RecipePatchDTO.class);
		} catch (Exception e) {
			throw new IllegalStateException("Failed to read proposal payload", e);
		}
	}

	private boolean hasAnyChange(RecipePatchDTO payload) {
		return isPresent(payload.getTitle())
				|| isPresent(payload.getDescription())
				|| isPresent(payload.getCategoryId())
				|| isPresent(payload.getDifficulty())
				|| isPresent(payload.getCuisine())
				|| isPresent(payload.getPortions())
				|| isPresent(payload.getCalories())
				|| isPresent(payload.getTime())
				|| isPresent(payload.getSources())
				|| isPresent(payload.getTagIds())
				|| isPresent(payload.getSteps())
				|| isPresent(payload.getIngredients());
	}

	private boolean isPresent(JsonNullable<?> value) {
		return value != null && value.isPresent();
	}

	private ProposalDTO toDTO(Proposal proposal) {
		ProposalDTO dto = new ProposalDTO();
		dto.setId(proposal.getId());
		dto.setRecipeId(proposal.getTargetRecipe().getId());
		dto.setRecipeTitle(proposal.getTargetRecipe().getTitle());
		dto.setProposerId(proposal.getProposer().getId());
		dto.setProposerName(proposal.getProposer().getFullName());
		dto.setBaseVersion(proposal.getBaseVersion());
		dto.setPayload(readPayload(proposal.getPayload()));
		dto.setStatus(proposal.getStatus());
		dto.setComment(proposal.getComment());
		dto.setCreatedAt(proposal.getCreatedAt());
		dto.setDecidedAt(proposal.getDecidedAt());
		if (proposal.getDecidedBy() != null) {
			dto.setDecidedById(proposal.getDecidedBy().getId());
			dto.setDecidedByName(proposal.getDecidedBy().getFullName());
		}
		return dto;
	}
}
