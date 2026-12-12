package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.config.RefreshCookie;
import hexletstd.mypet.receiptbook.dto.auth.AuthProvidersDTO;
import hexletstd.mypet.receiptbook.dto.auth.EmailVerificationDTO;
import hexletstd.mypet.receiptbook.dto.auth.GoogleAuthDTO;
import hexletstd.mypet.receiptbook.dto.auth.ResendVerificationDTO;
import hexletstd.mypet.receiptbook.dto.auth.TokenDTO;
import hexletstd.mypet.receiptbook.dto.user.UserAuthDTO;
import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.exceptions.UnauthorizedException;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.security.ClientIpResolver;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.security.JWTUtils;
import hexletstd.mypet.receiptbook.service.EmailVerificationService;
import hexletstd.mypet.receiptbook.service.GoogleAuthService;
import hexletstd.mypet.receiptbook.service.RateLimitService;
import hexletstd.mypet.receiptbook.service.RefreshTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Locale;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
	private final AuthenticationManager authenticationManager;
	private final UserRepository userRepository;
	private final JWTUtils jwtUtils;
	private final RefreshTokenService refreshTokenService;
	private final RefreshCookie refreshCookie;
	private final GoogleAuthService googleAuthService;
	private final AuthProperties authProperties;
	private final CurrentUser currentUser;
	private final EmailVerificationService emailVerificationService;
	private final RateLimitService rateLimitService;
	private final ClientIpResolver clientIpResolver;

	public AuthController(
			AuthenticationManager authenticationManager,
			UserRepository userRepository,
			JWTUtils jwtUtils,
			RefreshTokenService refreshTokenService,
			RefreshCookie refreshCookie,
			GoogleAuthService googleAuthService,
			AuthProperties authProperties,
			CurrentUser currentUser,
			EmailVerificationService emailVerificationService,
			RateLimitService rateLimitService,
			ClientIpResolver clientIpResolver
	) {
		this.authenticationManager = authenticationManager;
		this.userRepository = userRepository;
		this.jwtUtils = jwtUtils;
		this.refreshTokenService = refreshTokenService;
		this.refreshCookie = refreshCookie;
		this.googleAuthService = googleAuthService;
		this.authProperties = authProperties;
		this.currentUser = currentUser;
		this.emailVerificationService = emailVerificationService;
		this.rateLimitService = rateLimitService;
		this.clientIpResolver = clientIpResolver;
	}

	@GetMapping("/providers")
	public ResponseEntity<AuthProvidersDTO> providers() {
		AuthProvidersDTO providers = new AuthProvidersDTO();
		String clientId = authProperties.getGoogle().getClientId();
		if (clientId != null && !clientId.isBlank()) {
			AuthProvidersDTO.GoogleProviderDTO google = new AuthProvidersDTO.GoogleProviderDTO();
			google.setClientId(clientId);
			providers.setGoogle(google);
		}
		return ResponseEntity.ok(providers);
	}

	@PostMapping("/google")
	public ResponseEntity<TokenDTO> google(@Valid @RequestBody GoogleAuthDTO dto) {
		return sessionResponse(googleAuthService.authenticate(dto.getIdToken()));
	}

	@PostMapping("/login")
	public ResponseEntity<TokenDTO> login(@Valid @RequestBody UserAuthDTO dto, HttpServletRequest request) {
		String ip = clientIpResolver.resolve(request);
		String email = normalizeEmail(dto.getEmail());
		rateLimitService.checkLoginIp(ip);
		rateLimitService.assertLoginEmailAllowed(email);
		try {
			authenticationManager.authenticate(
					new UsernamePasswordAuthenticationToken(dto.getEmail(), dto.getPassword())
			);
		} catch (AuthenticationException e) {
			rateLimitService.recordLoginFailure(email);
			throw e;
		}
		rateLimitService.clearLoginFailures(email);

		User user = userRepository
			.findByEmailIgnoreCase(dto.getEmail())
		 .orElseThrow(() -> new ResourceNotFoundException(
				 "User with email \"" + dto.getEmail() + "\" not found"
		 ));
		if (authProperties.isEmailVerificationEnabled() && !user.isEmailVerified()) {
			throw new ForbiddenException("Email is not verified");
		}
		return sessionResponse(user);
	}

	@PostMapping("/verify-email")
	public ResponseEntity<Void> verifyEmail(@Valid @RequestBody EmailVerificationDTO dto) {
		emailVerificationService.verify(dto.getToken());
		return ResponseEntity.ok().build();
	}

	@PostMapping("/resend-verification")
	public ResponseEntity<Void> resendVerification(
			@Valid @RequestBody ResendVerificationDTO dto,
			HttpServletRequest request
	) {
		rateLimitService.checkResendIp(clientIpResolver.resolve(request));
		rateLimitService.checkResendEmail(dto.getEmail());
		emailVerificationService.resend(dto.getEmail());
		return ResponseEntity.accepted().build();
	}

	@PostMapping("/refresh")
	public ResponseEntity<TokenDTO> refresh(
			@CookieValue(name = RefreshCookie.NAME, required = false) String refreshToken
	) {
		if (refreshToken == null || refreshToken.isBlank()) {
			throw new UnauthorizedException("Refresh token is required");
		}
		RefreshTokenService.RefreshResult result = refreshTokenService.refresh(refreshToken);
		return ResponseEntity
			.ok()
		 .header(HttpHeaders.SET_COOKIE, refreshCookie.create(result.refreshToken()).toString())
		 .body(result.token());
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(
			@CookieValue(name = RefreshCookie.NAME, required = false) String refreshToken
	) {
		refreshTokenService.revoke(refreshToken);
		return ResponseEntity
			.noContent()
		 .header(HttpHeaders.SET_COOKIE, refreshCookie.clear().toString())
		 .build();
	}

	@PostMapping("/logout-all")
	public ResponseEntity<Void> logoutAll() {
		refreshTokenService.revokeAllForUser(currentUser.require());
		return ResponseEntity
			.noContent()
		 .header(HttpHeaders.SET_COOKIE, refreshCookie.clear().toString())
		 .build();
	}

	private ResponseEntity<TokenDTO> sessionResponse(User user) {
		String refreshToken = refreshTokenService.create(user);
		return ResponseEntity
			.ok()
		 .header(HttpHeaders.SET_COOKIE, refreshCookie.create(refreshToken).toString())
		 .body(jwtUtils.generateToken(user));
	}

	private String normalizeEmail(String email) {
		return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
	}
}
