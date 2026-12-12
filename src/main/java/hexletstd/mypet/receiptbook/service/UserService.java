package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.dto.user.UserCreateDTO;
import hexletstd.mypet.receiptbook.dto.user.UserDTO;
import hexletstd.mypet.receiptbook.dto.user.UserPatchDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.exceptions.UnauthorizedException;
import hexletstd.mypet.receiptbook.mapper.UserMapper;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.validation.PasswordPolicy;
import java.util.Locale;
import org.openapitools.jackson.nullable.JsonNullable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {
	private final UserRepository userRepository;
	private final UserMapper userMapper;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;
	private final AuthProperties authProperties;
	private final EmailVerificationService emailVerificationService;

	public UserService(
			UserRepository userRepository,
			UserMapper userMapper,
			PasswordEncoder passwordEncoder,
			RefreshTokenService refreshTokenService,
			AuthProperties authProperties,
			EmailVerificationService emailVerificationService
	) {
		this.userRepository = userRepository;
		this.userMapper = userMapper;
		this.passwordEncoder = passwordEncoder;
		this.refreshTokenService = refreshTokenService;
		this.authProperties = authProperties;
		this.emailVerificationService = emailVerificationService;
	}

	@Transactional
	public UserDTO register(UserCreateDTO dto) {
		if (dto.getFullName() == null || dto.getFullName().isBlank()) {
			throw new BadRequestException("Full name must not be blank");
		}
		if (dto.getEmail() == null || dto.getEmail().isBlank()) {
			throw new BadRequestException("Email must not be blank");
		}
		PasswordPolicy.validate(dto.getPassword());

		String email = normalizeEmail(dto.getEmail());
		if (userRepository.existsByEmailIgnoreCase(email)) {
			throw new ResourceAlreadyExistsException("User with email \"" + email + "\" already exists");
		}

		User user = userMapper.toEntity(dto);
		user.setEmail(email);
		user.setPasswordDigest(passwordEncoder.encode(dto.getPassword()));
		user.setRole(resolveRegistrationRole());
		user.setEmailVerified(!authProperties.isEmailVerificationEnabled());

		User saved = userRepository.save(user);
		emailVerificationService.sendVerification(saved);
		return userMapper.toDTO(saved);
	}

	public UserDTO getProfile(User currentUser) {
		return userMapper.toDTO(requireUser(currentUser));
	}

	public UserDTO findById(Long id, User currentUser) {
		User user = findEntity(id);
		checkSelfOrAdmin(user, currentUser);
		return userMapper.toDTO(user);
	}

	@Transactional
	public UserDTO update(Long id, UserPatchDTO dto, User currentUser) {
		User user = findEntity(id);
		checkSelfOrAdmin(user, currentUser);
		validateCurrentPassword(dto, user);
		validatePatch(dto, user);

		userMapper.update(dto, user);

		boolean credentialsChanged = false;
		boolean emailChanged = false;
		if (dto.getEmail() != null && dto.getEmail().isPresent() && dto.getEmail().get() != null) {
			user.setEmail(normalizeEmail(dto.getEmail().get()));
			user.setEmailVerified(!authProperties.isEmailVerificationEnabled());
			credentialsChanged = true;
			emailChanged = true;
		}
		if (dto.getPassword() != null && dto.getPassword().isPresent() && dto.getPassword().get() != null) {
			user.setPasswordDigest(passwordEncoder.encode(dto.getPassword().get()));
			credentialsChanged = true;
		}
		if (credentialsChanged) {
			refreshTokenService.revokeAllForUser(user);
		}
		if (emailChanged && authProperties.isEmailVerificationEnabled()) {
			emailVerificationService.sendVerification(user);
		}

		return userMapper.toDTO(user);
	}

	public User requireUser(User currentUser) {
		if (currentUser == null) {
			throw new UnauthorizedException("Authentication required");
		}
		return currentUser;
	}

	private void validateCurrentPassword(UserPatchDTO dto, User user) {
		boolean changesCredentials = isPresent(dto.getEmail()) || isPresent(dto.getPassword());
		if (!changesCredentials) {
			return;
		}
		if (user.getPasswordDigest() == null) {
			return;
		}

		String currentPassword = isPresent(dto.getCurrentPassword()) ? dto.getCurrentPassword().get() : null;
		if (currentPassword == null || currentPassword.isBlank()) {
			throw new BadRequestException("Current password is required to change email or password");
		}
		if (!passwordEncoder.matches(currentPassword, user.getPasswordDigest())) {
			throw new ForbiddenException("Current password is incorrect");
		}
	}

	private boolean isPresent(JsonNullable<?> value) {
		return value != null && value.isPresent();
	}

	private void validatePatch(UserPatchDTO dto, User user) {
		if (dto.getFullName() != null && dto.getFullName().isPresent()) {
			String fullName = dto.getFullName().get();
			if (fullName == null || fullName.isBlank()) {
				throw new BadRequestException("Full name must not be blank");
			}
		}
		if (dto.getEmail() != null && dto.getEmail().isPresent()) {
			String email = dto.getEmail().get();
			if (email == null || email.isBlank()) {
				throw new BadRequestException("Email must not be blank");
			}

			String normalized = normalizeEmail(email);
			if (!normalized.equalsIgnoreCase(user.getEmail())
					&& userRepository.existsByEmailIgnoreCase(normalized)) {
				throw new ResourceAlreadyExistsException("User with email \"" + normalized + "\" already exists");
			}
		}
		if (dto.getPassword() != null && dto.getPassword().isPresent()) {
			String password = dto.getPassword().get();
			PasswordPolicy.validate(password);
		}
	}

	private User findEntity(Long id) {
		return userRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("User with id " + id + " not found"));
	}

	private void checkSelfOrAdmin(User target, User currentUser) {
		User user = requireUser(currentUser);
		if (!user.getId().equals(target.getId()) && user.getRole() != Role.ADMIN) {
			throw new ForbiddenException("You don't have permission to access this user");
		}
	}

	private Role resolveRegistrationRole() {
		if (authProperties.isFirstUserAdmin() && userRepository.count() <= 1) {
			return Role.ADMIN;
		}
		return Role.USER;
	}

	private String normalizeEmail(String email) {
		return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
	}
}
