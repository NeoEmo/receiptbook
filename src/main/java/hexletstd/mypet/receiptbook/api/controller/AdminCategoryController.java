package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.category.CategoryCreateDTO;
import hexletstd.mypet.receiptbook.dto.category.CategoryDTO;
import hexletstd.mypet.receiptbook.dto.category.CategoryPatchDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.CategoryService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {
	private final CategoryService categoryService;
	private final CurrentUser currentUser;

	public AdminCategoryController(CategoryService categoryService, CurrentUser currentUser) {
		this.categoryService = categoryService;
		this.currentUser = currentUser;
	}

	@PostMapping
	public ResponseEntity<CategoryDTO> create(@Valid @RequestBody CategoryCreateDTO dto) {
		currentUser.requireAdmin();
		CategoryDTO created = categoryService.create(dto);
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}

	@PatchMapping("/{id}")
	public ResponseEntity<CategoryDTO> update(
			@PathVariable Long id,
			@Valid @RequestBody CategoryPatchDTO dto
	) {
		currentUser.requireAdmin();
		return ResponseEntity.ok(categoryService.update(id, dto));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		currentUser.requireAdmin();
		categoryService.delete(id);
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}
}
