package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeIngredientCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeParamsDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipePatchDTO;
import hexletstd.mypet.receiptbook.dto.recipe.StepCreateDTO;
import hexletstd.mypet.receiptbook.exceptions.FieldValidationException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.RecipeMapper;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeIngredient;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookPermission;
import hexletstd.mypet.receiptbook.repository.BookCollaboratorRepository;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import hexletstd.mypet.receiptbook.specification.RecipeSpecification;
import hexletstd.mypet.receiptbook.util.PageableUtils;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class RecipeService {
	private static final Set<String> ALLOWED_SORT_FIELDS =
			Set.of("title", "createdAt", "updatedAt", "time", "calories", "rating");
	private final RecipeRepository recipeRepository;
	private final BookRepository bookRepository;
	private final BookCollaboratorRepository collaboratorRepository;
	private final UserRepository userRepository;
	private final RecipeMapper recipeMapper;
	private final RecipeSpecification recipeSpecification;
	private final BookAccess bookAccess;
	private final FavoriteService favoriteService;
	private final FileStorageService fileStorageService;
	private final FontCatalog fontCatalog;

	public RecipeService(
			RecipeRepository recipeRepository,
			BookRepository bookRepository,
			BookCollaboratorRepository collaboratorRepository,
			UserRepository userRepository,
			RecipeMapper recipeMapper,
			RecipeSpecification recipeSpecification,
			BookAccess bookAccess,
			FavoriteService favoriteService,
			FileStorageService fileStorageService,
			FontCatalog fontCatalog
	) {
		this.recipeRepository = recipeRepository;
		this.bookRepository = bookRepository;
		this.collaboratorRepository = collaboratorRepository;
		this.userRepository = userRepository;
		this.recipeMapper = recipeMapper;
		this.recipeSpecification = recipeSpecification;
		this.bookAccess = bookAccess;
		this.favoriteService = favoriteService;
		this.fileStorageService = fileStorageService;
		this.fontCatalog = fontCatalog;
	}

	public PageDTO<RecipeDTO> findAll(RecipeParamsDTO params, User currentUser) {
		Pageable pageable = PageableUtils.create(
				params.getPage(),
				params.getSize(),
				params.getSort(),
				ALLOWED_SORT_FIELDS,
				"createdAt",
				Sort.Direction.DESC
		);

		Page<Recipe> page = recipeRepository.findAll(recipeSpecification.build(params, currentUser), pageable);
		List<Recipe> recipes = page.getContent();
		Map<Long, Set<BookPermission>> permissions = collaboratorPermissions(recipes, currentUser);
		Set<Long> favoriteIds =
				favoriteService.favoriteRecipeIds(currentUser, recipes.stream().map(Recipe::getId).toList());
		List<RecipeDTO> items = recipes.stream().map(recipe -> {
			RecipeDTO dto = recipeMapper.toDTO(recipe);
			dto.setFavorite(favoriteIds.contains(recipe.getId()));
			applyPermissions(
					dto,
					recipe,
					currentUser,
					permissions.getOrDefault(recipe.getBook().getId(), Set.of())
			);
			return dto;
		}).toList();
		applyAuditNames(items);

		return PageDTO.of(items, pageable.getPageNumber() + 1, pageable.getPageSize(), page.getTotalElements());
	}

	public RecipeDTO findById(Long id, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkRead(recipe.getBook(), currentUser);
		RecipeDTO dto = recipeMapper.toDTO(recipe);
		dto.setFavorite(!favoriteService.favoriteRecipeIds(currentUser, List.of(recipe.getId())).isEmpty());
		applyPermissions(dto, recipe, currentUser, bookAccess.permissions(recipe.getBook(), currentUser));
		applyAuditNames(List.of(dto));
		return dto;
	}

	@Transactional
	public RecipeDTO create(RecipeCreateDTO dto, User currentUser) {
		validateCreate(dto);
		dto.setFontFamily(fontCatalog.resolve(dto.getFontFamily()));
		User author = bookAccess.requireUser(currentUser);
		Book book = findBook(dto.getBookId());
		bookAccess.checkWrite(book, currentUser);

		Recipe recipe = recipeMapper.toEntity(dto);
		recipe.setBook(book);
		recipe.setAuthor(author);
		recipe.setCreatedById(author.getId());
		recipe.setUpdatedById(author.getId());

		validateCategory(recipe, dto.getCategoryId());
		validateTags(recipe, dto.getTagIds());
		validateIngredients(recipe);

		Recipe saved = recipeRepository.save(recipe);
		RecipeDTO result = recipeMapper.toDTO(saved);
		applyPermissions(result, saved, currentUser, bookAccess.permissions(book, currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	@Transactional
	public RecipeDTO update(Long id, RecipePatchDTO dto, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkWrite(recipe.getBook(), currentUser);

		validatePatch(dto);
		String resolvedFontFamily = dto.getFontFamily() != null && dto.getFontFamily().isPresent()
				? fontCatalog.resolve(dto.getFontFamily().get())
				: null;
		recipeMapper.update(dto, recipe);
		if (resolvedFontFamily != null) {
			recipe.setFontFamily(resolvedFontFamily);
		}
		recipe.setUpdatedById(currentUser.getId());

		if (dto.getCategoryId() != null && dto.getCategoryId().isPresent()) {
			validateCategory(recipe, dto.getCategoryId().get());
		}
		if (dto.getTagIds() != null && dto.getTagIds().isPresent()) {
			validateTags(recipe, dto.getTagIds().get());
		}
		if (dto.getIngredients() != null && dto.getIngredients().isPresent()) {
			validateIngredients(recipe);
		}

		RecipeDTO result = recipeMapper.toDTO(recipe);
		applyPermissions(result, recipe, currentUser, bookAccess.permissions(recipe.getBook(), currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkDelete(recipe.getBook(), currentUser);
		fileStorageService.deleteByUrl(recipe.getIconUrl());
		recipeRepository.delete(recipe);
	}

	/**
	 * Загружает иконку рецепта.
	 *
	 * @param id идентификатор рецепта
	 * @param file изображение
	 * @param currentUser текущий пользователь
	 * @return обновлённый рецепт
	 */
	@Transactional
	public RecipeDTO updateIcon(Long id, MultipartFile file, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkWrite(recipe.getBook(), currentUser);
		String oldIconUrl = recipe.getIconUrl();
		recipe.setIconUrl(fileStorageService.storeImage(file));
		recipe.setUpdatedById(currentUser.getId());
		fileStorageService.deleteByUrl(oldIconUrl);
		RecipeDTO result = recipeMapper.toDTO(recipe);
		result.setFavorite(!favoriteService.favoriteRecipeIds(currentUser, List.of(id)).isEmpty());
		applyPermissions(result, recipe, currentUser, bookAccess.permissions(recipe.getBook(), currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	/**
	 * Удаляет иконку рецепта.
	 *
	 * @param id идентификатор рецепта
	 * @param currentUser текущий пользователь
	 * @return обновлённый рецепт
	 */
	@Transactional
	public RecipeDTO deleteIcon(Long id, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkWrite(recipe.getBook(), currentUser);
		fileStorageService.deleteByUrl(recipe.getIconUrl());
		recipe.setIconUrl(null);
		recipe.setUpdatedById(currentUser.getId());
		RecipeDTO result = recipeMapper.toDTO(recipe);
		result.setFavorite(!favoriteService.favoriteRecipeIds(currentUser, List.of(id)).isEmpty());
		applyPermissions(result, recipe, currentUser, bookAccess.permissions(recipe.getBook(), currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	/**
	 * Возвращает иконку рецепта.
	 *
	 * @param id идентификатор рецепта
	 * @param currentUser текущий пользователь
	 * @return файл иконки
	 */
	public StoredFile findIcon(Long id, User currentUser) {
		Recipe recipe = findEntity(id);
		bookAccess.checkRead(recipe.getBook(), currentUser);
		return fileStorageService
			.findByUrl(recipe.getIconUrl())
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe icon not found"));
	}

	private void validateCreate(RecipeCreateDTO dto) {
		Map<String, String> errors = new LinkedHashMap<>();
		if (dto.getTitle() == null || dto.getTitle().isBlank()) {
			errors.put("title", "Recipe title must not be blank");
		}
		if (dto.getBookId() == null) {
			errors.put("bookId", "Book is required");
		}
		if (dto.getTime() == null || dto.getTime() < 1) {
			errors.put("time", "Time must be at least 1");
		}
		if (dto.getPortions() != null && dto.getPortions() < 1) {
			errors.put("portions", "Portions must be at least 1");
		}
		if (dto.getCalories() != null && dto.getCalories() < 0) {
			errors.put("calories", "Calories must not be negative");
		}

		validateSteps(dto.getSteps(), errors);
		validateIngredientDtos(dto.getIngredients(), errors);
		throwIfErrors(errors);
	}

	private void validatePatch(RecipePatchDTO dto) {
		Map<String, String> errors = new LinkedHashMap<>();
		if (dto.getTitle() != null && dto.getTitle().isPresent()) {
			String title = dto.getTitle().get();
			if (title == null || title.isBlank()) {
				errors.put("title", "Recipe title must not be blank");
			}
		}
		if (dto.getPortions() != null && dto.getPortions().isPresent()) {
			Integer portions = dto.getPortions().get();
			if (portions != null && portions < 1) {
				errors.put("portions", "Portions must be at least 1");
			}
		}
		if (dto.getCalories() != null && dto.getCalories().isPresent()) {
			Integer calories = dto.getCalories().get();
			if (calories != null && calories < 0) {
				errors.put("calories", "Calories must not be negative");
			}
		}
		if (dto.getTime() != null && dto.getTime().isPresent()) {
			Integer time = dto.getTime().get();
			if (time == null || time < 1) {
				errors.put("time", "Time must be at least 1");
			}
		}

		if (dto.getSteps() != null && dto.getSteps().isPresent()) {
			validateSteps(dto.getSteps().get(), errors);
		}
		if (dto.getIngredients() != null && dto.getIngredients().isPresent()) {
			validateIngredientDtos(dto.getIngredients().get(), errors);
		}
		throwIfErrors(errors);
	}

	private void validateSteps(List<StepCreateDTO> steps, Map<String, String> errors) {
		if (steps == null) {
			return;
		}
		for (int index = 0; index < steps.size(); index++) {
			StepCreateDTO step = steps.get(index);
			if (step == null || step.getDescription() == null || step.getDescription().isBlank()) {
				errors.put("steps[" + index + "].description", "Step description must not be blank");
			}
		}
	}

	private void validateIngredientDtos(
			List<RecipeIngredientCreateDTO> ingredients,
			Map<String, String> errors
	) {
		if (ingredients == null) {
			return;
		}
		Set<Long> ingredientIds = new HashSet<>();
		for (int index = 0; index < ingredients.size(); index++) {
			RecipeIngredientCreateDTO ingredient = ingredients.get(index);
			String prefix = "ingredients[" + index + "]";
			if (ingredient == null || ingredient.getIngredientId() == null) {
				errors.put(prefix + ".ingredientId", "Ingredient id is required");
			} else if (!ingredientIds.add(ingredient.getIngredientId())) {
				errors.put(prefix + ".ingredientId", "Ingredient is duplicated");
			}
			if (ingredient != null) {
				if (ingredient.getAmount() == null || ingredient.getAmount() <= 0) {
					errors.put(prefix + ".amount", "Ingredient amount must be positive");
				}
				if (ingredient.getUnit() == null) {
					errors.put(prefix + ".unit", "Ingredient unit is required");
				}
			}
		}
	}

	private void throwIfErrors(Map<String, String> errors) {
		if (!errors.isEmpty()) {
			throw new FieldValidationException(errors);
		}
	}

	private void validateCategory(Recipe recipe, Long categoryId) {
		if (categoryId != null && recipe.getCategory() == null) {
			throw new ResourceNotFoundException("Category with id " + categoryId + " not found");
		}
	}

	private void validateTags(Recipe recipe, Set<Long> tagIds) {
		if (tagIds == null || tagIds.isEmpty()) {
			return;
		}
		if (recipe.getTags() == null || recipe.getTags().size() != tagIds.size()) {
			throw new ResourceNotFoundException("One or more tags not found");
		}
	}

	private void validateIngredients(Recipe recipe) {
		if (recipe.getRecipeIngredients() == null) {
			return;
		}
		for (RecipeIngredient ingredient : recipe.getRecipeIngredients()) {
			if (ingredient.getIngredient() == null) {
				throw new ResourceNotFoundException("One or more ingredients not found");
			}
		}
	}

	private Map<Long, Set<BookPermission>> collaboratorPermissions(List<Recipe> recipes, User currentUser) {
		if (currentUser == null || recipes.isEmpty() || bookAccess.isAdmin(currentUser)) {
			return Map.of();
		}
		List<Long> bookIds = recipes
			.stream()
		 .map(recipe -> recipe.getBook().getId())
		 .distinct()
		 .toList();
		Map<Long, Set<BookPermission>> result = new HashMap<>();
		for (BookCollaborator collaborator :
				collaboratorRepository.findByBookIdInAndUserId(bookIds, currentUser.getId())) {
			result.put(collaborator.getBook().getId(), BookAccess.normalize(collaborator.getPermissions()));
		}
		return result;
	}

	private void applyPermissions(
			RecipeDTO dto,
			Recipe recipe,
			User currentUser,
			Set<BookPermission> permissions
	) {
		Book book = recipe.getBook();
		boolean owner = bookAccess.isOwner(book, currentUser);
		boolean admin = bookAccess.isAdmin(currentUser);
		dto.setCanEdit(owner || admin || permissions.contains(BookPermission.WRITE));
		dto.setCanDelete(owner || admin || permissions.contains(BookPermission.DELETE));
	}

	private void applyAuditNames(List<RecipeDTO> items) {
		Set<Long> ids = new HashSet<>();
		for (RecipeDTO dto : items) {
			if (dto.getCreatedById() != null) {
				ids.add(dto.getCreatedById());
			}
			if (dto.getUpdatedById() != null) {
				ids.add(dto.getUpdatedById());
			}
		}
		if (ids.isEmpty()) {
			return;
		}
		Map<Long, String> names = new HashMap<>();
		for (User user : userRepository.findAllById(ids)) {
			names.put(user.getId(), user.getFullName());
		}
		for (RecipeDTO dto : items) {
			dto.setCreatedByName(names.get(dto.getCreatedById()));
			dto.setUpdatedByName(names.get(dto.getUpdatedById()));
		}
	}

	private Book findBook(Long id) {
		return bookRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Book with id " + id + " not found"));
	}

	private Recipe findEntity(Long id) {
		return recipeRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe with id " + id + " not found"));
	}
}
