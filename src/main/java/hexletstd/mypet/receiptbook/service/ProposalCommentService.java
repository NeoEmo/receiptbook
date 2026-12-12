package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalCommentCreateDTO;
import hexletstd.mypet.receiptbook.dto.proposal.ProposalCommentDTO;
import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.Proposal;
import hexletstd.mypet.receiptbook.model.ProposalComment;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.ProposalCommentRepository;
import hexletstd.mypet.receiptbook.repository.ProposalRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Комментарии к предложениям.
 */
@Service
@Transactional(readOnly = true)
public class ProposalCommentService {
	private final ProposalCommentRepository commentRepository;
	private final ProposalRepository proposalRepository;
	private final BookAccess bookAccess;

	public ProposalCommentService(
			ProposalCommentRepository commentRepository,
			ProposalRepository proposalRepository,
			BookAccess bookAccess
	) {
		this.commentRepository = commentRepository;
		this.proposalRepository = proposalRepository;
		this.bookAccess = bookAccess;
	}

	public PageDTO<ProposalCommentDTO> findByProposal(Long proposalId, int page, int size, User currentUser) {
		Proposal proposal = findProposal(proposalId);
		checkView(proposal, currentUser);
		Pageable pageable = PageRequest.of(
				Math.max(page, 1) - 1,
				Math.clamp(size, 1, 50),
				Sort.by(Sort.Direction.ASC, "createdAt")
		);
		Page<ProposalComment> comments =
				commentRepository.findByProposalIdOrderByCreatedAtAsc(proposalId, pageable);
		return PageDTO.of(
				comments.getContent().stream().map(this::toDTO).toList(),
				pageable.getPageNumber() + 1,
				pageable.getPageSize(),
				comments.getTotalElements()
		);
	}

	@Transactional
	public ProposalCommentDTO create(Long proposalId, ProposalCommentCreateDTO dto, User currentUser) {
		Proposal proposal = findProposal(proposalId);
		checkView(proposal, currentUser);
		ProposalComment replyTo = null;
		if (dto.getReplyToCommentId() != null) {
			replyTo = commentRepository
				.findById(dto.getReplyToCommentId())
			 .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));
			if (!replyTo.getProposal().getId().equals(proposalId)) {
				throw new ForbiddenException("Cannot reply to a comment from another proposal");
			}
		}
		ProposalComment comment = new ProposalComment();
		comment.setProposal(proposal);
		comment.setAuthor(currentUser);
		comment.setReplyTo(replyTo);
		comment.setText(dto.getText().trim());
		return toDTO(commentRepository.save(comment));
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		ProposalComment comment = commentRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Comment with id " + id + " not found"));
		if (!comment.getAuthor().getId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
			throw new ForbiddenException("You don't have permission to delete this comment");
		}
		commentRepository.delete(comment);
	}

	private void checkView(Proposal proposal, User currentUser) {
		if (!bookAccess.canWrite(proposal.getTargetRecipe().getBook(), currentUser)
				&& !proposal.getProposer().getId().equals(currentUser.getId())) {
			throw new ForbiddenException("You don't have permission to view this proposal");
		}
	}

	private Proposal findProposal(Long id) {
		return proposalRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Proposal with id " + id + " not found"));
	}

	private ProposalCommentDTO toDTO(ProposalComment comment) {
		ProposalCommentDTO dto = new ProposalCommentDTO();
		dto.setId(comment.getId());
		dto.setProposalId(comment.getProposal().getId());
		dto.setAuthorId(comment.getAuthor().getId());
		dto.setAuthorName(comment.getAuthor().getFullName());
		dto.setText(comment.getText());
		if (comment.getReplyTo() != null) {
			dto.setReplyToCommentId(comment.getReplyTo().getId());
			dto.setReplyToAuthorName(comment.getReplyTo().getAuthor().getFullName());
			String text = comment.getReplyTo().getText();
			dto.setReplyToTextPreview(text.length() > 100 ? text.substring(0, 100) : text);
		}
		dto.setCreatedAt(comment.getCreatedAt());
		return dto;
	}
}
