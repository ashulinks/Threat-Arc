import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { SeverityBadge } from './Primitives'
import { REPORT, getKPIValue } from '../../lib/data'

// ── Section icons — 14×14 SVG paths ──────────────────────────────────────────
function Icon({ d, ...rest }: { d: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      {...rest}
    >
      <path d={d} />
    </svg>
  )
}

const NAV_ICONS: Record<string, React.ReactNode> = {
  'overview':        <Icon d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />,
  'mitre':           <Icon d="M3 2v12M8 2v12M13 2v12M2 5h12M2 10h12" />,
  'attack-path':     <Icon d="M3 8h10M10 5l3 3-3 3M3 5.5a2.5 2.5 0 010 5" />,
  'kill-chain':      <Icon d="M5 6a2 2 0 000 4h6a2 2 0 000-4H9a2 2 0 01-2 0" />,
  'findings':        <Icon d="M4 5h8M4 8h8M4 11h5M13 10l2 2-2 2" />,
  'risk-matrix':     <Icon d="M2 2h4v4H2zM6 2h4v4H6zM10 2h4v4h-4zM2 6h4v4H2zM6 6h4v4H6zM10 6h4v4h-4zM2 10h4v4H2zM6 10h4v4H6zM10 10h4v4h-4z" />,
  'ai-risk':         <Icon d="M5 3h6a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM6 9h4M7 6h.01M9 6h.01M3 8h-.5M13.5 8H14M8 3v-.5M8 13.5V14" />,
  'components':      <Icon d="M8 2l2 2-2 2-2-2 2-2zM4 7l2 2-2 2-2-2 2-2zM12 7l2 2-2 2-2-2 2-2zM8 12l2 2-2 2-2-2 2-2z" />,
  'recommendations': <Icon d="M4 8l2.5 2.5L12 5M2 4a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2z" />,
  'compliance':      <Icon d="M8 2L3 4.5v4.5c0 3 2.5 5.5 5 6 2.5-.5 5-3 5-6V4.5L8 2z" />,
  'action-plan':     <Icon d="M3 4h10a1 1 0 011 1v8a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1zM2 7h12M6 2v2M10 2v2M6 10h4" />,
}

// ── Nav structure ─────────────────────────────────────────────────────────────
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

// ── Theme management ──────────────────────────────────────────────────────────
function initTheme(): boolean {
  try { return localStorage.getItem('tv-theme') === 'dark' } catch { return false }
}
function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark)
  try { localStorage.setItem('tv-theme', dark ? 'dark' : 'light') } catch { /* */ }
}

