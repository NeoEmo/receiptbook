package hexletstd.mypet.receiptbook.dto.proposal;

import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProposalCommentDTO {
	private Long id;
	private Long proposalId;
	private Long authorId;
	private String authorName;
	private String text;
	private Long replyToCommentId;
	private String replyToAuthorName;
	private String replyToTextPreview;
	private Instant createdAt;
}
