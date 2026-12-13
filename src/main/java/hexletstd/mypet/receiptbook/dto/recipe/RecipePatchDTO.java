package hexletstd.mypet.receiptbook.dto.recipe;

import com.fasterxml.jackson.annotation.JsonInclude;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.util.List;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;
import org.openapitools.jackson.nullable.JsonNullable;

@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_ABSENT)
public class RecipePatchDTO {
	private JsonNullable<String> title;
	private JsonNullable<String> description;
	private JsonNullable<Long> categoryId;
	private JsonNullable<Difficulty> difficulty;
	private JsonNullable<Cuisine> cuisine;
	private JsonNullable<FontFamily> fontFamily;
	private JsonNullable<Integer> portions;
	private JsonNullable<Integer> calories;
	private JsonNullable<Integer> time;
	private JsonNullable<String> sources;
	private JsonNullable<Set<Long>> tagIds;
	private JsonNullable<List<StepCreateDTO>> steps;
	private JsonNullable<List<RecipeIngredientCreateDTO>> ingredients;
}
