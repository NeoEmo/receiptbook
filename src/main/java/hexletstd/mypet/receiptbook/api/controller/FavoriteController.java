package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.FavoriteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Избранные книги и рецепты.
 */
@RestController
@RequestMapping("/api")
public class FavoriteController {
	private final FavoriteService favoriteService;
	private final CurrentUser currentUser;

	public FavoriteController(FavoriteService favoriteService, CurrentUser currentUser) {
		this.favoriteService = favoriteService;
		this.currentUser = currentUser;
	}

	@PostMapping("/books/{bookId}/favorite")
	public ResponseEntity<Void> favoriteBook(@PathVariable Long bookId) {
		favoriteService.favoriteBook(bookId, currentUser.require());
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/books/{bookId}/favorite")
	public ResponseEntity<Void> unfavoriteBook(@PathVariable Long bookId) {
		favoriteService.unfavoriteBook(bookId, currentUser.require());
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/recipes/{recipeId}/favorite")
	public ResponseEntity<Void> favoriteRecipe(@PathVariable Long recipeId) {
		favoriteService.favoriteRecipe(recipeId, currentUser.require());
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/recipes/{recipeId}/favorite")
	public ResponseEntity<Void> unfavoriteRecipe(@PathVariable Long recipeId) {
		favoriteService.unfavoriteRecipe(recipeId, currentUser.require());
		return ResponseEntity.noContent().build();
	}
}
