import { useState } from 'react'

const NAV = [
  { label: 'Overview',  icon: '▦' },
  { label: 'Revenue',   icon: '↗' },
  { label: 'Customers', icon: '◎' },
  { label: 'Channels',  icon: '≋' },
  { label: 'Reports',   icon: '▤' },
]

export function Sidebar() {
  const [active, setActive] = useState('Overview')
  return (
    <nav className="sidebar" aria-label="Primary">
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark" aria-hidden="true">A</div>
        <div>
          <div className="sidebar-title">Analytics</div>
          <div className="sidebar-subtitle">Workspace</div>
        </div>
      </div>
      <div className="sidebar-section">
        <div className="sidebar-label">Main</div>
        {NAV.map(item => {
          const current = active === item.label
          return (
            <button
              key={item.label}
              type="button"
              className="nav-btn"
              aria-current={current ? 'page' : undefined}
              onClick={() => setActive(item.label)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {current && <span className="nav-dot" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar" aria-hidden="true">ME</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#E4E7EC',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              My Account
            </div>
            <div style={{ fontSize: 11, color: '#9AA3B2' }}>Admin</div>
          </div>
        </div>
      </div>
    </nav>
  )
}