function ThemeToggle() {
  const [isDark, setIsDark] = useState(false)
  useEffect(() => { const d = initTheme(); setIsDark(d); applyTheme(d) }, [])
  function toggle() { const next = !isDark; setIsDark(next); applyTheme(next) }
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

// ── TopBar ────────────────────────────────────────────────────────────────────
export function TopBar() {
  const { mode, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length
  const critCount = Number(getKPIValue('critical') ?? 8)
  const highCount = Number(getKPIValue('high') ?? 13)

  return (
    <header className="fixed top-0 left-0 right-0 h-12 z-[300] flex items-center justify-between px-4 bg-tv-bg-panel border-b border-tv-border">
      {/* Left: Brand */}
      <div className="flex items-center gap-0">
        <img
          src={`${import.meta.env.BASE_URL}threat-arc-logo-transparent.png`}
          alt="Threat Arc"
          className="h-6 w-auto mr-2.5 object-contain select-none"
        />
        <span className="font-mono font-bold text-[13px] text-tv-text-primary tracking-tight mr-3">THREAT ARC</span>
        <div className="h-3.5 w-px bg-tv-border mr-3" />
        <span className="text-[11px] text-tv-text-muted mr-4 hidden md:inline">AIOP Platform Assessment</span>
        <div className="hidden sm:flex items-center gap-2">
          <SeverityBadge severity={REPORT.overview.overallRisk} size="sm" />
          <span className="font-mono text-[9px] text-[#ef4444]">{critCount} CRIT</span>
          <span className="font-mono text-[9px] text-[#f97316]">{highCount} HIGH</span>
          <span className="font-mono text-[9px] text-tv-text-subtle hidden lg:inline">· {REPORT.overview.assessmentDate}</span>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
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
        <button
          onClick={() => dispatch({ type: 'OPEN_SEARCH' })}
          className="flex items-center gap-2 px-3 py-1.5 bg-tv-bg-raised border border-tv-border rounded-[2px] text-[10px] font-mono text-tv-text-muted hover:border-tv-border-med hover:text-tv-text-secondary transition-all"
        >
          <span>Search</span>
          <span className="text-[9px] bg-tv-bg-panel border border-tv-border rounded-[2px] px-1 py-0.5">⌘K</span>
        </button>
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

// ── LeftNav — collapsed (48 px) by default, expands on hover to 210 px ────────
export function LeftNav() {
  const { activeSection, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  function scrollToSection(id: string) {
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })
    dispatch({ type: 'SET_ACTIVE_SECTION', section: id })
  }

  return (
    <nav
      className={cn(
        'group fixed left-0 top-12 bottom-0 z-[200] flex flex-col',
        'bg-tv-bg-panel border-r border-tv-border overflow-y-auto overflow-x-hidden',
        'w-[48px] hover:w-[210px]',
        'transition-[width] duration-200 ease-in-out'
      )}
    >
      <div className="py-3 flex-1 min-w-[210px]">
        {NAV_STRUCTURE.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && 'mt-1')}>
            {/* Phase label — visible only when expanded */}
            {group.phase && (
              <div className="px-3 pt-3 pb-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap">
                <span className="font-mono text-[8px] font-bold text-tv-text-subtle uppercase tracking-[0.18em]">
                  {group.phase}
                </span>
              </div>
            )}
            {!group.phase && gi === 0 && (
              <div className="h-2 group-hover:h-0 transition-[height] duration-200" />
            )}

            {/* Nav items */}
            {group.items.map((item) => {
              const isActive = activeSection === item.id
              const count = item.id === 'action-plan' ? planCount : 0
              const icon = NAV_ICONS[item.id]

              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  title={item.label}
                  className={cn(
                    'w-full flex items-center gap-2.5 py-2 text-left transition-all border-l-[2px]',
                    'pl-[15px]',
                    isActive
                      ? 'bg-tv-accent-bg text-tv-text-primary border-l-[#2563eb]'
                      : 'text-tv-text-muted border-l-transparent hover:bg-tv-bg-raised hover:text-tv-text-secondary hover:border-l-tv-border-med'
                  )}
                >
                  {/* Icon */}
                  <span className={cn(
                    'flex-shrink-0 transition-colors',
                    isActive ? 'text-[#2563eb]' : 'text-tv-text-subtle group-hover:text-tv-text-muted'
                  )}>
                    {icon}
                  </span>

                  {/* Label + abbr — appear when expanded */}
                  <span className="flex items-center gap-1.5 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <span className={cn(
                      'font-mono text-[8px] text-tv-text-subtle select-none w-5 text-right flex-shrink-0',
                      isActive && 'text-[#2563eb]'
                    )}>
                      {item.abbr}
                    </span>
                    <span className={cn('text-[11px]', isActive ? 'font-semibold' : 'font-medium')}>
                      {item.label}
                    </span>
                  </span>

                  {count > 0 && (
                    <span className="ml-auto mr-2 flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Footer — visible only when expanded */}
      <div className="px-4 py-4 border-t border-tv-border whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 min-w-[210px]">
        <div className="font-mono text-[8px] text-tv-text-subtle uppercase tracking-[0.15em]">AIOP · Confidential</div>
        <div className="font-mono text-[8px] text-tv-text-subtle mt-0.5">Feb 13 – Mar 20, 2026</div>
      </div>
    </nav>
  )
}

// ── ScrollSpy ─────────────────────────────────────────────────────────────────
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

// ── AppShell ─────────────────────────────────────────────────────────────────
interface AppShellProps { children: React.ReactNode }

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-tv-bg-deep text-tv-text-primary">
      <TopBar />
      <LeftNav />
      <ScrollSpy />
      {/* ml-[48px] — matches the collapsed nav width; expanded nav overlays content */}
      <main className="ml-[48px] pt-12">
        <div className="max-w-[1400px] mx-auto px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  )
}
