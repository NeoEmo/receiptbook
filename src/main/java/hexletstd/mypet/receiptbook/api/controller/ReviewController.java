package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewCreateDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewDTO;
import hexletstd.mypet.receiptbook.dto.review.ReviewPatchDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Отзывы и рейтинги книг и рецептов.
 */
@RestController
@RequestMapping("/api")
public class ReviewController {
	private final ReviewService reviewService;
	private final CurrentUser currentUser;

	public ReviewController(ReviewService reviewService, CurrentUser currentUser) {
		this.reviewService = reviewService;
		this.currentUser = currentUser;
	}

	@GetMapping("/books/{bookId}/reviews")
	public ResponseEntity<PageDTO<ReviewDTO>> findBookReviews(
			@PathVariable Long bookId,
			@RequestParam(defaultValue = "1") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(reviewService.findBookReviews(bookId, page, size));
	}

	@GetMapping("/books/{bookId}/reviews/mine")
	public ResponseEntity<ReviewDTO> findMyBookReview(@PathVariable Long bookId) {
		return ResponseEntity.ok(reviewService.findMyBookReview(bookId, currentUser.require()));
	}

	@PostMapping("/books/{bookId}/reviews")
	public ResponseEntity<ReviewDTO> createBookReview(
			@PathVariable Long bookId,
			@Valid @RequestBody ReviewCreateDTO dto
	) {
		return ResponseEntity
			.status(HttpStatus.CREATED)
		 .body(reviewService.createBookReview(bookId, dto, currentUser.require()));
	}

	@PatchMapping("/book-reviews/{id}")
	public ResponseEntity<ReviewDTO> updateBookReview(
			@PathVariable Long id,
			@Valid @RequestBody ReviewPatchDTO dto
	) {
		return ResponseEntity.ok(reviewService.updateBookReview(id, dto, currentUser.require()));
	}

	@DeleteMapping("/book-reviews/{id}")
	public ResponseEntity<Void> deleteBookReview(@PathVariable Long id) {
		reviewService.deleteBookReview(id, currentUser.require());
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/recipes/{recipeId}/reviews")
	public ResponseEntity<PageDTO<ReviewDTO>> findRecipeReviews(
			@PathVariable Long recipeId,
			@RequestParam(defaultValue = "1") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(reviewService.findRecipeReviews(recipeId, page, size));
	}

	@GetMapping("/recipes/{recipeId}/reviews/mine")
	public ResponseEntity<ReviewDTO> findMyRecipeReview(@PathVariable Long recipeId) {
		return ResponseEntity.ok(reviewService.findMyRecipeReview(recipeId, currentUser.require()));
	}

	@PostMapping("/recipes/{recipeId}/reviews")
	public ResponseEntity<ReviewDTO> createRecipeReview(
			@PathVariable Long recipeId,
			@Valid @RequestBody ReviewCreateDTO dto
	) {
		return ResponseEntity
			.status(HttpStatus.CREATED)
		 .body(reviewService.createRecipeReview(recipeId, dto, currentUser.require()));
	}

	@PatchMapping("/recipe-reviews/{id}")
	public ResponseEntity<ReviewDTO> updateRecipeReview(
			@PathVariable Long id,
			@Valid @RequestBody ReviewPatchDTO dto
	) {
		return ResponseEntity.ok(reviewService.updateRecipeReview(id, dto, currentUser.require()));
	}

	@DeleteMapping("/recipe-reviews/{id}")
	public ResponseEntity<Void> deleteRecipeReview(@PathVariable Long id) {
		reviewService.deleteRecipeReview(id, currentUser.require());
		return ResponseEntity.noContent().build();
	}
}
