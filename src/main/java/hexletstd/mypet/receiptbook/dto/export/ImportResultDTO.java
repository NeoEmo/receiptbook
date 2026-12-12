package hexletstd.mypet.receiptbook.dto.export;

import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Результат импорта личных данных.
 */
@Getter
@Setter
public class ImportResultDTO {
	private int booksCreated;
	private int recipesCreated;
	private int favoritesAdded;
	private int skipped;
	private List<String> warnings = new ArrayList<>();
}
