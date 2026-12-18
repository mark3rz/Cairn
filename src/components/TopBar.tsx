import { Link, NavLink } from 'react-router-dom'
import Logo from './Logo'
import SettingsMenu from './SettingsMenu'

const NAV = [
  { to: '/inbox', label: 'Inbox', end: false },
  { to: '/', label: 'Investors', end: true },
  { to: '/fund', label: 'Fund', end: false },
  { to: '/markets', label: 'Markets', end: false },
  { to: '/dev', label: 'Dev', end: false },
  { to: '/why', label: 'Why Cairn?', end: false },
  { to: '/how-to', label: 'How to use', end: false },
]

export default function TopBar() {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-line bg-white">
      <div className="mx-auto flex h-full max-w-[1280px] items-center gap-8 px-6">
        <Link to="/" aria-label="Cairn home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'link-primary' : 'link-tertiary')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto">
          <SettingsMenu />
        </div>
      </div>
    </header>
  )
}
