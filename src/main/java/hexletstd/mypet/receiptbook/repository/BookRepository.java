package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.Book;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {
	@Override
	@EntityGraph(attributePaths = "author")
	Page<Book> findAll(Specification<Book> spec, Pageable pageable);

	@Override
	@EntityGraph(attributePaths = "author")
	Optional<Book> findById(Long id);

	List<Book> findByAuthorId(Long authorId);

	boolean existsByTitleIgnoreCaseAndAuthorId(String title, Long authorId);

	Optional<Book> findFirstByTitleIgnoreCaseAndAuthorEmailIgnoreCase(String title, String email);
}
