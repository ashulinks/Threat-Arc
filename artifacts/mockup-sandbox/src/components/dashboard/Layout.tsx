import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { SeverityBadge } from './Primitives'
import { REPORT } from '../../lib/data'

// ── Nav structure — three analytical phases ──────────────────
const NAV_STRUCTURE = [
  {
    phase: null,
    items: [{ id: 'overview', label: 'Overview', abbr: '00' }],
  },
  {
    phase: 'Intelligence',
    items: [
      { id: 'mitre',       label: 'ATT&CK Coverage',  abbr: '02' },
      { id: 'attack-path', label: 'Attack Path',       abbr: '03' },
      { id: 'kill-chain',  label: 'Kill Chain',        abbr: '04' },
    ],
  },
  {
    phase: 'Risk Register',
    items: [
      { id: 'findings',    label: 'Findings',          abbr: '05' },
      { id: 'risk-matrix', label: 'Risk Matrix',       abbr: '06' },
      { id: 'ai-risk',     label: 'AI Risk',           abbr: '07' },
      { id: 'components',  label: 'Components',        abbr: '08' },
    ],
  },
  {
    phase: 'Operations',
    items: [
      { id: 'recommendations', label: 'Recommendations', abbr: '09' },
      { id: 'compliance',      label: 'Compliance',       abbr: '10' },
      { id: 'action-plan',     label: 'Action Plan',      abbr: '11' },
    ],
  },
]

// ── Theme management ─────────────────────────────────────────────────
function initTheme(): boolean {
  try {
    const stored = localStorage.getItem('tv-theme')
    return stored === 'dark'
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
      title={isDark ? 'Light mode' : 'Dark mode'}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[10px] font-mono transition-all bg-tv-bg-raised border-tv-border text-tv-text-muted hover:border-tv-border-med hover:text-tv-text-secondary"
    >
      {isDark ? '☀ Light' : '☾ Dark'}
    </button>
  )
}

