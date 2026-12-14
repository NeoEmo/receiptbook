package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.book.BookCreateDTO;
import hexletstd.mypet.receiptbook.dto.book.BookDTO;
import hexletstd.mypet.receiptbook.dto.book.BookParamsDTO;
import hexletstd.mypet.receiptbook.dto.book.BookPatchDTO;
import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.BookMapper;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeIngredient;
import hexletstd.mypet.receiptbook.model.Step;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookPermission;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.repository.BookCollaboratorRepository;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import hexletstd.mypet.receiptbook.specification.BookSpecification;
import hexletstd.mypet.receiptbook.util.PageableUtils;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.openapitools.jackson.nullable.JsonNullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class BookService {
	private static final Set<String> ALLOWED_SORT_FIELDS =
			Set.of("title", "createdAt", "updatedAt", "rating");
	private final BookRepository bookRepository;
	private final RecipeRepository recipeRepository;
	private final BookCollaboratorRepository collaboratorRepository;
	private final UserRepository userRepository;
	private final BookMapper bookMapper;
	private final BookSpecification bookSpecification;
	private final BookAccess bookAccess;
	private final FavoriteService favoriteService;
	private final FileStorageService fileStorageService;
	private final FontCatalog fontCatalog;

	public BookService(
			BookRepository bookRepository,
			RecipeRepository recipeRepository,
			BookCollaboratorRepository collaboratorRepository,
			UserRepository userRepository,
			BookMapper bookMapper,
			BookSpecification bookSpecification,
			BookAccess bookAccess,
			FavoriteService favoriteService,
			FileStorageService fileStorageService,
			FontCatalog fontCatalog
	) {
		this.bookRepository = bookRepository;
		this.recipeRepository = recipeRepository;
		this.collaboratorRepository = collaboratorRepository;
		this.userRepository = userRepository;
		this.bookMapper = bookMapper;
		this.bookSpecification = bookSpecification;
		this.bookAccess = bookAccess;
		this.favoriteService = favoriteService;
		this.fileStorageService = fileStorageService;
		this.fontCatalog = fontCatalog;
	}

	public PageDTO<BookDTO> findAll(BookParamsDTO params, User currentUser) {
		Pageable pageable = PageableUtils.create(
				params.getPage(),
				params.getSize(),
				params.getSort(),
				ALLOWED_SORT_FIELDS,
				"createdAt",
				Sort.Direction.DESC
		);

		Page<Book> page = bookRepository.findAll(bookSpecification.build(params, currentUser), pageable);
		List<Book> books = page.getContent();
		Map<Long, Long> recipeCounts = books.isEmpty()
				? Map.of()
				: recipeRepository
			.countByBookIds(books.stream().map(Book::getId).toList())
		 .stream()
		 .collect(Collectors.toMap(
				 RecipeRepository.BookRecipeCount::getBookId,
				 RecipeRepository.BookRecipeCount::getRecipeCount
		 ));
		Map<Long, Set<BookPermission>> permissions = collaboratorPermissions(books, currentUser);
		Set<Long> favoriteIds =
				favoriteService.favoriteBookIds(currentUser, books.stream().map(Book::getId).toList());
		List<BookDTO> items = books.stream().map(book -> {
			BookDTO dto = bookMapper.toDTO(book, recipeCounts.getOrDefault(book.getId(), 0L));
			dto.setFavorite(favoriteIds.contains(book.getId()));
			applyPermissions(
					dto,
					book,
					currentUser,
					permissions.getOrDefault(book.getId(), Set.of()),
					permissions.containsKey(book.getId())
			);
			return dto;
		}).toList();
		applyAuditNames(items);

		return PageDTO.of(items, pageable.getPageNumber() + 1, pageable.getPageSize(), page.getTotalElements());
	}

	public BookDTO findById(Long id, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkRead(book, currentUser);
		BookDTO dto = toDto(book);
		dto.setFavorite(!favoriteService.favoriteBookIds(currentUser, List.of(book.getId())).isEmpty());
		applyPermissions(dto, book, currentUser, bookAccess.permissions(book, currentUser));
		applyAuditNames(List.of(dto));
		return dto;
	}

	@Transactional
	public BookDTO create(BookCreateDTO dto, User currentUser) {
		validateCreate(dto);
		dto.setFontFamily(fontCatalog.resolve(dto.getFontFamily()));
		User author = bookAccess.requireUser(currentUser);

		Book book = bookMapper.toEntity(dto);
		book.setAuthor(author);
		book.setCreatedById(author.getId());
		book.setUpdatedById(author.getId());
		validateTags(book, dto.getTagIds());

		Book saved = bookRepository.save(book);
		BookDTO result = bookMapper.toDTO(saved, 0);
		applyPermissions(result, saved, currentUser, bookAccess.permissions(saved, currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	@Transactional
	public BookDTO update(Long id, BookPatchDTO dto, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkWrite(book, currentUser);
		validatePatch(dto);
		String fontFamily = resolveFontFamily(dto.getFontFamily());

		bookMapper.update(dto, book);
		if (fontFamily != null) {
			book.setFontFamily(fontFamily);
		}
		book.setUpdatedById(currentUser.getId());
		if (dto.getTagIds() != null && dto.getTagIds().isPresent()) {
			validateTags(book, dto.getTagIds().get());
		}
		BookDTO result = toDto(book);
		applyPermissions(result, book, currentUser, bookAccess.permissions(book, currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkDelete(book, currentUser);
		fileStorageService.deleteByUrl(book.getIconUrl());
		bookRepository.delete(book);
	}

	/**
	 * Загружает иконку книги.
	 *
	 * @param id идентификатор книги
	 * @param file изображение
	 * @param currentUser текущий пользователь
	 * @return обновлённая книга
	 */
	@Transactional
	public BookDTO updateIcon(Long id, MultipartFile file, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkWrite(book, currentUser);
		String oldIconUrl = book.getIconUrl();
		book.setIconUrl(fileStorageService.storeImage(file));
		book.setUpdatedById(currentUser.getId());
		fileStorageService.deleteByUrl(oldIconUrl);
		BookDTO result = toDto(book);
		result.setFavorite(!favoriteService.favoriteBookIds(currentUser, List.of(id)).isEmpty());
		applyPermissions(result, book, currentUser, bookAccess.permissions(book, currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	/**
	 * Удаляет иконку книги.
	 *
	 * @param id идентификатор книги
	 * @param currentUser текущий пользователь
	 * @return обновлённая книга
	 */
	@Transactional
	public BookDTO deleteIcon(Long id, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkWrite(book, currentUser);
		fileStorageService.deleteByUrl(book.getIconUrl());
		book.setIconUrl(null);
		book.setUpdatedById(currentUser.getId());
		BookDTO result = toDto(book);
		result.setFavorite(!favoriteService.favoriteBookIds(currentUser, List.of(id)).isEmpty());
		applyPermissions(result, book, currentUser, bookAccess.permissions(book, currentUser));
		applyAuditNames(List.of(result));
		return result;
	}

	/**
	 * Возвращает иконку книги.
	 *
	 * @param id идентификатор книги
	 * @param currentUser текущий пользователь
	 * @return файл иконки
	 */
	public StoredFile findIcon(Long id, User currentUser) {
		Book book = findEntity(id);
		bookAccess.checkRead(book, currentUser);
		return fileStorageService
			.findByUrl(book.getIconUrl())
		 .orElseThrow(() -> new ResourceNotFoundException("Book icon not found"));
	}

	/**
	 * Создаёт приватный форк публичной книги.
	 *
	 * @param id идентификатор исходной книги
	 * @param currentUser текущий пользователь
	 * @return созданный форк
	 */
	@Transactional
	public BookDTO fork(Long id, User currentUser) {
		User author = bookAccess.requireUser(currentUser);
		Book source = findEntity(id);
		if (source.getVisibility() != BookVisibility.PUBLIC) {
			throw new ResourceNotFoundException("Book with id " + id + " not found");
		}

		Book fork = new Book();
		fork.setTitle(source.getTitle());
		fork.setDescription(source.getDescription());
		fork.setVisibility(BookVisibility.PRIVATE);
		fork.setFontFamily(source.getFontFamily());
		fork.setAuthor(author);
		fork.setTags(new ArrayList<>(source.getTags()));
		fork.setForkedFrom(source);
		fork.setForkedFromTitle(source.getTitle());
		fork.setForkedAt(Instant.now());
		fork.setCreatedById(author.getId());
		fork.setUpdatedById(author.getId());
		Book saved = bookRepository.save(fork);

		List<Recipe> recipes =
				source
			.getRecipes()
		 .stream()
		 .map(recipe -> copyRecipe(recipe, saved, author))
		 .toList();
		recipeRepository.saveAll(recipes);

		BookDTO result = bookMapper.toDTO(saved, recipes.size());
		applyPermissions(result, saved, author, bookAccess.permissions(saved, author));
		applyAuditNames(List.of(result));
		return result;
	}

	private Recipe copyRecipe(Recipe source, Book book, User author) {
		Recipe recipe = new Recipe();
		recipe.setTitle(source.getTitle());
		recipe.setDescription(source.getDescription());
		recipe.setCategory(source.getCategory());
		recipe.setDifficulty(source.getDifficulty());
		recipe.setPortions(source.getPortions());
		recipe.setCalories(source.getCalories());
		recipe.setTime(source.getTime());
		recipe.setAuthor(author);
		recipe.setSources(source.getSources());
		recipe.setBook(book);
		recipe.setCuisine(source.getCuisine());
		recipe.setFontFamily(source.getFontFamily());
		recipe.setTags(new ArrayList<>(source.getTags()));
		recipe.setRating(0);

		List<Step> steps = new ArrayList<>();
		for (Step sourceStep : source.getSteps()) {
			Step step = new Step();
			step.setStepNumber(sourceStep.getStepNumber());
			step.setDescription(sourceStep.getDescription());
			step.setRecipe(recipe);
			steps.add(step);
		}
		recipe.setSteps(steps);

		List<RecipeIngredient> ingredients = new ArrayList<>();
		for (RecipeIngredient sourceIngredient : source.getRecipeIngredients()) {
			RecipeIngredient ingredient = new RecipeIngredient();
			ingredient.setIngredient(sourceIngredient.getIngredient());
			ingredient.setAmount(sourceIngredient.getAmount());
			ingredient.setUnit(sourceIngredient.getUnit());
			ingredient.setRecipe(recipe);
			ingredients.add(ingredient);
		}
		recipe.setRecipeIngredients(ingredients);
		return recipe;
	}

	private Map<Long, Set<BookPermission>> collaboratorPermissions(List<Book> books, User currentUser) {
		if (currentUser == null || books.isEmpty() || bookAccess.isAdmin(currentUser)) {
			return Map.of();
		}
		List<Long> bookIds =
				books
			.stream()
		 .filter(book -> !bookAccess.isOwner(book, currentUser))
		 .map(Book::getId)
		 .toList();
		if (bookIds.isEmpty()) {
			return Map.of();
		}
		Map<Long, Set<BookPermission>> result = new HashMap<>();
		for (BookCollaborator collaborator :
				collaboratorRepository.findByBookIdInAndUserId(bookIds, currentUser.getId())) {
			result.put(collaborator.getBook().getId(), BookAccess.normalize(collaborator.getPermissions()));
		}
		return result;
	}

	private void applyPermissions(BookDTO dto, Book book, User currentUser, Set<BookPermission> permissions) {
		applyPermissions(dto, book, currentUser, permissions, bookAccess.isCollaborator(book, currentUser));
	}

	private void applyPermissions(
			BookDTO dto,
			Book book,
			User currentUser,
			Set<BookPermission> permissions,
			boolean collaborator
	) {
		boolean owner = bookAccess.isOwner(book, currentUser);
		boolean admin = bookAccess.isAdmin(currentUser);
		dto.setCanEdit(owner || admin || permissions.contains(BookPermission.WRITE));
		dto.setCanDelete(owner || admin || permissions.contains(BookPermission.DELETE));
		dto.setCanManageCollaborators(owner || admin);
		dto.setCollaborator(collaborator);
	}

	private void applyAuditNames(List<BookDTO> items) {
		Set<Long> ids = new HashSet<>();
		for (BookDTO dto : items) {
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
		for (BookDTO dto : items) {
			dto.setCreatedByName(names.get(dto.getCreatedById()));
			dto.setUpdatedByName(names.get(dto.getUpdatedById()));
		}
	}

	private BookDTO toDto(Book book) {
		return bookMapper.toDTO(book, recipeRepository.countByBookId(book.getId()));
	}

	private void validateCreate(BookCreateDTO dto) {
		if (dto.getTitle() == null || dto.getTitle().isBlank()) {
			throw new BadRequestException("Book title must not be blank");
		}
	}

	private String resolveFontFamily(JsonNullable<String> fontFamily) {
		return fontFamily != null && fontFamily.isPresent() ? fontCatalog.resolve(fontFamily.get()) : null;
	}

	private void validatePatch(BookPatchDTO dto) {
		if (dto.getTitle() != null && dto.getTitle().isPresent()) {
			String title = dto.getTitle().get();
			if (title == null || title.isBlank()) {
				throw new BadRequestException("Book title must not be blank");
			}
		}
		if (dto.getVisibility() != null
				&& dto.getVisibility().isPresent()
				&& dto.getVisibility().get() == null) {
			throw new BadRequestException("Visibility is required");
		}
	}

	private void validateTags(Book book, Set<Long> tagIds) {
		if (tagIds == null || tagIds.isEmpty()) {
			return;
		}
		if (book.getTags() == null || book.getTags().size() != tagIds.size()) {
			throw new ResourceNotFoundException("One or more tags not found");
		}
	}

	private Book findEntity(Long id) {
		return bookRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Book with id " + id + " not found"));
	}
}
