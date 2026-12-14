package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.export.ExportBookDTO;
import hexletstd.mypet.receiptbook.dto.export.ExportDTO;
import hexletstd.mypet.receiptbook.dto.export.ExportFavoriteDTO;
import hexletstd.mypet.receiptbook.dto.export.ExportIngredientDTO;
import hexletstd.mypet.receiptbook.dto.export.ExportRecipeDTO;
import hexletstd.mypet.receiptbook.dto.export.ExportStepDTO;
import hexletstd.mypet.receiptbook.dto.export.ImportResultDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookFavorite;
import hexletstd.mypet.receiptbook.model.Category;
import hexletstd.mypet.receiptbook.model.Ingredient;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeFavorite;
import hexletstd.mypet.receiptbook.model.RecipeIngredient;
import hexletstd.mypet.receiptbook.model.Step;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.model.enums.Unit;
import hexletstd.mypet.receiptbook.repository.BookFavoriteRepository;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.CategoryRepository;
import hexletstd.mypet.receiptbook.repository.IngredientRepository;
import hexletstd.mypet.receiptbook.repository.RecipeFavoriteRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.repository.TagRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Consumer;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Личный экспорт и импорт данных пользователя в JSON.
 */
@Service
@Transactional(readOnly = true)
public class ExportImportService {
	private final BookRepository bookRepository;
	private final RecipeRepository recipeRepository;
	private final BookFavoriteRepository bookFavoriteRepository;
	private final RecipeFavoriteRepository recipeFavoriteRepository;
	private final TagRepository tagRepository;
	private final IngredientRepository ingredientRepository;
	private final CategoryRepository categoryRepository;
	private final BookAccess bookAccess;
	private final FontCatalog fontCatalog;

	public ExportImportService(
			BookRepository bookRepository,
			RecipeRepository recipeRepository,
			BookFavoriteRepository bookFavoriteRepository,
			RecipeFavoriteRepository recipeFavoriteRepository,
			TagRepository tagRepository,
			IngredientRepository ingredientRepository,
			CategoryRepository categoryRepository,
			BookAccess bookAccess,
			FontCatalog fontCatalog
	) {
		this.bookRepository = bookRepository;
		this.recipeRepository = recipeRepository;
		this.bookFavoriteRepository = bookFavoriteRepository;
		this.recipeFavoriteRepository = recipeFavoriteRepository;
		this.tagRepository = tagRepository;
		this.ingredientRepository = ingredientRepository;
		this.categoryRepository = categoryRepository;
		this.bookAccess = bookAccess;
		this.fontCatalog = fontCatalog;
	}

	/**
	 * Экспортирует книги и рецепты пользователя.
	 *
	 * @param user текущий пользователь
	 * @param includeFavorites включать избранное
	 * @param anonymize не включать email в экспорт
	 * @return данные экспорта
	 */
	public ExportDTO export(User user, boolean includeFavorites, boolean anonymize) {
		ExportDTO result = new ExportDTO();
		result.setExportedAt(Instant.now());
		result.setAnonymized(anonymize);
		if (!anonymize) {
			result.setUserEmail(user.getEmail());
		}

		Set<Long> favoriteBookIds = favoriteBookIds(user.getId());
		Set<Long> favoriteRecipeIds = favoriteRecipeIds(user.getId());

		for (Book book : bookRepository.findByAuthorId(user.getId())) {
			result.getBooks().add(toExportBook(book, favoriteBookIds, favoriteRecipeIds));
		}

		if (includeFavorites) {
			appendFavorites(result, user, anonymize);
		}
		return result;
	}

	/**
	 * Импортирует личные данные пользователя.
	 *
	 * @param dto данные экспорта
	 * @param user текущий пользователь
	 * @return сводка импорта
	 */
	@Transactional
	public ImportResultDTO importData(ExportDTO dto, User user) {
		if (dto.getFormatVersion() != 1) {
			throw new BadRequestException("Unsupported export format version");
		}
		ImportResultDTO result = new ImportResultDTO();
		if (dto.getBooks() != null) {
			for (ExportBookDTO bookDto : dto.getBooks()) {
				if (bookDto == null) {
					result.setSkipped(result.getSkipped() + 1);
					result.getWarnings().add("Empty book entry was skipped");
					continue;
				}
				importBook(bookDto, user, result);
			}
		}
		if (dto.getFavorites() != null) {
			for (ExportFavoriteDTO favorite : dto.getFavorites()) {
				if (favorite == null) {
					continue;
				}
				importFavorite(favorite, user, result);
			}
		}
		return result;
	}

