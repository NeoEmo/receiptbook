package hexletstd.mypet.receiptbook.dto.export;

import lombok.Getter;
import lombok.Setter;

/**
 * Избранный объект в личном экспорте.
 */
@Getter
@Setter
public class ExportFavoriteDTO {
	private String type;
	private String title;
	private String bookTitle;
	private String authorEmail;
}
