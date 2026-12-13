package hexletstd.mypet.receiptbook.model;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * Сущность книги рецептов.
 * <p>
 * Книга принадлежит автору, содержит рецепты и теги. Для работы с ней используются DTO:
 * <ul>
 *   <li>{@code BookDTO} — представление книги в ответах, включая количество рецептов;</li>
 *   <li>{@code BookCreateDTO} — создание книги;</li>
 *   <li>{@code BookPatchDTO} — частичное обновление книги;</li>
 *   <li>{@code BookParamsDTO} — параметры фильтрации и сортировки списка.</li>
 * </ul>
 * Списки книг возвращаются в {@code PageDTO<BookDTO>}.
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "books")
public class Book extends SuperObject {
	/**
	 * Название книги.
	 */
	@Column(nullable = false)
	private String title;
	/**
	 * Описание книги.
	 */
	private String description;
	/**
	 * Видимость книги.
	 */
	@Enumerated(EnumType.STRING)
	private BookVisibility visibility = BookVisibility.PRIVATE;
	/**
	 * Шрифт оформления книги.
	 */
	@Enumerated(EnumType.STRING)
	@Column(name = "font_family", nullable = false, length = 16)
	private FontFamily fontFamily = FontFamily.DEFAULT;
	/**
	 * URL иконки книги. Зарезервировано для будущей функциональности и пока не используется в DTO.
	 */
	@Column(name = "icon_url")
	private String iconUrl;
	/**
	 * Рецепты, входящие в книгу. При удалении книги удаляются вместе с ней.
	 */
	@OneToMany(mappedBy = "book", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<Recipe> recipes = new ArrayList<>();
	/**
	 * Автор книги.
	 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id", nullable = false)
	private User author;
	/**
	 * Дата и время создания книги.
	 */
	@CreatedDate
	private LocalDateTime createdAt;
	/**
	 * Дата и время последнего обновления книги.
	 */
	@LastModifiedDate
	private LocalDateTime updatedAt;
	/**
	 * Кто создал книгу.
	 */
	@CreatedBy
	@Column(name = "created_by_id")
	private Long createdById;
	/**
	 * Кто последним обновил книгу.
	 */
	@LastModifiedBy
	@Column(name = "updated_by_id")
	private Long updatedById;
	/**
	 * Средний рейтинг книги.
	 */
	private double rating;
	/**
	 * Количество отзывов книги.
	 */
	private int reviewCount;
	/**
	 * Версия сущности для оптимистичной блокировки.
	 */
	@Version
	private Long version;
	/**
	 * Теги книги; связь многие-ко-многим через таблицу {@code book_tags}.
	 */
	@BatchSize(size = 50)
	@ManyToMany
	@JoinTable(
			name = "book_tags",
			joinColumns = @JoinColumn(name = "book_id"),
			inverseJoinColumns = @JoinColumn(name = "tag_id")
	)
	private List<Tag> tags = new ArrayList<>();
	/**
	 * Книга-источник, если это форк.
	 */
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "forked_from_id")
	private Book forkedFrom;
	/**
	 * Снимок названия книги-источника на момент форка.
	 */
	@Column(name = "forked_from_title")
	private String forkedFromTitle;
	/**
	 * Момент создания форка.
	 */
	@Column(name = "forked_at")
	private Instant forkedAt;
}
