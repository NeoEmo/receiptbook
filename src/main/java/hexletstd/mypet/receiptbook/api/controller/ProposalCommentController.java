package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalCommentCreateDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalCommentDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.ProposalCommentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Комментарии к предложениям изменений.
 */
@RestController
@RequestMapping("/api")
public class ProposalCommentController {
	private final ProposalCommentService commentService;
	private final CurrentUser currentUser;

	public ProposalCommentController(ProposalCommentService commentService, CurrentUser currentUser) {
		this.commentService = commentService;
		this.currentUser = currentUser;
	}

	@GetMapping("/proposals/{proposalId}/comments")
	public ResponseEntity<PageDTO<ProposalCommentDTO>> findByProposal(
			@PathVariable Long proposalId,
			@RequestParam(defaultValue = "1") int page,
			@RequestParam(defaultValue = "50") int size
	) {
		return ResponseEntity.ok(commentService.findByProposal(proposalId, page, size, currentUser.require()));
	}

	@PostMapping("/proposals/{proposalId}/comments")
	public ResponseEntity<ProposalCommentDTO> create(
			@PathVariable Long proposalId,
			@Valid @RequestBody ProposalCommentCreateDTO dto
	) {
		return ResponseEntity
			.status(HttpStatus.CREATED)
		 .body(commentService.create(proposalId, dto, currentUser.require()));
	}

	@DeleteMapping("/comments/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		commentService.delete(id, currentUser.require());
		return ResponseEntity.noContent().build();
	}
}
