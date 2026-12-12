package hexletstd.mypet.receiptbook.dto.proposal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProposalCommentCreateDTO {
	@NotBlank @Size(max = 2000) private String text;
	private Long replyToCommentId;
}
