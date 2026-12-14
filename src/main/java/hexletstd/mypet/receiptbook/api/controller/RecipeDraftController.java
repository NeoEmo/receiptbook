package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.draft.RecipeDraftDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.RecipeDraftService;
import java.net.URI;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Временные рецепты (черновики) со скриншотами.
 * <p>
 * Черновик не сохраняет рецепт: он только собирает скриншоты, которые пользователь
 * позже разберёт и перенесёт в обычный рецепт.
 */
@RestController
@RequestMapping("/api/recipe-drafts")
public class RecipeDraftController {
	private final RecipeDraftService recipeDraftService;
	private final CurrentUser currentUser;

	public RecipeDraftController(RecipeDraftService recipeDraftService, CurrentUser currentUser) {
		this.recipeDraftService = recipeDraftService;
		this.currentUser = currentUser;
	}

	@PostMapping
	public ResponseEntity<RecipeDraftDTO> create() {
		RecipeDraftDTO created = recipeDraftService.create(currentUser.require());
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}

	@GetMapping
	public ResponseEntity<PageDTO<RecipeDraftDTO>> findAll(
			@RequestParam(name = "page", defaultValue = "1") int page,
			@RequestParam(name = "size", defaultValue = "20") int size
	) {
		return ResponseEntity.ok(recipeDraftService.findAll(currentUser.require(), page, size));
	}

	@GetMapping("/{id}")
	public ResponseEntity<RecipeDraftDTO> findById(@PathVariable Long id) {
		return ResponseEntity.ok(recipeDraftService.findById(id, currentUser.require()));
	}

	@PostMapping(value = "/{id}/screenshots", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<RecipeDraftDTO> addScreenshot(
			@PathVariable Long id,
			@RequestParam("file") MultipartFile file
	) {
		return ResponseEntity.ok(recipeDraftService.addScreenshot(id, file, currentUser.require()));
	}

	@DeleteMapping("/{id}/screenshots/{screenshotId}")
	public ResponseEntity<RecipeDraftDTO> removeScreenshot(
			@PathVariable Long id,
			@PathVariable Long screenshotId
	) {
		return ResponseEntity.ok(recipeDraftService.removeScreenshot(id, screenshotId, currentUser.require()));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		recipeDraftService.delete(id, currentUser.require());
		return ResponseEntity.noContent().build();
	}
}
