package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.RecipeReview;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RecipeReviewRepository extends JpaRepository<RecipeReview, Long> {
	@EntityGraph(attributePaths = "author")
	Page<RecipeReview> findByRecipeIdOrderByCreatedAtDesc(Long recipeId, Pageable pageable);

	Optional<RecipeReview> findByRecipeIdAndAuthorId(Long recipeId, Long authorId);

	@Query("SELECT AVG(r.rating) FROM RecipeReview r WHERE r.recipe.id = :recipeId")
	Double averageRating(@Param("recipeId") Long recipeId);

	long countByRecipeId(Long recipeId);

	@Override
	@EntityGraph(attributePaths = "author")
	Optional<RecipeReview> findById(Long id);
}
