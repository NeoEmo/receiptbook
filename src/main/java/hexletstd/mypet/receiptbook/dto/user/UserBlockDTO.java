package hexletstd.mypet.receiptbook.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserBlockDTO {
	@NotBlank @Size(max = 500) private String reason;
	private Instant until;
}
