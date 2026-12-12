package hexletstd.mypet.receiptbook.dto.user;

import hexletstd.mypet.receiptbook.model.enums.Role;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserParamsDTO {
	private int page = 1;
	private int size = 20;
	private String sort = "createdAt,desc";
	private String q;
	private Role role;
}
