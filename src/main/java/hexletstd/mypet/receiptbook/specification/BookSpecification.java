package hexletstd.mypet.receiptbook.specification;

import hexletstd.mypet.receiptbook.dto.book.BookParamsDTO;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.BookFavorite;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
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
 * Спецификации для фильтрации списка книг.
 * <p>
 * Учитывает видимость книг для текущего пользователя, поиск по названию и описанию,
 * фильтр по автору, тегу, избранному и со-авторству. Для администратора фильтр
 * видимости не применяется.
 */
@Component
public class BookSpecification {
	/**
	 * Собирает спецификацию из параметров запроса и текущего пользователя.
	 *
	 * @param params параметры фильтрации и поиска
	 * @param currentUser текущий пользователь или {@code null} для гостя
	 * @return спецификация для {@link org.springframework.data.jpa.repository.JpaSpecificationExecutor}
	 */
	public Specification<Book> build(BookParamsDTO params, User currentUser) {
		return withVisibility(currentUser)
			.and(withQuery(params.getQ()))
		 .and(withAuthorId(params.getAuthorId()))
		 .and(withTagId(params.getTagId()))
		 .and(withFavorite(params.isFavorite(), currentUser))
		 .and(withCollaborator(params.isCollaborator(), currentUser));
	}

	/**
	 * Ограничивает выборку книгами, доступными текущему пользователю:
	 * публичные книги видны всем, приватные — только автору и администратору.
	 */
	private Specification<Book> withVisibility(User currentUser) {
		return (root, query, cb) -> {
			if (currentUser != null && currentUser.getRole() == Role.ADMIN) {
				return cb.conjunction();
			}

			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("visibility"), BookVisibility.PUBLIC));
			if (currentUser != null) {
				predicates.add(cb.equal(root.get("author").get("id"), currentUser.getId()));

				Subquery<Long> collaboratorSubquery = query.subquery(Long.class);
				Root<BookCollaborator> collaborator = collaboratorSubquery.from(BookCollaborator.class);
				collaboratorSubquery
					.select(collaborator.get("id"))
				 .where(
						 cb.equal(collaborator.get("book"), root),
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
	private Specification<Book> withQuery(String q) {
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
	 * Ограничивает выборку избранными книгами текущего пользователя.
	 */
	private Specification<Book> withFavorite(boolean favorite, User currentUser) {
		return (root, query, cb) -> {
			if (!favorite) {
				return cb.conjunction();
			}
			if (currentUser == null) {
				return cb.disjunction();
			}
			Subquery<Long> favoriteSubquery = query.subquery(Long.class);
			Root<BookFavorite> favoriteRoot = favoriteSubquery.from(BookFavorite.class);
			favoriteSubquery
				.select(favoriteRoot.get("id"))
			 .where(
					 cb.equal(favoriteRoot.get("book"), root),
					 cb.equal(favoriteRoot.get("user").get("id"), currentUser.getId())
			 );
			return cb.exists(favoriteSubquery);
		};
	}

	/**
	 * Ограничивает выборку книгами, где текущий пользователь — со-автор.
	 * <p>
	 * Чужие публичные книги не попадают, даже если доступны для чтения.
	 * Гость не может быть со-автором, поэтому получает пустую выборку.
	 */
	private Specification<Book> withCollaborator(boolean collaborator, User currentUser) {
		return (root, query, cb) -> {
			if (!collaborator) {
				return cb.conjunction();
			}
			if (currentUser == null) {
				return cb.disjunction();
			}
			Subquery<Long> collaboratorSubquery = query.subquery(Long.class);
			Root<BookCollaborator> collaboratorRoot = collaboratorSubquery.from(BookCollaborator.class);
			collaboratorSubquery
				.select(collaboratorRoot.get("id"))
			 .where(
					 cb.equal(collaboratorRoot.get("book"), root),
					 cb.equal(collaboratorRoot.get("user").get("id"), currentUser.getId())
			 );
			return cb.exists(collaboratorSubquery);
		};
	}

	/**
	 * Фильтрует книги по идентификатору автора.
	 */
	private Specification<Book> withAuthorId(Long authorId) {
		return (root, query, cb) -> authorId == null
				? cb.conjunction()
				: cb.equal(root.get("author").get("id"), authorId);
	}

	/**
	 * Фильтрует книги по тегу через join и убирает дубликаты из выборки.
	 */
	private Specification<Book> withTagId(Long tagId) {
		return (root, query, cb) -> {
			if (tagId == null) {
				return cb.conjunction();
			}

			Join<Book, Tag> join = root.join("tags");
			query.distinct(true);
			return cb.equal(join.get("id"), tagId);
		};
	}
}
