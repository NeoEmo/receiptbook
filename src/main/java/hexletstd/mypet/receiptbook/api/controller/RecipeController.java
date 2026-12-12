package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeParamsDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipePatchDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.RecipeService;
import hexletstd.mypet.receiptbook.service.StoredFile;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
	private final RecipeService recipeService;
	private final CurrentUser currentUser;

	public RecipeController(RecipeService recipeService, CurrentUser currentUser) {
		this.recipeService = recipeService;
		this.currentUser = currentUser;
	}

	@GetMapping
	public ResponseEntity<PageDTO<RecipeDTO>> findAll(@ModelAttribute RecipeParamsDTO params) {
		return ResponseEntity.ok(recipeService.findAll(params, currentUser.getOrNull()));
	}

	@GetMapping("/{id}")
	public ResponseEntity<RecipeDTO> findById(@PathVariable Long id) {
		return ResponseEntity.ok(recipeService.findById(id, currentUser.getOrNull()));
	}

	@PostMapping
	public ResponseEntity<RecipeDTO> create(@Valid @RequestBody RecipeCreateDTO dto) {
		RecipeDTO created = recipeService.create(dto, currentUser.require());
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}

	@PatchMapping("/{id}")
	public ResponseEntity<RecipeDTO> update(@PathVariable Long id, @Valid @RequestBody RecipePatchDTO dto) {
		return ResponseEntity.ok(recipeService.update(id, dto, currentUser.require()));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		recipeService.delete(id, currentUser.require());
		return ResponseEntity.noContent().build();
	}

	@PostMapping(value = "/{id}/icon", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<RecipeDTO> uploadIcon(
			@PathVariable Long id,
			@RequestParam("file") MultipartFile file
	) {
		return ResponseEntity.ok(recipeService.updateIcon(id, file, currentUser.require()));
	}

	@DeleteMapping("/{id}/icon")
	public ResponseEntity<RecipeDTO> deleteIcon(@PathVariable Long id) {
		return ResponseEntity.ok(recipeService.deleteIcon(id, currentUser.require()));
	}

	@GetMapping(value = "/{id}/icon")
	public ResponseEntity<Resource> icon(@PathVariable Long id) {
		StoredFile file = recipeService.findIcon(id, currentUser.getOrNull());
		return ResponseEntity
			.ok()
		 .contentType(MediaType.parseMediaType(file.contentType()))
		 .body(new FileSystemResource(file.path()));
	}
}
