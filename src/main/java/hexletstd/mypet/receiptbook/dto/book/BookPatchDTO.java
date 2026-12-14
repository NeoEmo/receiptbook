package hexletstd.mypet.receiptbook.dto.book;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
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
	private JsonNullable<String> fontFamily;
	private JsonNullable<Set<Long>> tagIds;
}
