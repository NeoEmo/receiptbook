package hexletstd.mypet.receiptbook.dto.recipe;

import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RecipeParamsDTO {
	private int page = 1;
	private int size = 10;
	private String sort = "createdAt,desc";
	private String q;
	private Long bookId;
	private Long categoryId;
	private Long tagId;
	private Difficulty difficulty;
	private Cuisine cuisine;
	private Long authorId;
	private boolean favorite;
}
