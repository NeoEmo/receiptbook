package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.RecipeDraft;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Репозиторий черновиков рецептов.
 */
@Repository
public interface RecipeDraftRepository extends JpaRepository<RecipeDraft, Long> {
	/**
	 * Возвращает черновики пользователя.
	 *
	 * @param authorId идентификатор владельца
	 * @param pageable параметры страницы
	 * @return страница черновиков
	 */
	Page<RecipeDraft> findByAuthorId(Long authorId, Pageable pageable);

	/**
	 * Находит черновик пользователя по идентификатору.
	 *
	 * @param id идентификатор черновика
	 * @param authorId идентификатор владельца
	 * @return черновик или пусто
	 */
	Optional<RecipeDraft> findByIdAndAuthorId(Long id, Long authorId);

	/**
	 * Считает активные черновики пользователя.
	 *
	 * @param authorId идентификатор владельца
	 * @return количество черновиков
	 */
	long countByAuthorId(Long authorId);

	/**
	 * Возвращает черновики, созданные раньше указанного момента.
	 *
	 * @param threshold граница срока жизни
	 * @return просроченные черновики
	 */
	List<RecipeDraft> findByCreatedAtBefore(LocalDateTime threshold);

	/**
	 * Возвращает черновики, созданные в указанном интервале.
	 *
	 * @param from начало интервала включительно
	 * @param to конец интервала включительно
	 * @return черновики в интервале
	 */
	List<RecipeDraft> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to);
}
