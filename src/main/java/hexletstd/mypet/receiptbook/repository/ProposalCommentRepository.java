package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.ProposalComment;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProposalCommentRepository extends JpaRepository<ProposalComment, Long> {
	@EntityGraph(attributePaths = {"author", "replyTo", "replyTo.author"})
	Page<ProposalComment> findByProposalIdOrderByCreatedAtAsc(Long proposalId, Pageable pageable);

	@Override
	@EntityGraph(attributePaths = {"author", "replyTo", "replyTo.author"})
	Optional<ProposalComment> findById(Long id);
}
