import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Plane, Ship, History, Settings, ChevronLeft, ChevronRight, PlusCircle, Users } from 'lucide-react'
import { useAuth } from '@clerk/react'

export default function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { has } = useAuth()
  const isAdmin = Boolean(has?.({ role: 'org:admin' }))
  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-logo">
        <img className="sidebar-logo-image sidebar-logo-image-horizontal" src="/logo_horizontal_monogram.svg" alt="PNV Export Calculator" />
        <img className="sidebar-logo-image sidebar-logo-image-square" src="/logo_square_monogram.svg" alt="PNV" />
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-title">MAIN</span>
        <NavLink to="/" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} end>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/calculator" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <PlusCircle size={20} />
          <span>New Quote</span>
        </NavLink>
        {isAdmin && <NavLink to="/freight/air" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Plane size={20} />
          <span>Air Freight</span>
        </NavLink>}
        {isAdmin && <NavLink to="/freight/sea" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Ship size={20} />
          <span>Sea Freight</span>
        </NavLink>}
        <span className="sidebar-section-title">MANAGE</span>
        <NavLink to="/history" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <History size={20} />
          <span>Quote History</span>
        </NavLink>
        {isAdmin && <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>}
        {isAdmin && <NavLink to="/team" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Users size={20} />
          <span>Team</span>
        </NavLink>}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          <span>Collapse</span>
        </button>
      </div>
    </div>
  )
}
