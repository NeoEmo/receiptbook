package hexletstd.mypet.receiptbook.dto.user;

import hexletstd.mypet.receiptbook.model.enums.Role;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RoleUpdateDTO {
	@NotNull private Role role;
}
