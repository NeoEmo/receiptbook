package hexletstd.mypet.receiptbook.dto.recipe;

import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.List;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RecipeCreateDTO {
	@NotBlank private String title;
	private String description;
	private Long categoryId;
	private Difficulty difficulty;
	private Cuisine cuisine;
	private FontFamily fontFamily;
	@Min(1) private Integer portions;
	@PositiveOrZero private Integer calories;
	@NotNull @Min(1) private Integer time;
	private String sources;
	@NotNull private Long bookId;
	private Set<Long> tagIds;
	@Valid private List<StepCreateDTO> steps;
	@Valid private List<RecipeIngredientCreateDTO> ingredients;
}
