package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.BookReview;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface BookReviewRepository extends JpaRepository<BookReview, Long> {
	@EntityGraph(attributePaths = "author")
	Page<BookReview> findByBookIdOrderByCreatedAtDesc(Long bookId, Pageable pageable);

	Optional<BookReview> findByBookIdAndAuthorId(Long bookId, Long authorId);

	@Query("SELECT AVG(r.rating) FROM BookReview r WHERE r.book.id = :bookId")
	Double averageRating(@Param("bookId") Long bookId);

	long countByBookId(Long bookId);

	@Override
	@EntityGraph(attributePaths = "author")
	Optional<BookReview> findById(Long id);
}
