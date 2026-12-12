package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookFavorite;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeFavorite;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.repository.BookFavoriteRepository;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.RecipeFavoriteRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Избранные книги и рецепты.
 */
@Service
@Transactional(readOnly = true)
public class FavoriteService {
	private final BookFavoriteRepository bookFavoriteRepository;
	private final RecipeFavoriteRepository recipeFavoriteRepository;
	private final BookRepository bookRepository;
	private final RecipeRepository recipeRepository;
	private final BookAccess bookAccess;

	public FavoriteService(
			BookFavoriteRepository bookFavoriteRepository,
			RecipeFavoriteRepository recipeFavoriteRepository,
			BookRepository bookRepository,
			RecipeRepository recipeRepository,
			BookAccess bookAccess
	) {
		this.bookFavoriteRepository = bookFavoriteRepository;
		this.recipeFavoriteRepository = recipeFavoriteRepository;
		this.bookRepository = bookRepository;
		this.recipeRepository = recipeRepository;
		this.bookAccess = bookAccess;
	}

	@Transactional
	public void favoriteBook(Long bookId, User currentUser) {
		Book book = bookRepository
			.findById(bookId)
		 .orElseThrow(() -> new ResourceNotFoundException("Book with id " + bookId + " not found"));
		bookAccess.checkRead(book, currentUser);
		if (bookFavoriteRepository.findByUserIdAndBookId(currentUser.getId(), bookId).isEmpty()) {
			BookFavorite favorite = new BookFavorite();
			favorite.setUser(currentUser);
			favorite.setBook(book);
			bookFavoriteRepository.save(favorite);
		}
	}

	@Transactional
	public void unfavoriteBook(Long bookId, User currentUser) {
		bookFavoriteRepository.deleteByUserIdAndBookId(currentUser.getId(), bookId);
	}

	@Transactional
	public void favoriteRecipe(Long recipeId, User currentUser) {
		Recipe recipe = recipeRepository
			.findById(recipeId)
		 .orElseThrow(() -> new ResourceNotFoundException("Recipe with id " + recipeId + " not found"));
		bookAccess.checkRead(recipe.getBook(), currentUser);
		if (recipeFavoriteRepository.findByUserIdAndRecipeId(currentUser.getId(), recipeId).isEmpty()) {
			RecipeFavorite favorite = new RecipeFavorite();
			favorite.setUser(currentUser);
			favorite.setRecipe(recipe);
			recipeFavoriteRepository.save(favorite);
		}
	}

	@Transactional
	public void unfavoriteRecipe(Long recipeId, User currentUser) {
		recipeFavoriteRepository.deleteByUserIdAndRecipeId(currentUser.getId(), recipeId);
	}

	public Set<Long> favoriteBookIds(User currentUser, Collection<Long> bookIds) {
		if (currentUser == null || bookIds == null || bookIds.isEmpty()) {
			return Set.of();
		}
		return bookFavoriteRepository
			.findByUserIdAndBookIdIn(currentUser.getId(), bookIds)
		 .stream()
		 .map(favorite -> favorite.getBook().getId())
		 .collect(Collectors.toSet());
	}

	public Set<Long> favoriteRecipeIds(User currentUser, Collection<Long> recipeIds) {
		if (currentUser == null || recipeIds == null || recipeIds.isEmpty()) {
			return Set.of();
		}
		return recipeFavoriteRepository
			.findByUserIdAndRecipeIdIn(currentUser.getId(), recipeIds)
		 .stream()
		 .map(favorite -> favorite.getRecipe().getId())
		 .collect(Collectors.toSet());
	}
}