	private ExportBookDTO toExportBook(Book book, Set<Long> favoriteBookIds, Set<Long> favoriteRecipeIds) {
		ExportBookDTO dto = new ExportBookDTO();
		dto.setTitle(book.getTitle());
		dto.setDescription(book.getDescription());
		dto.setVisibility(book.getVisibility());
		dto.setFontFamily(book.getFontFamily());
		dto.setFavorite(favoriteBookIds.contains(book.getId()));
		dto.setTags(book.getTags().stream().map(Tag::getTitle).toList());
		dto.setCreatedAt(book.getCreatedAt());
		dto.setUpdatedAt(book.getUpdatedAt());
		List<Recipe> recipes = new ArrayList<>(book.getRecipes());
		recipes.sort(Comparator.comparing(Recipe::getTitle, Comparator.nullsLast(String::compareToIgnoreCase)));
		dto.setRecipes(recipes
			.stream()
		 .map(recipe -> toExportRecipe(recipe, favoriteRecipeIds))
		 .toList());
		return dto;
	}

	private ExportRecipeDTO toExportRecipe(Recipe recipe, Set<Long> favoriteRecipeIds) {
		ExportRecipeDTO dto = new ExportRecipeDTO();
		dto.setTitle(recipe.getTitle());
		dto.setDescription(recipe.getDescription());
		dto.setCategory(recipe.getCategory() == null ? null : recipe.getCategory().getName());
		dto.setDifficulty(recipe.getDifficulty());
		dto.setCuisine(recipe.getCuisine());
		dto.setFontFamily(recipe.getFontFamily());
		dto.setPortions(recipe.getPortions());
		dto.setCalories(recipe.getCalories());
		dto.setTime(recipe.getTime());
		dto.setSources(recipe.getSources());
		dto.setFavorite(favoriteRecipeIds.contains(recipe.getId()));
		dto.setTags(recipe.getTags().stream().map(Tag::getTitle).toList());
		dto.setCreatedAt(recipe.getCreatedAt());
		dto.setUpdatedAt(recipe.getUpdatedAt());
		dto.setSteps(recipe
			.getSteps()
		 .stream()
		 .sorted(Comparator.comparingInt(Step::getStepNumber))
		 .map(this::toExportStep)
		 .toList()
		);
		dto.setIngredients(recipe.getRecipeIngredients().stream().map(this::toExportIngredient).toList());
		return dto;
	}

	private ExportStepDTO toExportStep(Step step) {
		ExportStepDTO dto = new ExportStepDTO();
		dto.setDescription(step.getDescription());
		return dto;
	}

	private ExportIngredientDTO toExportIngredient(RecipeIngredient ingredient) {
		ExportIngredientDTO dto = new ExportIngredientDTO();
		dto.setName(ingredient.getIngredient() == null ? null : ingredient.getIngredient().getName());
		dto.setAmount(ingredient.getAmount());
		dto.setUnit(ingredient.getUnit());
		return dto;
	}

	private void appendFavorites(ExportDTO result, User user, boolean anonymize) {
		Set<String> seen = new HashSet<>();
		for (BookFavorite favorite : bookFavoriteRepository.findByUserId(user.getId())) {
			Book book = favorite.getBook();
			if (book.getAuthor().getId().equals(user.getId())) {
				continue;
			}
			String key = "BOOK:" + book.getId();
			if (seen.add(key)) {
				result
					.getFavorites()
				 .add(favorite("BOOK", book.getTitle(), null, anonymize ? null : book.getAuthor().getEmail()));
			}
		}
		for (RecipeFavorite favorite : recipeFavoriteRepository.findByUserId(user.getId())) {
			Recipe recipe = favorite.getRecipe();
			if (recipe.getBook().getAuthor().getId().equals(user.getId())) {
				continue;
			}
			String key = "RECIPE:" + recipe.getId();
			if (seen.add(key)) {
				result
					.getFavorites()
				 .add(
						 favorite(
								 "RECIPE",
								 recipe.getTitle(),
								 recipe.getBook().getTitle(),
								 anonymize ? null : recipe.getBook().getAuthor().getEmail()
						 )
				 );
			}
		}
	}

