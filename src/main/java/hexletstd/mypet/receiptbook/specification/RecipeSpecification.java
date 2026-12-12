package hexletstd.mypet.receiptbook.specification;

import hexletstd.mypet.receiptbook.dto.recipe.RecipeParamsDTO;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeFavorite;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.util.LikePattern;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

/**
 * Спецификации для фильтрации списка рецептов.
 * <p>
 * Учитывает видимость книги, поиск по названию/описанию, фильтры по книге,
 * категории, тегу, сложности, кухне и автору.
 */
@Component
public class RecipeSpecification {
	/**
	 * Собирает спецификацию из параметров запроса и текущего пользователя.
	 *
	 * @param params параметры фильтрации и поиска
	 * @param currentUser текущий пользователь или {@code null} для гостя
	 * @return спецификация для {@link org.springframework.data.jpa.repository.JpaSpecificationExecutor}
	 */
	public Specification<Recipe> build(RecipeParamsDTO params, User currentUser) {
		return withVisibility(currentUser)
			.and(withQuery(params.getQ()))
		 .and(withBookId(params.getBookId()))
		 .and(withCategoryId(params.getCategoryId()))
		 .and(withTagId(params.getTagId()))
		 .and(withDifficulty(params.getDifficulty()))
		 .and(withCuisine(params.getCuisine()))
		 .and(withAuthorId(params.getAuthorId()))
		 .and(withFavorite(params.isFavorite(), currentUser));
	}

	/**
	 * Ограничивает выборку рецептами из книг, доступных текущему пользователю:
	 * публичные книги видны всем, приватные — только автору книги и администратору.
	 */
	private Specification<Recipe> withVisibility(User currentUser) {
		return (root, query, cb) -> {
			if (currentUser != null && currentUser.getRole() == Role.ADMIN) {
				return cb.conjunction();
			}

			Join<Recipe, Book> book = root.join("book");
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(book.get("visibility"), BookVisibility.PUBLIC));
			if (currentUser != null) {
				predicates.add(cb.equal(book.get("author").get("id"), currentUser.getId()));

				Subquery<Long> collaboratorSubquery = query.subquery(Long.class);
				Root<BookCollaborator> collaborator = collaboratorSubquery.from(BookCollaborator.class);
				collaboratorSubquery
					.select(collaborator.get("id"))
				 .where(
						 cb.equal(collaborator.get("book"), book),
						 cb.equal(collaborator.get("user").get("id"), currentUser.getId())
				 );
				predicates.add(cb.exists(collaboratorSubquery));
			}
			return cb.or(predicates.toArray(new Predicate[0]));
		};
	}

	/**
	 * Добавляет поиск по названию и описанию без учёта регистра.
	 * <p>
	 * Несколько слов объединяются через {@code AND}: каждое слово должно встретиться
	 * хотя бы в названии или описании.
	 */
	private Specification<Recipe> withQuery(String q) {
		return (root, query, cb) -> {
			if (q == null || q.isBlank()) {
				return cb.conjunction();
			}

			List<Predicate> predicates = new ArrayList<>();
			for (String term : q.trim().split("\\s+")) {
				String pattern = LikePattern.contains(term);
				predicates.add(cb.or(
						cb.like(cb.lower(root.get("title")), pattern, LikePattern.escapeChar()),
						cb.like(cb.lower(root.get("description")), pattern, LikePattern.escapeChar())
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};
	}

	/**
	 * Ограничивает выборку избранными рецептами текущего пользователя.
	 */
	private Specification<Recipe> withFavorite(boolean favorite, User currentUser) {
		return (root, query, cb) -> {
			if (!favorite) {
				return cb.conjunction();
			}
			if (currentUser == null) {
				return cb.disjunction();
			}
			Subquery<Long> favoriteSubquery = query.subquery(Long.class);
			Root<RecipeFavorite> favoriteRoot = favoriteSubquery.from(RecipeFavorite.class);
			favoriteSubquery
				.select(favoriteRoot.get("id"))
			 .where(
					 cb.equal(favoriteRoot.get("recipe"), root),
					 cb.equal(favoriteRoot.get("user").get("id"), currentUser.getId())
			 );
			return cb.exists(favoriteSubquery);
		};
	}

	/**
	 * Фильтрует рецепты по книге.
	 */
	private Specification<Recipe> withBookId(Long bookId) {
		return (root, query, cb) -> bookId == null
				? cb.conjunction()
				: cb.equal(root.get("book").get("id"), bookId);
	}

	/**
	 * Фильтрует рецепты по категории.
	 */
	private Specification<Recipe> withCategoryId(Long categoryId) {
		return (root, query, cb) -> categoryId == null
				? cb.conjunction()
				: cb.equal(root.get("category").get("id"), categoryId);
	}

	/**
	 * Фильтрует рецепты по тегу через join и убирает дубликаты из выборки.
	 */
	private Specification<Recipe> withTagId(Long tagId) {
		return (root, query, cb) -> {
			if (tagId == null) {
				return cb.conjunction();
			}

			Join<Recipe, Tag> join = root.join("tags");
			query.distinct(true);
			return cb.equal(join.get("id"), tagId);
		};
	}

	/**
	 * Фильтрует рецепты по сложности.
	 */
	private Specification<Recipe> withDifficulty(Difficulty difficulty) {
		return (root, query, cb) -> difficulty == null
				? cb.conjunction()
				: cb.equal(root.get("difficulty"), difficulty);
	}

	/**
	 * Фильтрует рецепты по кухне.
	 */
	private Specification<Recipe> withCuisine(Cuisine cuisine) {
		return (root, query, cb) -> cuisine == null ? cb.conjunction() : cb.equal(root.get("cuisine"), cuisine);
	}

	/**
	 * Фильтрует рецепты по идентификатору автора.
	 */
	private Specification<Recipe> withAuthorId(Long authorId) {
		return (root, query, cb) -> authorId == null
				? cb.conjunction()
				: cb.equal(root.get("author").get("id"), authorId);
	}
}
