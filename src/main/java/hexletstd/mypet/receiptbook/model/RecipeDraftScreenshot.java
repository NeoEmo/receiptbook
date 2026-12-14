package hexletstd.mypet.receiptbook.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * Скриншот черновика рецепта.
 * <p>
 * Файл лежит в локальном хранилище и доступен по публичному URL вида
 * {@code /api/files/{uuid}.png}. Порядок задаётся полем {@code sortOrder}
 * (колонка {@code sort_order}, потому что {@code position} — зарезервированное
 * слово в PostgreSQL).
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "recipe_draft_screenshots")
public class RecipeDraftScreenshot extends SuperObject {
	/**
	 * Черновик, к которому относится скриншот.
	 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "draft_id", nullable = false)
	private RecipeDraft draft;
	/**
	 * Публичный URL файла.
	 */
	@Column(nullable = false)
	private String url;
	/**
	 * Порядок скриншота внутри черновика, начиная с 1.
	 */
	@Column(name = "sort_order", nullable = false)
	private int sortOrder;
	/**
	 * Размер файла в байтах. Нужен для квоты пользователя и для отображения.
	 */
	@Column(name = "size_bytes", nullable = false)
	private long sizeBytes;
	/**
	 * Дата и время загрузки скриншота.
	 */
	@CreatedDate
	@Column(nullable = false)
	private LocalDateTime createdAt;
}