	private ExportFavoriteDTO favorite(String type, String title, String bookTitle, String authorEmail) {
		ExportFavoriteDTO dto = new ExportFavoriteDTO();
		dto.setType(type);
		dto.setTitle(title);
		dto.setBookTitle(bookTitle);
		dto.setAuthorEmail(authorEmail);
		return dto;
	}

	private void applyFontFamily(String value, Consumer<String> setter, ImportResultDTO result) {
		if (value != null && !value.isBlank() && !fontCatalog.isAllowed(value)) {
			result.getWarnings().add("Unknown font family, applied DEFAULT: " + value);
		}
		setter.accept(fontCatalog.normalize(value));
	}

	private void importBook(ExportBookDTO dto, User user, ImportResultDTO result) {
		String title = normalize(dto.getTitle());
		if (title == null) {
			result.setSkipped(result.getSkipped() + 1);
			result.getWarnings().add("Book without title was skipped");
			return;
		}
		if (bookRepository.existsByTitleIgnoreCaseAndAuthorId(title, user.getId())) {
			result.setSkipped(result.getSkipped() + 1);
			result.getWarnings().add("Book already exists: " + title);
			return;
		}

		Book book = new Book();
		book.setTitle(title);
		book.setDescription(dto.getDescription());
		book.setVisibility(dto.getVisibility() == null ? BookVisibility.PRIVATE : dto.getVisibility());
		applyFontFamily(dto.getFontFamily(), book::setFontFamily, result);
		book.setAuthor(user);
		book.setCreatedById(user.getId());
		book.setUpdatedById(user.getId());
		book.setTags(resolveTags(dto.getTags()));
		Book saved = bookRepository.save(book);
		applyBookTimestamps(saved, dto);
		result.setBooksCreated(result.getBooksCreated() + 1);

		if (dto.isFavorite() && addBookFavorite(user, saved)) {
			result.setFavoritesAdded(result.getFavoritesAdded() + 1);
		}
		if (dto.getRecipes() != null) {
			for (ExportRecipeDTO recipeDto : dto.getRecipes()) {
				if (recipeDto == null) {
					result.setSkipped(result.getSkipped() + 1);
					result.getWarnings().add("Empty recipe entry was skipped");
					continue;
				}
				importRecipe(recipeDto, saved, user, result);
			}
		}
	}

	private void importRecipe(ExportRecipeDTO dto, Book book, User user, ImportResultDTO result) {
		String title = normalize(dto.getTitle());
		if (title == null) {
			result.setSkipped(result.getSkipped() + 1);
			result.getWarnings().add("Recipe without title was skipped");
			return;
		}
		if (recipeRepository.existsByTitleIgnoreCaseAndBookId(title, book.getId())) {
			result.setSkipped(result.getSkipped() + 1);
			result.getWarnings().add("Recipe already exists: " + title);
			return;
		}

		Recipe recipe = new Recipe();
		recipe.setTitle(title);
		recipe.setDescription(dto.getDescription());
		recipe.setCategory(resolveCategory(dto.getCategory(), user, result));
		recipe.setDifficulty(dto.getDifficulty() == null ? Difficulty.UNKNOWN : dto.getDifficulty());
		recipe.setCuisine(dto.getCuisine() == null ? Cuisine.UNKNOWN : dto.getCuisine());
		applyFontFamily(dto.getFontFamily(), recipe::setFontFamily, result);
		recipe.setPortions(dto.getPortions());
		recipe.setCalories(dto.getCalories());
		recipe.setTime(Math.max(dto.getTime(), 1));
		recipe.setSources(dto.getSources());
		recipe.setAuthor(user);
		recipe.setBook(book);
		recipe.setCreatedById(user.getId());
		recipe.setUpdatedById(user.getId());
		recipe.setTags(resolveTags(dto.getTags()));
		recipe.setSteps(resolveSteps(dto.getSteps(), recipe));
		recipe.setRecipeIngredients(resolveIngredients(dto.getIngredients(), recipe));
		Recipe saved = recipeRepository.save(recipe);
		applyRecipeTimestamps(saved, dto);
		result.setRecipesCreated(result.getRecipesCreated() + 1);

		if (dto.isFavorite() && addRecipeFavorite(user, saved)) {
			result.setFavoritesAdded(result.getFavoritesAdded() + 1);
		}
	}

