package hexletstd.mypet.receiptbook.dto.export;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Книга в личном экспорте.
 */
@Getter
@Setter
public class ExportBookDTO {
	private String title;
	private String description;
	private BookVisibility visibility;
	private List<String> tags = new ArrayList<>();
	private boolean favorite;
	private List<ExportRecipeDTO> recipes = new ArrayList<>();
}
