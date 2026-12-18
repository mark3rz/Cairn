import { issueUrl } from '../data/agentRegistry'
import { personName } from '../data/seed'
import { stageDef } from '../data/stages'
import type { AgentFeedback, FeedbackStatus, RegistryAgent } from '../data/types'

export const FEEDBACK_STATUS_TEXT: Record<FeedbackStatus, string> = {
  new: 'New',
  in_dev: 'Being worked on',
  shipped: 'Shipped',
  declined: 'Not planned',
}

/**
 * A GitHub issue for one piece of feedback. It names the agent and stage, never the company,
 * so deal details stay in Cairn. A person reviews and submits it on GitHub.
 */
export function feedbackIssueUrl(f: AgentFeedback, agentName: string): string {
  const kind = f.suggestion && !f.comment ? 'Agent idea' : 'Agent feedback'
  const title = `${kind}: ${agentName}${f.suggestion ? `: ${f.suggestion.slice(0, 60)}` : ''}`
  const body = [
    `Stage: ${stageDef(f.stage).label}`,
    `Agent: ${agentName} (${f.agentId})`,
    `From: ${personName(f.by)}`,
    f.rating ? `Rating: ${f.rating === 'up' ? 'thumbs up' : 'thumbs down'}` : null,
    f.comment ? `\nWhat worked or missed:\n${f.comment}` : null,
    f.suggestion ? `\nIdea for a new agent:\n${f.suggestion}` : null,
    '\nFiled from the Cairn agent dev view. Deal names are left out on purpose.',
  ]
    .filter(Boolean)
    .join('\n')
  return issueUrl(title, body, f.suggestion ? 'agent-idea' : 'agent-feedback')
}

/** A GitHub issue proposing a promotion, so the change gets reviewed like code. */
export function promotionIssueUrl(a: RegistryAgent, toEnv: string): string {
  const body = [
    `Move **${a.name}** (\`${a.id}\`) in ${stageDef(a.stage).label} from ${a.env} to ${toEnv}.`,
    '',
    `Tokens per run: ${a.tokensIn} in, ${a.tokensOut} out`,
    `Connectors: ${a.connectors.join(', ') || 'none'}`,
    `Source: \`${a.sourcePath}\``,
  ].join('\n')
  return issueUrl(`Promote ${a.name} to ${toEnv}`, body, 'agent-release')
}
