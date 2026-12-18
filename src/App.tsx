import { Route, Routes } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import TopBar from './components/TopBar'
import BoardPage from './pages/BoardPage'
import CompanyPage from './pages/CompanyPage'
import DevPage from './pages/DevPage'
import FundPage from './pages/FundPage'
import HowToPage from './pages/HowToPage'
import WhyPage from './pages/WhyPage'
import InboxPage from './pages/InboxPage'
import MarketsPage from './pages/MarketsPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <div className="min-h-screen bg-white">
      <ScrollToTop />
      <TopBar />
      <main className="mx-auto max-w-[1280px] px-6 pb-16 pt-8">
        <Routes>
          <Route path="/" element={<BoardPage />} />
          <Route path="/company/:id" element={<CompanyPage />} />
          <Route path="/fund" element={<FundPage />} />
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/dev" element={<DevPage />} />
          <Route path="/how-to" element={<HowToPage />} />
          <Route path="/why" element={<WhyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}
