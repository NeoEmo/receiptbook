package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TagRepository extends JpaRepository<Tag, Long> {
	Optional<Tag> findByTitleIgnoreCase(String title);

	boolean existsByTitleIgnoreCase(String title);

	@Query("SELECT t FROM Tag t WHERE LOWER(t.title) LIKE :pattern ESCAPE '!'")
	List<Tag> search(@Param("pattern") String pattern, Pageable pageable);

	/**
	 * Ищет теги, доступные пользователю через публичные, собственные или collaborative-книги.
	 * <p>
	 * Теги без использований остаются видимыми, чтобы только что созданный тег не пропадал.
	 */
	@Query(
			"""
			SELECT DISTINCT t FROM Tag t
			WHERE LOWER(t.title) LIKE :pattern ESCAPE '!'
			AND (
			:admin = TRUE
			OR (
				NOT EXISTS (SELECT bt.id FROM Book b JOIN b.tags bt WHERE bt = t)
				AND NOT EXISTS (SELECT rt.id FROM Recipe r JOIN r.tags rt WHERE rt = t)
			)
			OR EXISTS (
				SELECT bt.id FROM Book b JOIN b.tags bt
				WHERE bt = t
				AND (
				b.visibility = :publicVisibility
				OR (
					:userId IS NOT NULL
					AND (
					b.author.id = :userId
					OR EXISTS (
						SELECT c.id FROM BookCollaborator c
						WHERE c.book = b AND c.user.id = :userId
					)
					)
				)
				)
			)
			OR EXISTS (
				SELECT rt.id FROM Recipe r JOIN r.tags rt
				WHERE rt = t
				AND (
				r.book.visibility = :publicVisibility
				OR (
					:userId IS NOT NULL
					AND (
					r.book.author.id = :userId
					OR EXISTS (
						SELECT c.id FROM BookCollaborator c
						WHERE c.book = r.book AND c.user.id = :userId
					)
					)
				)
				)
			)
			)
			"""
	)
	List<Tag> searchVisible(
			@Param("pattern") String pattern,
			@Param("userId") Long userId,
			@Param("admin") boolean admin,
			@Param("publicVisibility") BookVisibility publicVisibility,
			Pageable pageable
	);

	/**
	 * Находит тег, если он виден пользователю.
	 */
	@Query(
			"""
			SELECT t FROM Tag t
			WHERE t.id = :id
			AND (
			:admin = TRUE
			OR (
				NOT EXISTS (SELECT bt.id FROM Book b JOIN b.tags bt WHERE bt = t)
				AND NOT EXISTS (SELECT rt.id FROM Recipe r JOIN r.tags rt WHERE rt = t)
			)
			OR EXISTS (
				SELECT bt.id FROM Book b JOIN b.tags bt
				WHERE bt = t
				AND (
				b.visibility = :publicVisibility
				OR (
					:userId IS NOT NULL
					AND (
					b.author.id = :userId
					OR EXISTS (
						SELECT c.id FROM BookCollaborator c
						WHERE c.book = b AND c.user.id = :userId
					)
					)
				)
				)
			)
			OR EXISTS (
				SELECT rt.id FROM Recipe r JOIN r.tags rt
				WHERE rt = t
				AND (
				r.book.visibility = :publicVisibility
				OR (
					:userId IS NOT NULL
					AND (
					r.book.author.id = :userId
					OR EXISTS (
						SELECT c.id FROM BookCollaborator c
						WHERE c.book = r.book AND c.user.id = :userId
					)
					)
				)
				)
			)
			)
			"""
	)
	Optional<Tag> findVisibleById(
			@Param("id") Long id,
			@Param("userId") Long userId,
			@Param("admin") boolean admin,
			@Param("publicVisibility") BookVisibility publicVisibility
	);
}
