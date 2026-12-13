package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.Recipe;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RecipeRepository extends JpaRepository<Recipe, Long>, JpaSpecificationExecutor<Recipe> {
	long countByBookId(Long bookId);

	boolean existsByCategoryId(Long categoryId);

	@Query(
			"SELECT r.book.id AS bookId, COUNT(r) AS recipeCount"
			+ " FROM Recipe r WHERE r.book.id IN :bookIds GROUP BY r.book.id"
	)
	List<BookRecipeCount> countByBookIds(@Param("bookIds") Collection<Long> bookIds);

	@Override
	@EntityGraph(attributePaths = {"book", "author", "category"})
	Page<Recipe> findAll(Specification<Recipe> spec, Pageable pageable);

	@Override
	@EntityGraph(attributePaths = {"book", "author", "category"})
	Optional<Recipe> findById(Long id);

	boolean existsByTitleIgnoreCaseAndBookId(String title, Long bookId);

	Optional<Recipe> findFirstByTitleIgnoreCaseAndBookTitleIgnoreCase(String title, String bookTitle);

	@Modifying(flushAutomatically = true)
	@Query("UPDATE Recipe r SET r.createdAt = :createdAt, r.updatedAt = :updatedAt WHERE r.id = :id")
	int updateTimestamps(
			@Param("id") Long id,
			@Param("createdAt") LocalDateTime createdAt,
			@Param("updatedAt") LocalDateTime updatedAt
	);

	/**
	 * Проекция количества рецептов по книге для пакетного подсчёта.
	 */
	interface BookRecipeCount {
		Long getBookId();

		long getRecipeCount();
	}
}
