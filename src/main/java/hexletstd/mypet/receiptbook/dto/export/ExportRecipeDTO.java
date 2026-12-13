package hexletstd.mypet.receiptbook.dto.export;

import com.fasterxml.jackson.annotation.JsonFormat;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Рецепт в личном экспорте.
 */
@Getter
@Setter
public class ExportRecipeDTO {
	private String title;
	private String description;
	private String category;
	private Difficulty difficulty;
	private Cuisine cuisine;
	private FontFamily fontFamily;
	private Integer portions;
	private Integer calories;
	private int time;
	private String sources;
	private List<String> tags = new ArrayList<>();
	private List<ExportStepDTO> steps = new ArrayList<>();
	private List<ExportIngredientDTO> ingredients = new ArrayList<>();
	private boolean favorite;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime createdAt;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime updatedAt;
}
