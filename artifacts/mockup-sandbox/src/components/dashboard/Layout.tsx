import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { SeverityBadge } from './Primitives'

const NAV_ITEMS = [
  { id: 'overview',         label: 'Overview',              icon: '⬡' },
  { id: 'mitre',            label: 'MITRE ATT&CK',          icon: '⊞' },
  { id: 'attack-path',      label: 'Attack Path',           icon: '⤳' },
  { id: 'kill-chain',       label: 'Kill Chain',            icon: '⛓' },
  { id: 'findings',         label: 'Findings',              icon: '⊘' },
  { id: 'risk-matrix',      label: 'Risk Matrix',           icon: '▦' },
  { id: 'ai-risk',          label: 'AI Risk',               icon: '◈' },
  { id: 'components',       label: 'Components',            icon: '⊟' },
  { id: 'recommendations',  label: 'Recommendations',       icon: '✦' },
  { id: 'compliance',       label: 'Compliance',            icon: '⊕' },
  { id: 'action-plan',      label: 'Action Plan',           icon: '☑' },
]

// ── Theme management ─────────────────────────────────────────────────
function initTheme(): boolean {
  try {
    const stored = localStorage.getItem('tv-theme')
    if (stored === 'dark') return true
    // default = light
    return false
  } catch { return false }
}

function applyTheme(dark: boolean) {
  if (dark) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
  try { localStorage.setItem('tv-theme', dark ? 'dark' : 'light') } catch { /* */ }
}

// ── ThemeToggle ─────────────────────────────────────────────────────
function ThemeToggle() {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const dark = initTheme()
    setIsDark(dark)
    applyTheme(dark)
  }, [])

  function toggle() {
    const next = !isDark
    setIsDark(next)
    applyTheme(next)
  }

  return (
    <button
      onClick={toggle}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] border text-[10px] font-semibold transition-all',
        'bg-tv-bg-raised border-tv-border text-tv-text-muted hover:border-tv-border-med hover:text-tv-text-secondary'
      )}
    >
      <span className="text-[11px]">{isDark ? '☀' : '☾'}</span>
      <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  )
}

// ── TopBar ─────────────────────────────────────────────────────
export function TopBar() {
  const { mode, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  return (
    <header className="fixed top-0 left-0 right-0 h-12 z-[300] flex items-center justify-between px-5 bg-tv-bg-panel border-b border-tv-border">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-[#2563eb] rounded-[3px] flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">A</span>
          </div>
          <span className="font-bold text-[13px] text-tv-text-primary tracking-tight">ThreatVision</span>
          <span className="text-[10px] text-tv-text-muted font-mono hidden sm:block">by AIOP</span>
        </div>
        <div className="h-4 w-px bg-tv-border" />
        <SeverityBadge severity="CRITICAL" />
        <span className="text-[10px] text-tv-text-muted font-mono hidden md:block">v1.0 · Feb–Mar 2026</span>
      </div>

      <div className="flex items-center gap-2">
        {/* Mode toggle */}
        <div className="flex items-center bg-tv-bg-raised border border-tv-border rounded-[3px] p-0.5">
          {(['executive', 'analyst'] as const).map(m => (
            <button
              key={m}
              onClick={() => dispatch({ type: 'SET_MODE', mode: m })}
              className={cn(
                'px-3 py-1 rounded-[2px] text-[10px] font-semibold uppercase tracking-wider transition-all',
                mode === m
                  ? 'bg-tv-bg-hover text-tv-text-primary'
                  : 'text-tv-text-muted hover:text-tv-text-secondary'
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Search */}
        <button
          onClick={() => dispatch({ type: 'OPEN_SEARCH' })}
          className="flex items-center gap-2 px-3 py-1.5 bg-tv-bg-raised border border-tv-border rounded-[3px] text-[11px] text-tv-text-muted hover:border-tv-border-med hover:text-tv-text-secondary transition-all"
        >
          <span>Search</span>
          <span className="font-mono text-[9px] bg-tv-bg-panel border border-tv-border rounded-[2px] px-1 py-0.5">⌘K</span>
        </button>

        {/* Action plan count */}
        <button
          onClick={() => document.getElementById('section-action-plan')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-tv-bg-raised border border-tv-border rounded-[3px] text-[11px] text-tv-text-secondary hover:border-[#2563eb] transition-all"
        >
          <span>☑</span>
          <span className="font-mono text-[10px]">Plan</span>
          {planCount > 0 && (
            <span className="flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold">
              {planCount}
            </span>
          )}
        </button>

        {/* Theme toggle */}
        <ThemeToggle />
      </div>
    </header>
  )
}

// ── LeftNav ─────────────────────────────────────────────────────
export function LeftNav() {
  const { activeSection, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  function scrollToSection(id: string) {
    const el = document.getElementById(`section-${id}`)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
    dispatch({ type: 'SET_ACTIVE_SECTION', section: id })
  }

  return (
    <nav className="fixed left-0 top-12 bottom-0 w-[220px] z-[200] flex flex-col bg-tv-bg-panel border-r border-tv-border overflow-y-auto">
      <div className="py-3">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id
          const count = item.id === 'action-plan' ? planCount : 0
          return (
            <button
              key={item.id}
              onClick={() => scrollToSection(item.id)}
              className={cn(
                'w-full flex items-center gap-2.5 px-4 py-2 text-left transition-all border-l-[3px]',
                isActive
                  ? 'bg-tv-accent-bg text-tv-text-primary border-l-[#2563eb]'
                  : 'text-tv-text-muted border-l-transparent hover:bg-tv-bg-raised hover:text-tv-text-secondary hover:border-l-tv-border-med'
              )}
            >
              <span className="text-[14px] w-4 flex-shrink-0">{item.icon}</span>
              <span className={cn('text-[11px]', isActive ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
              {count > 0 && (
                <span className="ml-auto flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold">
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-auto px-4 py-4 border-t border-tv-border">
        <div className="text-[9px] text-tv-text-muted font-mono uppercase tracking-widest">AIOP Platform</div>
        <div className="text-[9px] text-tv-text-muted font-mono mt-0.5">Confidential · Feb–Mar 2026</div>
      </div>
    </nav>
  )
}

// ── ScrollSpy ─────────────────────────────────────────────────────
export function ScrollSpy() {
  const dispatch = useDispatch()
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    const sections = NAV_ITEMS.map(i => document.getElementById(`section-${i.id}`)).filter(Boolean)

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length > 0) {
          const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
          const id = top.target.id.replace('section-', '')
          dispatch({ type: 'SET_ACTIVE_SECTION', section: id })
        }
      },
      { threshold: 0.15, rootMargin: '-60px 0px -40% 0px' }
    )

    sections.forEach(s => s && observerRef.current?.observe(s))
    return () => observerRef.current?.disconnect()
  }, [dispatch])

  return null
}

// ── AppShell ─────────────────────────────────────────────────────
interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-tv-bg-deep text-tv-text-primary">
      <TopBar />
      <LeftNav />
      <ScrollSpy />
      <main className="ml-[220px] pt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  )
}