	private List<Tag> resolveTags(List<String> names) {
		List<Tag> tags = new ArrayList<>();
		if (names == null) {
			return tags;
		}
		Set<Long> ids = new HashSet<>();
		for (String raw : names) {
			String name = normalize(raw);
			if (name == null) {
				continue;
			}
			Tag tag = tagRepository
				.findByTitleIgnoreCase(name)
			 .orElseGet(() -> {
				 Tag created = new Tag();
				 created.setTitle(name);
				 return tagRepository.save(created);
			 });
			if (ids.add(tag.getId())) {
				tags.add(tag);
			}
		}
		return tags;
	}

	private Category resolveCategory(String raw, User user, ImportResultDTO result) {
		String name = normalize(raw);
		if (name == null) {
			return null;
		}
		Optional<Category> existing = categoryRepository.findByNameIgnoreCase(name);
		if (existing.isPresent()) {
			return existing.get();
		}
		if (user.getRole() != Role.ADMIN) {
			result.getWarnings().add("Category not found, recipe imported without category: " + name);
			return null;
		}
		Category created = new Category();
		created.setName(name);
		return categoryRepository.save(created);
	}

	private List<Step> resolveSteps(List<ExportStepDTO> dtos, Recipe recipe) {
		List<Step> steps = new ArrayList<>();
		if (dtos == null) {
			return steps;
		}
		for (ExportStepDTO dto : dtos) {
			String description = normalize(dto.getDescription());
			if (description == null) {
				continue;
			}
			Step step = new Step();
			step.setStepNumber(steps.size() + 1);
			step.setDescription(description);
			step.setRecipe(recipe);
			steps.add(step);
		}
		return steps;
	}

	private List<RecipeIngredient> resolveIngredients(List<ExportIngredientDTO> dtos, Recipe recipe) {
		List<RecipeIngredient> ingredients = new ArrayList<>();
		if (dtos == null) {
			return ingredients;
		}
		Set<Long> ids = new HashSet<>();
		for (ExportIngredientDTO dto : dtos) {
			String name = normalize(dto.getName());
			if (name == null) {
				continue;
			}
			Ingredient ingredient = ingredientRepository
				.findByNameIgnoreCase(name)
			 .orElseGet(() -> {
				 Ingredient created = new Ingredient();
				 created.setName(name);
				 return ingredientRepository.save(created);
			 });
			if (!ids.add(ingredient.getId())) {
				continue;
			}
			RecipeIngredient recipeIngredient = new RecipeIngredient();
			recipeIngredient.setIngredient(ingredient);
			recipeIngredient.setAmount(Math.max(dto.getAmount(), 0));
			recipeIngredient.setUnit(dto.getUnit() == null ? Unit.GRAM : dto.getUnit());
			recipeIngredient.setRecipe(recipe);
			ingredients.add(recipeIngredient);
		}
		return ingredients;
	}

