package hexletstd.mypet.receiptbook.dto.book;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;
import org.openapitools.jackson.nullable.JsonNullable;

@Getter
@Setter
public class BookPatchDTO {
	private JsonNullable<String> title;
	private JsonNullable<String> description;
	private JsonNullable<BookVisibility> visibility;
	private JsonNullable<FontFamily> fontFamily;
	private JsonNullable<Set<Long>> tagIds;
}
