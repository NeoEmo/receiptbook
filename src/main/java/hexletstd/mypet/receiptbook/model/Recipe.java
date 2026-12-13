package hexletstd.mypet.receiptbook.model;

import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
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
 * Сущность рецепта.
 * <p>
 * Рецепт входит в книгу, имеет автора, категорию, теги, шаги и ингредиенты.
 * Для обмена данными используются DTO:
 * <ul>
 *   <li>{@code RecipeDTO} — полное представление рецепта в ответах;</li>
 *   <li>{@code RecipeCreateDTO} — создание рецепта;</li>
 *   <li>{@code RecipePatchDTO} — частичное обновление; переданные коллекции шагов и ингредиентов
 *       заменяются целиком;</li>
 *   <li>{@code RecipeParamsDTO} — параметры фильтрации и сортировки списка;</li>
 *   <li>{@code StepDTO} и {@code StepCreateDTO} — шаги рецепта;</li>
 *   <li>{@code RecipeIngredientDTO} и {@code RecipeIngredientCreateDTO} — ингредиенты рецепта.</li>
 * </ul>
 * Списки рецептов возвращаются в {@code PageDTO<RecipeDTO>}.
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "recipes")
public class Recipe extends SuperObject {
	/**
	 * Название рецепта.
	 */
	@Column(nullable = false)
	private String title;
	/**
	 * Описание рецепта.
	 */
	private String description;
	/**
	 * Категория блюда.
	 */
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "category_id")
	private Category category;
	/**
	 * Сложность приготовления.
	 */
	@Enumerated(EnumType.STRING)
	private Difficulty difficulty = Difficulty.UNKNOWN;
	/**
	 * Количество порций.
	 */
	private Integer portions;
	/**
	 * Калорийность рецепта.
	 */
	private Integer calories;
	/**
	 * Время приготовления.
	 */
	private int time;
	/**
	 * Автор рецепта.
	 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id", nullable = false)
	private User author;
	/**
	 * URL иконки рецепта. Зарезервировано для будущей функциональности и пока не используется в DTO.
	 */
	@Column(name = "icon_url")
	private String iconUrl;
	/**
	 * Дата и время создания рецепта.
	 */
	@CreatedDate
	private LocalDateTime createdAt;
	/**
	 * Дата и время последнего обновления рецепта.
	 */
	@LastModifiedDate
	private LocalDateTime updatedAt;
	/**
	 * Кто создал рецепт.
	 */
	@CreatedBy
	@Column(name = "created_by_id")
	private Long createdById;
	/**
	 * Кто последним обновил рецепт.
	 */
	@LastModifiedBy
	@Column(name = "updated_by_id")
	private Long updatedById;
	/**
	 * Количество отзывов рецепта.
	 */
	private int reviewCount;
	/**
	 * Рейтинг рецепта. Зарезервировано для будущей функциональности отзывов;
	 * в DTO прототипа не выводится.
	 */
	private double rating;
	/**
	 * Теги рецепта; связь многие-ко-многим через таблицу {@code recipe_tags}.
	 */
	@BatchSize(size = 50)
	@ManyToMany
	@JoinTable(
			name = "recipe_tags",
			joinColumns = @JoinColumn(name = "recipe_id"),
			inverseJoinColumns = @JoinColumn(name = "tag_id")
	)
	private List<Tag> tags = new ArrayList<>();
	/**
	 * Источники, откуда взят рецепт.
	 */
	private String sources;
	/**
	 * Книга, к которой относится рецепт.
	 */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "book_id", nullable = false)
	private Book book;
	/**
	 * Шаги приготовления; удаляются вместе с рецептом.
	 */
	@BatchSize(size = 50)
	@OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<Step> steps = new ArrayList<>();
	/**
	 * Ингредиенты рецепта с количеством и единицами измерения; удаляются вместе с рецептом.
	 */
	@BatchSize(size = 50)
	@OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<RecipeIngredient> recipeIngredients = new ArrayList<>();
	/**
	 * Кухня.
	 */
	@Enumerated(EnumType.STRING)
	private Cuisine cuisine = Cuisine.UNKNOWN;
	/**
	 * Шрифт оформления рецепта.
	 */
	@Enumerated(EnumType.STRING)
	@Column(name = "font_family", nullable = false, length = 16)
	private FontFamily fontFamily = FontFamily.DEFAULT;
	/**
	 * Версия сущности для оптимистичной блокировки.
	 */
	@Version
	private Long version;
}
