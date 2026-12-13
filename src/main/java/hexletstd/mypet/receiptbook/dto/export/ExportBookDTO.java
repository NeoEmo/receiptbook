package hexletstd.mypet.receiptbook.dto.export;

import com.fasterxml.jackson.annotation.JsonFormat;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.time.LocalDateTime;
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
	private FontFamily fontFamily;
	private List<String> tags = new ArrayList<>();
	private boolean favorite;
	private List<ExportRecipeDTO> recipes = new ArrayList<>();
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime createdAt;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime updatedAt;
}
