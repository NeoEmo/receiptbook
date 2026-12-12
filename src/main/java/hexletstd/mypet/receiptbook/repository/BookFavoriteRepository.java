package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.BookFavorite;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BookFavoriteRepository extends JpaRepository<BookFavorite, Long> {
	Optional<BookFavorite> findByUserIdAndBookId(Long userId, Long bookId);

	List<BookFavorite> findByUserIdAndBookIdIn(Long userId, Collection<Long> bookIds);

	List<BookFavorite> findByUserId(Long userId);

	void deleteByUserIdAndBookId(Long userId, Long bookId);
}
