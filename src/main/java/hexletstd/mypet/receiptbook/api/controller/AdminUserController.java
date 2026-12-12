package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.user.RoleUpdateDTO;
import hexletstd.mypet.receiptbook.dto.user.TemporaryPasswordDTO;
import hexletstd.mypet.receiptbook.dto.user.UserBlockDTO;
import hexletstd.mypet.receiptbook.dto.user.UserDTO;
import hexletstd.mypet.receiptbook.dto.user.UserParamsDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.AdminUserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
	private final AdminUserService adminUserService;
	private final CurrentUser currentUser;

	public AdminUserController(AdminUserService adminUserService, CurrentUser currentUser) {
		this.adminUserService = adminUserService;
		this.currentUser = currentUser;
	}

	@GetMapping
	public ResponseEntity<PageDTO<UserDTO>> findAll(@ModelAttribute UserParamsDTO params) {
		currentUser.requireAdmin();
		return ResponseEntity.ok(adminUserService.findAll(params));
	}

	@PatchMapping("/{id}/role")
	public ResponseEntity<UserDTO> updateRole(@PathVariable Long id, @Valid @RequestBody RoleUpdateDTO dto) {
		return ResponseEntity.ok(adminUserService.updateRole(id, dto, currentUser.requireAdmin()));
	}

	@PostMapping("/{id}/block")
	public ResponseEntity<UserDTO> block(@PathVariable Long id, @Valid @RequestBody UserBlockDTO dto) {
		return ResponseEntity.ok(adminUserService.block(id, dto, currentUser.requireAdmin()));
	}

	@PostMapping("/{id}/unblock")
	public ResponseEntity<UserDTO> unblock(@PathVariable Long id) {
		currentUser.requireAdmin();
		return ResponseEntity.ok(adminUserService.unblock(id));
	}

	@PostMapping("/{id}/reset-password")
	public ResponseEntity<TemporaryPasswordDTO> resetPassword(@PathVariable Long id) {
		currentUser.requireAdmin();
		return ResponseEntity.ok(adminUserService.resetPassword(id));
	}
}
