package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.export.ExportDTO;
import hexletstd.mypet.receiptbook.dto.export.ImportResultDTO;
import hexletstd.mypet.receiptbook.dto.user.UserCreateDTO;
import hexletstd.mypet.receiptbook.dto.user.UserDTO;
import hexletstd.mypet.receiptbook.dto.user.UserPatchDTO;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.security.ClientIpResolver;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.ExportImportService;
import hexletstd.mypet.receiptbook.service.RateLimitService;
import hexletstd.mypet.receiptbook.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/users")
public class UserController {
	private static final DateTimeFormatter EXPORT_TIMESTAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
	private final UserService userService;
	private final CurrentUser currentUser;
	private final RateLimitService rateLimitService;
	private final ClientIpResolver clientIpResolver;
	private final ExportImportService exportImportService;

	public UserController(
			UserService userService,
			CurrentUser currentUser,
			RateLimitService rateLimitService,
			ClientIpResolver clientIpResolver,
			ExportImportService exportImportService
	) {
		this.userService = userService;
		this.currentUser = currentUser;
		this.rateLimitService = rateLimitService;
		this.clientIpResolver = clientIpResolver;
		this.exportImportService = exportImportService;
	}

	@PostMapping
	public ResponseEntity<UserDTO> register(
			@Valid @RequestBody UserCreateDTO dto,
			HttpServletRequest request
	) {
		rateLimitService.checkRegisterIp(clientIpResolver.resolve(request));
		UserDTO created = userService.register(dto);
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}

	@GetMapping("/me")
	public ResponseEntity<UserDTO> me() {
		return ResponseEntity.ok(userService.getProfile(currentUser.require()));
	}

	@PatchMapping("/me")
	public ResponseEntity<UserDTO> updateMe(@Valid @RequestBody UserPatchDTO dto) {
		User user = currentUser.require();
		return ResponseEntity.ok(userService.update(user.getId(), dto, user));
	}

	@GetMapping("/me/export")
	public ResponseEntity<ExportDTO> export(
			@RequestParam(defaultValue = "false") boolean includeFavorites,
			@RequestParam(defaultValue = "true") boolean anonymize
	) {
		User user = currentUser.require();
		String filename = "receiptbook-export-" + EXPORT_TIMESTAMP.format(LocalDateTime.now()) + ".json";
		return ResponseEntity
			.ok()
		 .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
		 .body(exportImportService.export(user, includeFavorites, anonymize));
	}

	@PostMapping("/me/import")
	public ResponseEntity<ImportResultDTO> importData(@RequestBody ExportDTO dto) {
		return ResponseEntity.ok(exportImportService.importData(dto, currentUser.require()));
	}
}
