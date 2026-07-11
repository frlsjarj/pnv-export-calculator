import { useState } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import Toast from './Toast'
import type { ReactNode } from 'react'

export default function Layout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Header title={title} subtitle={subtitle} />
        <div className="page-content">
          {children}
        </div>
      </div>
      <Toast />
    </div>
  )
}
