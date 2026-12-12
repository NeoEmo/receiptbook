package hexletstd.mypet.receiptbook.dto.review;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewDTO {
	private Long id;
	private Long authorId;
	private String authorName;
	private Double rating;
	private String text;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}
