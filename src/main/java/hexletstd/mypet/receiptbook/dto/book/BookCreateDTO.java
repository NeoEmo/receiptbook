package hexletstd.mypet.receiptbook.dto.book;

import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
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
	private String fontFamily;
	private Set<Long> tagIds;
}
