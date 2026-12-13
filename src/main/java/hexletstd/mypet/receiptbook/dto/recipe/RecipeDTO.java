package hexletstd.mypet.receiptbook.dto.recipe;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import hexletstd.mypet.receiptbook.dto.category.CategoryDTO;
import hexletstd.mypet.receiptbook.dto.tag.TagDTO;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class RecipeDTO {
	private Long id;
	private String title;
	private String description;
	private CategoryDTO category;
	private Difficulty difficulty;
	private Cuisine cuisine;
	private Integer portions;
	private Integer calories;
	private int time;
	private String sources;
	private Long bookId;
	private String bookTitle;
	private Long authorId;
	private String authorName;
	private List<TagDTO> tags;
	private List<StepDTO> steps;
	private List<RecipeIngredientDTO> ingredients;
	private String iconUrl;
	private FontFamily fontFamily;
	private boolean canEdit;
	private boolean canDelete;
	private Long createdById;
	private String createdByName;
	private Long updatedById;
	private String updatedByName;
	private double rating;
	private int reviewCount;
	private boolean favorite;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime createdAt;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime updatedAt;
	private Long version;
}
