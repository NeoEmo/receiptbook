package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.tag.TagCreateDTO;
import hexletstd.mypet.receiptbook.dto.tag.TagDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.TagService;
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
@RequestMapping("/api/tags")
public class TagController {
	private final TagService tagService;
	private final CurrentUser currentUser;

	public TagController(TagService tagService, CurrentUser currentUser) {
		this.tagService = tagService;
		this.currentUser = currentUser;
	}

	@GetMapping
	public ResponseEntity<List<TagDTO>> search(
			@RequestParam(defaultValue = "") String q,
			@RequestParam(defaultValue = "20") int limit
	) {
		return ResponseEntity.ok(tagService.search(q, limit, currentUser.getOrNull()));
	}

	/**
	 * Возвращает тег по идентификатору.
	 *
	 * @param id идентификатор тега
	 * @return DTO тега
	 */
	@GetMapping("/{id}")
	public ResponseEntity<TagDTO> findById(@PathVariable Long id) {
		return ResponseEntity.ok(tagService.findById(id, currentUser.getOrNull()));
	}

	@PostMapping
	public ResponseEntity<TagDTO> create(@Valid @RequestBody TagCreateDTO dto) {
		TagDTO created = tagService.create(dto);
		URI location =
				ServletUriComponentsBuilder
			.fromCurrentRequest()
		 .path("/{id}")
		 .buildAndExpand(created.getId())
		 .toUri();
		return ResponseEntity.created(location).body(created);
	}
}
