package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.RecipeFavorite;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RecipeFavoriteRepository extends JpaRepository<RecipeFavorite, Long> {
	Optional<RecipeFavorite> findByUserIdAndRecipeId(Long userId, Long recipeId);

	List<RecipeFavorite> findByUserIdAndRecipeIdIn(Long userId, Collection<Long> recipeIds);

	List<RecipeFavorite> findByUserId(Long userId);

	void deleteByUserIdAndRecipeId(Long userId, Long recipeId);
}
