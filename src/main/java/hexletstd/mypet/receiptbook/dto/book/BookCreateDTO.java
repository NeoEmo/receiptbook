package hexletstd.mypet.receiptbook.dto.book;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import jakarta.validation.constraints.NotBlank;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BookCreateDTO {
	@NotBlank private String title;
	private String description;
	private BookVisibility visibility;
	private FontFamily fontFamily;
	private Set<Long> tagIds;
}
