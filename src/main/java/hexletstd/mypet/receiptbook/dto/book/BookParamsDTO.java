package hexletstd.mypet.receiptbook.dto.book;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BookParamsDTO {
	private int page = 1;
	private int size = 10;
	private String sort = "createdAt,desc";
	private String q;
	private Long authorId;
	private Long tagId;
	private boolean favorite;
	private boolean collaborator;
}
