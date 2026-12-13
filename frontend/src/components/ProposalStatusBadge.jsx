import { proposalStatusClassNames, proposalStatusLabel } from '../utils/proposals'

export default function ProposalStatusBadge({ status }) {
  return (
    <span className={proposalStatusClassNames[status] ?? 'badge'}>
      {proposalStatusLabel(status)}
    </span>
  )
}
