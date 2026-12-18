import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Not found')
  return (
    <div className="card mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="title text-2xl">Nothing here</h1>
      <p className="mt-2 text-sm text-ink-500">That page does not exist.</p>
      <Link to="/" className="link-primary mt-4 inline-block text-sm">
        Back to Investors
      </Link>
    </div>
  )
}
