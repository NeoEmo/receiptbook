package hexletstd.mypet.receiptbook.dto.export;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;
import lombok.Setter;

/**
 * Избранный объект в личном экспорте.
 */
@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ExportFavoriteDTO {
	private String type;
	private String title;
	private String bookTitle;
	private String authorEmail;
}
