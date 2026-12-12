package hexletstd.mypet.receiptbook.mapper;

import hexletstd.mypet.receiptbook.dto.user.UserCreateDTO;
import hexletstd.mypet.receiptbook.dto.user.UserDTO;
import hexletstd.mypet.receiptbook.dto.user.UserPatchDTO;
import hexletstd.mypet.receiptbook.model.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.ReportingPolicy;

@Mapper(
		uses = {JsonNullableMapper.class},
		componentModel = MappingConstants.ComponentModel.SPRING,
		unmappedTargetPolicy = ReportingPolicy.IGNORE,
		nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public interface UserMapper {
	@Mapping(target = "hasPassword", expression = "java(user.getPasswordDigest() != null)")
	@Mapping(target = "enabled", expression = "java(!user.isBlocked())")
	UserDTO toDTO(User user);

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "passwordDigest", ignore = true)
	@Mapping(target = "role", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	User toEntity(UserCreateDTO dto);

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "passwordDigest", ignore = true)
	@Mapping(target = "role", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	void update(UserPatchDTO dto, @MappingTarget User user);
}
