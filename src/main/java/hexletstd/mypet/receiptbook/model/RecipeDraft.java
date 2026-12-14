package hexletstd.mypet.receiptbook.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * Временный рецепт: черновик пользователя со скриншотами.
 * <p>
 * Черновик принадлежит одному пользователю и не входит в книгу. Он живёт
 * ограниченное время и удаляется планировщиком вместе со скриншотами.
 * Используется как вход для будущего разбора скриншотов; сейчас хранит только
 * изображения и не содержит полей рецепта.
 * <ul>
 *   <li>{@code RecipeDraftDTO} — представление черновика в ответах;</li>
 *   <li>{@code RecipeDraftScreenshotDTO} — один скриншот черновика.</li>
 * </ul>
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "recipe_drafts")
public class RecipeDraft extends SuperObject {
	/**
	 * Владелец черновика. Другие пользователи черновик не видят.
	 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id", nullable = false)
	private User author;
	/**
	 * Дата и время создания черновика. От неё считается срок жизни.
	 */
	@CreatedDate
	@Column(nullable = false)
	private LocalDateTime createdAt;
	/**
	 * Дата и время последнего изменения черновика.
	 */
	@LastModifiedDate
	private LocalDateTime updatedAt;
	/**
	 * Скриншоты черновика в порядке загрузки; удаляются вместе с черновиком.
	 */
	@BatchSize(size = 50)
	@OneToMany(mappedBy = "draft", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("sortOrder ASC")
	private List<RecipeDraftScreenshot> screenshots = new ArrayList<>();
}
