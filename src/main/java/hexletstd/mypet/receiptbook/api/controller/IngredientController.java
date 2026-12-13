package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.ingredient.IngredientCreateDTO;
import hexletstd.mypet.receiptbook.dto.ingredient.IngredientDTO;
import hexletstd.mypet.receiptbook.service.IngredientService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/ingredients")
public class IngredientController {
	private final IngredientService ingredientService;

	public IngredientController(IngredientService ingredientService) {
		this.ingredientService = ingredientService;
	}

	@GetMapping
	public ResponseEntity<List<IngredientDTO>> search(
			@RequestParam(defaultValue = "") String q,
			@RequestParam(defaultValue = "20") int limit
	) {
		return ResponseEntity.ok(ingredientService.search(q, limit));
	}

	/**
	 * Возвращает ингредиент по идентификатору.
	 *
	 * @param id идентификатор
	 * @return DTO ингредиента
	 */
	@GetMapping("/{id}")
	public ResponseEntity<IngredientDTO> findById(@PathVariable Long id) {
		return ResponseEntity.ok(ingredientService.findById(id));
	}

	@PostMapping
	public ResponseEntity<IngredientDTO> create(@Valid @RequestBody IngredientCreateDTO dto) {
		IngredientDTO created = ingredientService.create(dto);
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}
}
