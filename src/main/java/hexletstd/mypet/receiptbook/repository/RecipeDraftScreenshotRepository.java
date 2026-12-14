package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.RecipeDraftScreenshot;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Репозиторий скриншотов черновиков рецептов.
 */
@Repository
public interface RecipeDraftScreenshotRepository extends JpaRepository<RecipeDraftScreenshot, Long> {
	/**
	 * Находит скриншот по идентификатору и черновику.
	 *
	 * @param id идентификатор скриншота
	 * @param draftId идентификатор черновика
	 * @return скриншот или пусто
	 */
	Optional<RecipeDraftScreenshot> findByIdAndDraftId(Long id, Long draftId);

	/**
	 * Считает скриншоты черновика.
	 *
	 * @param draftId идентификатор черновика
	 * @return количество скриншотов
	 */
	long countByDraftId(Long draftId);

	/**
	 * Суммирует размер скриншотов пользователя по всем черновикам.
	 *
	 * @param authorId идентификатор владельца
	 * @return суммарный размер в байтах или {@code null}, если скриншотов нет
	 */
	@Query("SELECT SUM(s.sizeBytes) FROM RecipeDraftScreenshot s WHERE s.draft.author.id = :authorId")
	Long sumSizeBytesByAuthorId(@Param("authorId") Long authorId);

	/**
	 * Возвращает максимальный порядок скриншотов черновика.
	 *
	 * @param draftId идентификатор черновика
	 * @return максимальный порядок или {@code null}, если скриншотов нет
	 */
	@Query("SELECT MAX(s.sortOrder) FROM RecipeDraftScreenshot s WHERE s.draft.id = :draftId")
	Integer maxSortOrder(@Param("draftId") Long draftId);
}
