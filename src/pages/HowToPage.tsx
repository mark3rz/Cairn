import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'

const CHAPTERS = [
  { at: 'Start', text: 'From pitch email to investment thesis: process the email, run each stage agent, accept its drafts, then approve the stage.' },
  { at: 'Markets', text: 'Markets the fund may be missing: spikes and rising trends with no deal in Investors.' },
  { at: 'Fund', text: 'Capital deployed against fund size, capital in play, suggested reserves, the funnel and pass reasons.' },
  { at: 'Investor', text: 'The Investors view, a company chat note that steers the memo agent, and rating a run.' },
  { at: 'Dev', text: 'The agent network, reliability and load, the feedback inbox, and adding an agent from the catalog.' },
]

/** A short recorded walkthrough of the demo path, with the steps to try it yourself. */
export default function HowToPage() {
  usePageTitle('How to use')
  return (
    <div className="space-y-6">
      <div>
        <h1 className="title text-3xl">How to use Cairn</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          A three-minute walkthrough of one pitch moving through Cairn. Recorded on the demo data with the mock agents. Every stage change waits for a
          person's click.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <video
          className="w-full rounded-card border border-line bg-ink-900"
          src="/how-to/cairn-demo.mp4"
          controls
          preload="metadata"
          aria-label="Cairn demo video"
        />
        <section className="card p-5">
          <h2 className="section-heading">In the video</h2>
          <ol className="mt-3 space-y-3 text-sm">
            {CHAPTERS.map((c) => (
              <li key={c.at}>
                <span className="font-semibold text-ink-900">{c.at}.</span> <span className="text-ink-700">{c.text}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="section-heading">Try it yourself</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-700">
          <li>
            Open the{' '}
            <Link to="/inbox" className="link-secondary">
              Inbox
            </Link>
            , pick the Parcelwise email or add your own, and click Process with Cairn.
          </li>
          <li>Check the fields, then Approve and create deal.</li>
          <li>On the company page, click Run agent, open its drafts, Accept and file, then approve the stage. Repeat for each stage.</li>
          <li>
            Turn on Live agents in Settings (top right) to have Claude do the work. The README explains how to set it up on your computer.
          </li>
          <li>
            See every agent, its runs and its cost in the{' '}
            <Link to="/dev" className="link-secondary">
              Dev
            </Link>{' '}
            view.
          </li>
        </ol>
      </section>
    </div>
  )
}
