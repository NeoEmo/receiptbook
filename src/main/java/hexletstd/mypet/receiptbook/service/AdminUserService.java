package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.user.RoleUpdateDTO;
import hexletstd.mypet.receiptbook.dto.user.TemporaryPasswordDTO;
import hexletstd.mypet.receiptbook.dto.user.UserBlockDTO;
import hexletstd.mypet.receiptbook.dto.user.UserDTO;
import hexletstd.mypet.receiptbook.dto.user.UserParamsDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.UserMapper;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.specification.UserSpecification;
import hexletstd.mypet.receiptbook.util.PageableUtils;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Админское управление пользователями.
 */
@Service
@Transactional(readOnly = true)
public class AdminUserService {
	private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("email", "fullName", "createdAt", "role");
	private static final char[] PASSWORD_CHARS =
			"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789".toCharArray();
	private static final SecureRandom RANDOM = new SecureRandom();
	private final UserRepository userRepository;
	private final UserMapper userMapper;
	private final UserSpecification userSpecification;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;

	public AdminUserService(
			UserRepository userRepository,
			UserMapper userMapper,
			UserSpecification userSpecification,
			PasswordEncoder passwordEncoder,
			RefreshTokenService refreshTokenService
	) {
		this.userRepository = userRepository;
		this.userMapper = userMapper;
		this.userSpecification = userSpecification;
		this.passwordEncoder = passwordEncoder;
		this.refreshTokenService = refreshTokenService;
	}

	public PageDTO<UserDTO> findAll(UserParamsDTO params) {
		Pageable pageable = PageableUtils.create(
				params.getPage(),
				params.getSize(),
				params.getSort(),
				ALLOWED_SORT_FIELDS,
				"createdAt",
				Sort.Direction.DESC
		);
		Page<User> page = userRepository.findAll(userSpecification.build(params), pageable);
		return PageDTO.of(
				page.getContent().stream().map(userMapper::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				page.getTotalElements()
		);
	}

	@Transactional
	public UserDTO updateRole(Long id, RoleUpdateDTO dto, User admin) {
		User user = findEntity(id);
		if (user.getId().equals(admin.getId()) && dto.getRole() != Role.ADMIN) {
			throw new BadRequestException("Administrator cannot remove own admin role");
		}
		if (user.getRole() == Role.ADMIN
				&& dto.getRole() != Role.ADMIN
				&& userRepository.countByRoleAndBlockedAtIsNull(Role.ADMIN) <= 1) {
			throw new BadRequestException("Cannot remove the last administrator");
		}
		user.setRole(dto.getRole());
		refreshTokenService.revokeAllForUser(user);
		return userMapper.toDTO(user);
	}

	@Transactional
	public UserDTO block(Long id, UserBlockDTO dto, User admin) {
		User user = findEntity(id);
		if (user.getId().equals(admin.getId())) {
			throw new BadRequestException("Administrator cannot block self");
		}
		if (user.getRole() == Role.ADMIN && userRepository.countByRoleAndBlockedAtIsNull(Role.ADMIN) <= 1) {
			throw new BadRequestException("Cannot block the last administrator");
		}
		if (dto.getUntil() != null && !dto.getUntil().isAfter(Instant.now())) {
			throw new BadRequestException("Block expiration must be in the future");
		}
		user.setBlockedAt(Instant.now());
		user.setBlockedUntil(dto.getUntil());
		user.setBlockReason(dto.getReason().trim());
		user.setBlockedById(admin.getId());
		refreshTokenService.revokeAllForUser(user);
		return userMapper.toDTO(user);
	}

	@Transactional
	public UserDTO unblock(Long id) {
		User user = findEntity(id);
		user.setBlockedAt(null);
		user.setBlockedUntil(null);
		user.setBlockReason(null);
		user.setBlockedById(null);
		return userMapper.toDTO(user);
	}

	@Transactional
	public TemporaryPasswordDTO resetPassword(Long id) {
		User user = findEntity(id);
		String password = generatePassword();
		user.setPasswordDigest(passwordEncoder.encode(password));
		refreshTokenService.revokeAllForUser(user);
		return new TemporaryPasswordDTO(password);
	}

	private User findEntity(Long id) {
		return userRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("User with id " + id + " not found"));
	}

	private String generatePassword() {
		StringBuilder password = new StringBuilder(16);
		for (int i = 0; i < 16; i++) {
			password.append(PASSWORD_CHARS[RANDOM.nextInt(PASSWORD_CHARS.length)]);
		}
		return password.toString();
	}
}