// ── TopBar ─────────────────────────────────────────────
export function TopBar() {
  const { mode, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  // Derive finding counts directly from data — credibility
  const critCount = REPORT.findings.filter(f => f.severity === 'CRITICAL').length
  const highCount = REPORT.findings.filter(f => f.severity === 'HIGH').length

  return (
    <header className="fixed top-0 left-0 right-0 h-12 z-[300] flex items-center justify-between px-5 bg-tv-bg-panel border-b border-tv-border">
      {/* Left: Platform identity */}
      <div className="flex items-center gap-0">
        <span className="font-mono font-bold text-[13px] text-tv-text-primary tracking-tight mr-3">THREATVISION</span>
        <div className="h-3.5 w-px bg-tv-border mr-3" />
        <span className="text-[11px] text-tv-text-muted mr-4 hidden md:inline">AIOP Platform Assessment</span>
        {/* Live posture indicator */}
        <div className="hidden sm:flex items-center gap-2">
          <SeverityBadge severity={REPORT.overview.overallRisk} size="sm" />
          <span className="font-mono text-[9px] text-[#ef4444]">{critCount} CRIT</span>
          <span className="font-mono text-[9px] text-[#f97316]">{highCount} HIGH</span>
          <span className="font-mono text-[9px] text-tv-text-subtle hidden lg:inline">· {REPORT.overview.assessmentDate}</span>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
        {/* Mode toggle */}
        <div className="flex items-center bg-tv-bg-raised border border-tv-border rounded-[2px] p-0.5">
          {(['executive', 'analyst'] as const).map(m => (
            <button
              key={m}
              onClick={() => dispatch({ type: 'SET_MODE', mode: m })}
              className={cn(
                'px-3 py-1 rounded-[2px] text-[9px] font-mono font-bold uppercase tracking-wider transition-all',
                mode === m
                  ? 'bg-tv-bg-hover text-tv-text-primary'
                  : 'text-tv-text-muted hover:text-tv-text-secondary'
              )}
            >
              {m === 'executive' ? 'EXEC' : 'ANALYST'}
            </button>
          ))}
        </div>

        {/* Search */}
        <button
          onClick={() => dispatch({ type: 'OPEN_SEARCH' })}
          className="flex items-center gap-2 px-3 py-1.5 bg-tv-bg-raised border border-tv-border rounded-[2px] text-[10px] font-mono text-tv-text-muted hover:border-tv-border-med hover:text-tv-text-secondary transition-all"
        >
          <span>Search</span>
          <span className="text-[9px] bg-tv-bg-panel border border-tv-border rounded-[2px] px-1 py-0.5">⌘K</span>
        </button>

        {/* Action plan */}
        <button
          onClick={() => document.getElementById('section-action-plan')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-tv-bg-raised border border-tv-border rounded-[2px] text-[10px] font-mono text-tv-text-secondary hover:border-[#2563eb] transition-all"
        >
          <span>Plan</span>
          {planCount > 0 && (
            <span className="flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold">
              {planCount}
            </span>
          )}
        </button>

        <ThemeToggle />
      </div>
    </header>
  )
}

// ── LeftNav ─────────────────────────────────────────────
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
    <nav className="fixed left-0 top-12 bottom-0 w-[210px] z-[200] flex flex-col bg-tv-bg-panel border-r border-tv-border overflow-y-auto">
      <div className="py-4">
        {NAV_STRUCTURE.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && 'mt-1')}>
            {/* Phase label */}
            {group.phase && (
              <div className="px-4 pt-3 pb-1.5">
                <span className="font-mono text-[8px] font-bold text-tv-text-subtle uppercase tracking-[0.18em]">
                  {group.phase}
                </span>
              </div>
            )}

            {/* Nav items */}
            {group.items.map((item) => {
              const isActive = activeSection === item.id
              const count = item.id === 'action-plan' ? planCount : 0
              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-4 py-1.5 text-left transition-all border-l-[2px]',
                    isActive
                      ? 'bg-tv-accent-bg text-tv-text-primary border-l-[#2563eb]'
                      : 'text-tv-text-muted border-l-transparent hover:bg-tv-bg-raised hover:text-tv-text-secondary hover:border-l-tv-border-med'
                  )}
                >
                  <span className={cn(
                    'font-mono text-[8px] text-tv-text-subtle select-none w-5 text-right flex-shrink-0',
                    isActive && 'text-[#2563eb]'
                  )}>
                    {item.abbr}
                  </span>
                  <span className={cn('text-[11px]', isActive ? 'font-semibold' : 'font-medium')}>
                    {item.label}
                  </span>
                  {count > 0 && (
                    <span className="ml-auto flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold flex-shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-auto px-4 py-4 border-t border-tv-border">
        <div className="font-mono text-[8px] text-tv-text-subtle uppercase tracking-[0.15em]">AIOP · Confidential</div>
        <div className="font-mono text-[8px] text-tv-text-subtle mt-0.5">Feb 13 – Mar 20, 2026</div>
      </div>
    </nav>
  )
}

// ── ScrollSpy ─────────────────────────────────────────────
export function ScrollSpy() {
  const dispatch = useDispatch()
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    const allIds = NAV_STRUCTURE.flatMap(g => g.items.map(i => i.id))
    const sections = allIds.map(id => document.getElementById(`section-${id}`)).filter(Boolean)

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length > 0) {
          const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
          const id = top.target.id.replace('section-', '')
          dispatch({ type: 'SET_ACTIVE_SECTION', section: id })
        }
      },
      { threshold: 0.12, rootMargin: '-60px 0px -40% 0px' }
    )

    sections.forEach(s => s && observerRef.current?.observe(s))
    return () => observerRef.current?.disconnect()
  }, [dispatch])

  return null
}

// ── AppShell ─────────────────────────────────────────────
interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-tv-bg-deep text-tv-text-primary">
      <TopBar />
      <LeftNav />
      <ScrollSpy />
      <main className="ml-[210px] pt-12">
        <div className="max-w-[1400px] mx-auto px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  )
}
