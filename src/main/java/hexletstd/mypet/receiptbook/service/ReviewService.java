package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewCreateDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewPatchDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookReview;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeReview;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.BookReviewRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.repository.RecipeReviewRepository;
import java.util.function.Consumer;
import org.openapitools.jackson.nullable.JsonNullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Отзывы и рейтинги книг и рецептов.
 */
@Service
@Transactional(readOnly = true)
public class ReviewService {
	private final BookRepository bookRepository;
	private final RecipeRepository recipeRepository;
	private final BookReviewRepository bookReviewRepository;
	private final RecipeReviewRepository recipeReviewRepository;

	public ReviewService(
			BookRepository bookRepository,
			RecipeRepository recipeRepository,
			BookReviewRepository bookReviewRepository,
			RecipeReviewRepository recipeReviewRepository
	) {
		this.bookRepository = bookRepository;
		this.recipeRepository = recipeRepository;
		this.bookReviewRepository = bookReviewRepository;
		this.recipeReviewRepository = recipeReviewRepository;
	}

	public PageDTO<ReviewDTO> findBookReviews(Long bookId, int page, int size) {
		Book book = findBook(bookId);
		requirePublic(book);
		Pageable pageable = pageable(page, size);
		Page<BookReview> reviews = bookReviewRepository.findByBookIdOrderByCreatedAtDesc(bookId, pageable);
		return PageDTO.of(
				reviews.getContent().stream().map(this::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				reviews.getTotalElements()
		);
	}

	/**
	 * Возвращает отзыв текущего пользователя на книгу.
	 *
	 * @param bookId идентификатор книги
	 * @param currentUser текущий пользователь
	 * @return отзыв
	 */
	public ReviewDTO findMyBookReview(Long bookId, User currentUser) {
		Book book = findBook(bookId);
		requirePublic(book);
		return bookReviewRepository
			.findByBookIdAndAuthorId(bookId, currentUser.getId())
		 .map(this::toDTO)
		 .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
	}

	@Transactional
	public ReviewDTO createBookReview(Long bookId, ReviewCreateDTO dto, User currentUser) {
		Book book = findBook(bookId);
		requirePublic(book);
		if (book.getAuthor().getId().equals(currentUser.getId())) {
			throw new BadRequestException("Book author cannot review own book");
		}
		if (bookReviewRepository.findByBookIdAndAuthorId(bookId, currentUser.getId()).isPresent()) {
			throw new ResourceAlreadyExistsException("Review already exists");
		}
		validateRating(dto.getRating());
		BookReview review = new BookReview();
		review.setBook(book);
		review.setAuthor(currentUser);
		review.setRating(dto.getRating());
		review.setText(dto.getText());
		BookReview saved = bookReviewRepository.save(review);
		recalculateBook(book);
		return toDTO(saved);
	}

	@Transactional
	public ReviewDTO updateBookReview(Long id, ReviewPatchDTO dto, User currentUser) {
		BookReview review = findBookReview(id);
		requireAuthorOrAdmin(review.getAuthor(), currentUser);
		applyPatch(dto, review::setRating, review::setText);
		BookReview saved = bookReviewRepository.save(review);
		recalculateBook(review.getBook());
		return toDTO(saved);
	}

	@Transactional
	public void deleteBookReview(Long id, User currentUser) {
		BookReview review = findBookReview(id);
		requireAuthorOrAdmin(review.getAuthor(), currentUser);
		Book book = review.getBook();
		bookReviewRepository.delete(review);
		recalculateBook(book);
	}

	public PageDTO<ReviewDTO> findRecipeReviews(Long recipeId, int page, int size) {
		Recipe recipe = findRecipe(recipeId);
		requirePublic(recipe.getBook());
		Pageable pageable = pageable(page, size);
		Page<RecipeReview> reviews =
				recipeReviewRepository.findByRecipeIdOrderByCreatedAtDesc(recipeId, pageable);
		return PageDTO.of(
				reviews.getContent().stream().map(this::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				reviews.getTotalElements()
		);
	}

	/**
	 * Возвращает отзыв текущего пользователя на рецепт.
	 *
	 * @param recipeId идентификатор рецепта
	 * @param currentUser текущий пользователь
	 * @return отзыв
	 */
	public ReviewDTO findMyRecipeReview(Long recipeId, User currentUser) {
		Recipe recipe = findRecipe(recipeId);
		requirePublic(recipe.getBook());
		return recipeReviewRepository
			.findByRecipeIdAndAuthorId(recipeId, currentUser.getId())
		 .map(this::toDTO)
		 .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
	}

	@Transactional
	public ReviewDTO createRecipeReview(Long recipeId, ReviewCreateDTO dto, User currentUser) {
		Recipe recipe = findRecipe(recipeId);
		requirePublic(recipe.getBook());
		if (recipe.getAuthor().getId().equals(currentUser.getId())) {
			throw new BadRequestException("Recipe author cannot review own recipe");
		}
		if (recipeReviewRepository.findByRecipeIdAndAuthorId(recipeId, currentUser.getId()).isPresent()) {
			throw new ResourceAlreadyExistsException("Review already exists");
		}
		validateRating(dto.getRating());
		RecipeReview review = new RecipeReview();
		review.setRecipe(recipe);
		review.setAuthor(currentUser);
		review.setRating(dto.getRating());
		review.setText(dto.getText());
		RecipeReview saved = recipeReviewRepository.save(review);
		recalculateRecipe(recipe);
		return toDTO(saved);
	}

	@Transactional
	public ReviewDTO updateRecipeReview(Long id, ReviewPatchDTO dto, User currentUser) {
		RecipeReview review = findRecipeReview(id);
		requireAuthorOrAdmin(review.getAuthor(), currentUser);
		applyPatch(dto, review::setRating, review::setText);
		RecipeReview saved = recipeReviewRepository.save(review);
		recalculateRecipe(review.getRecipe());
		return toDTO(saved);
	}

	@Transactional
	public void deleteRecipeReview(Long id, User currentUser) {
		RecipeReview review = findRecipeReview(id);
		requireAuthorOrAdmin(review.getAuthor(), currentUser);
		Recipe recipe = review.getRecipe();
		recipeReviewRepository.delete(review);
		recalculateRecipe(recipe);
	}

	private void applyPatch(ReviewPatchDTO dto, Consumer<Double> ratingSetter, Consumer<String> textSetter) {
		if (isPresent(dto.getRating())) {
			validateRating(dto.getRating().get());
			ratingSetter.accept(dto.getRating().get());
		}
		if (isPresent(dto.getText())) {
			textSetter.accept(dto.getText().get());
		}
	}

	private void validateRating(Double rating) {
		if (rating == null || rating < 0 || rating > 5) {
			throw new BadRequestException("Rating must be between 0 and 5");
		}
		if (Math.abs(rating * 2 - Math.rint(rating * 2)) > 1e-9) {
			throw new BadRequestException("Rating must be a multiple of 0.5");
		}
	}

	private void requirePublic(Book book) {
		if (book.getVisibility() != BookVisibility.PUBLIC) {
			throw new ResourceNotFoundException("Book with id " + book.getId() + " not found");
		}
	}

	private void requireAuthorOrAdmin(User author, User currentUser) {
		if (!author.getId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
			throw new ForbiddenException("You don't have permission to modify this review");
		}
	}

	private void recalculateBook(Book book) {
		Double average = bookReviewRepository.averageRating(book.getId());
		book.setRating(average == null ? 0 : Math.round(average * 100) / 100.0);
		book.setReviewCount((int) bookReviewRepository.countByBookId(book.getId()));
	}

	private void recalculateRecipe(Recipe recipe) {
		Double average = recipeReviewRepository.averageRating(recipe.getId());
		recipe.setRating(average == null ? 0 : Math.round(average * 100) / 100.0);
		recipe.setReviewCount((int) recipeReviewRepository.countByRecipeId(recipe.getId()));
	}

	private Pageable pageable(int page, int size) {
		return PageRequest.of(
				Math.max(page, 1) - 1,
				Math.clamp(size, 1, 50),
				Sort.by(Sort.Direction.DESC, "createdAt")
		);
	}

	private Book findBook(Long id) {
		return bookRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Book with id " + id + " not found"));
	}

	private Recipe findRecipe(Long id) {
		return recipeRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe with id " + id + " not found"));
	}

	private BookReview findBookReview(Long id) {
		return bookReviewRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Review with id " + id + " not found"));
	}

	private RecipeReview findRecipeReview(Long id) {
		return recipeReviewRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Review with id " + id + " not found"));
	}

	private boolean isPresent(JsonNullable<?> value) {
		return value != null && value.isPresent();
	}

	private ReviewDTO toDTO(BookReview review) {
		ReviewDTO dto = new ReviewDTO();
		dto.setId(review.getId());
		dto.setAuthorId(review.getAuthor().getId());
		dto.setAuthorName(review.getAuthor().getFullName());
		dto.setRating(review.getRating());
		dto.setText(review.getText());
		dto.setCreatedAt(review.getCreatedAt());
		dto.setUpdatedAt(review.getUpdatedAt());
		return dto;
	}

	private ReviewDTO toDTO(RecipeReview review) {
		ReviewDTO dto = new ReviewDTO();
		dto.setId(review.getId());
		dto.setAuthorId(review.getAuthor().getId());
		dto.setAuthorName(review.getAuthor().getFullName());
		dto.setRating(review.getRating());
		dto.setText(review.getText());
		dto.setCreatedAt(review.getCreatedAt());
		dto.setUpdatedAt(review.getUpdatedAt());
		return dto;
	}
}
