package hexletstd.mypet.receiptbook.dto.user;

import com.fasterxml.jackson.annotation.JsonFormat;
import hexletstd.mypet.receiptbook.model.enums.Role;
import java.time.Instant;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserDTO {
	private Long id;
	private String fullName;
	private String email;
	private Role role;
	private boolean hasPassword;
	private boolean emailVerified;
	private boolean enabled;
	private Instant blockedAt;
	private Instant blockedUntil;
	private String blockReason;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime createdAt;
	@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
	private LocalDateTime updatedAt;
}
