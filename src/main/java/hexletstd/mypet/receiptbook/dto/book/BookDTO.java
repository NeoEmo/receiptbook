package hexletstd.mypet.receiptbook.dto.book;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import hexletstd.mypet.receiptbook.dto.tag.TagDTO;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class BookDTO {
	private Long id;
	private String title;
	private String description;
	private BookVisibility visibility;
	private Long authorId;
	private String authorName;
	private List<TagDTO> tags;
	private long recipeCount;
	private String iconUrl;
	private FontFamily fontFamily;
	private boolean canEdit;
	private boolean canDelete;
	private boolean canManageCollaborators;
	private Long forkedFromId;
	private String forkedFromTitle;
	private Long createdById;
	private String createdByName;
	private Long updatedById;
	private String updatedByName;
	private double rating;
	private int reviewCount;
	private boolean favorite;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime createdAt;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime updatedAt;
	private Long version;
}
