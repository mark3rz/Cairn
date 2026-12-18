import { Link } from 'react-router-dom'
import AgentLibrary from '../components/why/AgentLibrary'
import PerformanceStudy from '../components/why/PerformanceStudy'
import { STAGES } from '../data/stages'
import { POSITIONING } from '../data/whyCairn'
import { formatUsd } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'
import { useCairn } from '../store/useCairn'

/** Why a fund would use Cairn: the deal-flow value first, then the tested agent library. */
export default function WhyPage() {
  usePageTitle('Why Cairn')
  const companies = useCairn((s) => s.companies)
  const inbox = useCairn((s) => s.inbox)
  const fund = useCairn((s) => s.fund)
  const active = companies.filter((c) => c.status === 'active').length
  const waiting = inbox.filter((e) => e.status === 'new').length

  const VALUE = [
    {
      title: 'No pitch slips through',
      text: `Every pitch email becomes a proposed deal with its fields read out and its deck attached. ${waiting} ${waiting === 1 ? 'email is' : 'emails are'} waiting in the inbox now.`,
      to: '/inbox',
      link: 'Inbox',
    },
    {
      title: `${STAGES.length} stages, one view`,
      text: `From Inbound to Close, each deal shows its stage, days in process and days in stage, so stalled deals stand out. ${active} active ${active === 1 ? 'deal' : 'deals'} in Investors.`,
      to: '/',
      link: 'Investors',
    },
    {
      title: 'Agents draft every stage',
      text: 'Each stage has an agent that reads that one company\'s files and drafts the documents, findings and next steps. The team steers it in the company chat.',
      to: '/',
      link: 'Open a company',
    },
    {
      title: 'A person approves every move',
      text: 'Agents only propose. Nothing advances, passes or closes without a click, Cairn has no way to send email, and hidden instructions in founder files are removed in code.',
      to: '/how-to',
      link: 'How to use',
    },
    {
      title: 'The fund at a glance',
      text: `Capital deployed against a ${formatUsd(fund.sizeUsd)} fund, capital in play, suggested reserves, the funnel and why deals were passed. Works for funds up to $10B, Seed to Pre-IPO.`,
      to: '/fund',
      link: 'Fund',
    },
    {
      title: 'Markets you are not watching',
      text: 'A daily read of attention by market flags spikes and rising trends in areas with no deal in Investors yet.',
      to: '/markets',
      link: 'Markets',
    },
  ]

  return (
    <div className="space-y-10">
      <div>
        <h1 className="title text-3xl">Why Cairn</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          A deal-flow manager for venture funds. Agents do the work of each stage; the human is the link between them and approves every move.
        </p>
        {POSITIONING && <p className="mt-3 max-w-3xl text-base font-semibold text-ink-900">{POSITIONING}</p>}
      </div>

      <section>
        <h2 className="section-heading">What it does for a fund</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE.map((v) => (
            <div key={v.title} className="card flex flex-col p-5">
              <h3 className="text-base font-extrabold text-ink-900">{v.title}</h3>
              <p className="mt-1 flex-1 text-sm text-ink-700">{v.text}</p>
              <Link to={v.to} className="link-secondary mt-3 text-sm">
                {v.link}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <PerformanceStudy />

      <AgentLibrary />
    </div>
  )
}
