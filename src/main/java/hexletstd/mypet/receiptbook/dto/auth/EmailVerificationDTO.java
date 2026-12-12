package hexletstd.mypet.receiptbook.dto.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EmailVerificationDTO {
	@NotBlank private String token;
}