	private void importFavorite(ExportFavoriteDTO dto, User user, ImportResultDTO result) {
		String type = normalize(dto.getType());
		String title = normalize(dto.getTitle());
		if (type == null || title == null) {
			result.getWarnings().add("Favorite without type or title was skipped");
			return;
		}
		if ("BOOK".equalsIgnoreCase(type)) {
			Optional<Book> book = dto.getAuthorEmail() == null
					? bookRepository.findFirstByTitleIgnoreCase(title)
					: bookRepository.findFirstByTitleIgnoreCaseAndAuthorEmailIgnoreCase(title, dto.getAuthorEmail());
			if (book.isEmpty()
					|| !bookAccess.canRead(book.get(), user)
					|| (dto.getAuthorEmail() != null && !matchesAuthor(book.get(), dto.getAuthorEmail()))) {
				result.getWarnings().add("Favorite book not found: " + title);
				return;
			}
			if (addBookFavorite(user, book.get())) {
				result.setFavoritesAdded(result.getFavoritesAdded() + 1);
			}
		} else if ("RECIPE".equalsIgnoreCase(type)) {
			Optional<Recipe> recipe =
					recipeRepository.findFirstByTitleIgnoreCaseAndBookTitleIgnoreCase(title, dto.getBookTitle());
			if (recipe.isEmpty()
					|| !bookAccess.canRead(recipe.get().getBook(), user)
					|| (dto.getAuthorEmail() != null && !matchesAuthor(recipe.get().getBook(), dto.getAuthorEmail()))) {
				result.getWarnings().add("Favorite recipe not found: " + title);
				return;
			}
			if (addRecipeFavorite(user, recipe.get())) {
				result.setFavoritesAdded(result.getFavoritesAdded() + 1);
			}
		} else {
			result.getWarnings().add("Unknown favorite type: " + type);
		}
	}

	private boolean addBookFavorite(User user, Book book) {
		if (bookFavoriteRepository.findByUserIdAndBookId(user.getId(), book.getId()).isPresent()) {
			return false;
		}
		BookFavorite favorite = new BookFavorite();
		favorite.setUser(user);
		favorite.setBook(book);
		bookFavoriteRepository.save(favorite);
		return true;
	}

	private boolean addRecipeFavorite(User user, Recipe recipe) {
		if (recipeFavoriteRepository.findByUserIdAndRecipeId(user.getId(), recipe.getId()).isPresent()) {
			return false;
		}
		RecipeFavorite favorite = new RecipeFavorite();
		favorite.setUser(user);
		favorite.setRecipe(recipe);
		recipeFavoriteRepository.save(favorite);
		return true;
	}

	private boolean matchesAuthor(Book book, String authorEmail) {
		return authorEmail == null
				|| book.getAuthor() == null
				|| book.getAuthor().getEmail() == null
				|| book.getAuthor().getEmail().equalsIgnoreCase(authorEmail.trim());
	}

	private void applyBookTimestamps(Book book, ExportBookDTO dto) {
		LocalDateTime createdAt = dto.getCreatedAt() != null ? dto.getCreatedAt() : book.getCreatedAt();
		LocalDateTime updatedAt = dto.getUpdatedAt() != null ? dto.getUpdatedAt() : book.getUpdatedAt();
		if (createdAt != null && updatedAt != null) {
			bookRepository.updateTimestamps(book.getId(), createdAt, updatedAt);
		}
	}

	private void applyRecipeTimestamps(Recipe recipe, ExportRecipeDTO dto) {
		LocalDateTime createdAt = dto.getCreatedAt() != null ? dto.getCreatedAt() : recipe.getCreatedAt();
		LocalDateTime updatedAt = dto.getUpdatedAt() != null ? dto.getUpdatedAt() : recipe.getUpdatedAt();
		if (createdAt != null && updatedAt != null) {
			recipeRepository.updateTimestamps(recipe.getId(), createdAt, updatedAt);
		}
	}

	private Set<Long> favoriteBookIds(Long userId) {
		Set<Long> ids = new HashSet<>();
		for (BookFavorite favorite : bookFavoriteRepository.findByUserId(userId)) {
			ids.add(favorite.getBook().getId());
		}
		return ids;
	}

	private Set<Long> favoriteRecipeIds(Long userId) {
		Set<Long> ids = new HashSet<>();
		for (RecipeFavorite favorite : recipeFavoriteRepository.findByUserId(userId)) {
			ids.add(favorite.getRecipe().getId());
		}
		return ids;
	}

	private String normalize(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}
}
