import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { REPORT } from '../../lib/data'
import logoUrl from '@/assets/threat-arc-mark.png'

// ── Contemporary colored nav icons ────────────────────────────────────────────
// Each group has a consistent accent color. Icons are 16×16 Lucide-style.
interface NavIcon { el: React.ReactNode; color: string }

function NavSvg({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

// Group colors: blue · violet · orange · emerald
const C = { blue: '#3b82f6', violet: '#7c3aed', orange: '#f97316', green: '#10b981' }

const NAV_ICONS: Record<string, NavIcon> = {
  'overview': {
    color: C.blue,
    el: <NavSvg color={C.blue}>
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </NavSvg>,
  },
  'mitre': {
    color: C.violet,
    el: <NavSvg color={C.violet}>
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>
      <line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>
    </NavSvg>,
  },
  'attack-path': {
    color: C.violet,
    el: <NavSvg color={C.violet}>
      <circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>
      <path d="M7 12h10M15 8l4 4-4 4"/>
    </NavSvg>,
  },
  'kill-chain': {
    color: C.violet,
    el: <NavSvg color={C.violet}>
      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
    </NavSvg>,
  },
  'findings': {
    color: C.orange,
    el: <NavSvg color={C.orange}>
      <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
    </NavSvg>,
  },
  'risk-matrix': {
    color: C.orange,
    el: <NavSvg color={C.orange}>
      <rect x="3" y="3" width="5" height="5" rx="0.5"/><rect x="10" y="3" width="5" height="5" rx="0.5"/>
      <rect x="3" y="10" width="5" height="5" rx="0.5"/>
      <rect x="10" y="10" width="5" height="5" rx="0.5" fill={C.orange} fillOpacity="0.25"/>
      <rect x="17" y="3" width="4" height="4" rx="0.5" fill={C.orange} fillOpacity="0.5"/>
      <rect x="17" y="10" width="4" height="4" rx="0.5" fill={C.orange}/>
    </NavSvg>,
  },
  'ai-risk': {
    color: C.orange,
    el: <NavSvg color={C.orange}>
      {/* CPU chip with exclamation — AI system risk */}
      <rect x="7" y="7" width="10" height="10" rx="1"/>
      <path d="M9 2v3M12 2v3M15 2v3M9 19v3M12 19v3M15 19v3M2 9h3M2 12h3M2 15h3M19 9h3M19 12h3M19 15h3"/>
      <path d="M12 10v2" strokeWidth="2.2"/><circle cx="12" cy="14.2" r="0.6" fill={C.orange}/>
    </NavSvg>,
  },
  'components': {
    color: C.orange,
    el: <NavSvg color={C.orange}>
      <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/>
      <line x1="12" y1="22" x2="12" y2="15.5"/>
      <polyline points="2,8.5 12,15.5 22,8.5"/>
    </NavSvg>,
  },
  'recommendations': {
    color: C.green,
    el: <NavSvg color={C.green}>
      <circle cx="12" cy="12" r="10"/>
      <path d="M9 12l2 2 4-4"/>
    </NavSvg>,
  },
  'compliance': {
    color: C.green,
    el: <NavSvg color={C.green}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="M9 12l2 2 4-4"/>
    </NavSvg>,
  },
  'action-plan': {
    color: C.green,
    el: <NavSvg color={C.green}>
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
    </NavSvg>,
  },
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
  const { actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  return (
    <header className="fixed top-0 left-0 right-0 h-12 z-[300] flex items-center justify-between px-4 bg-tv-bg-panel border-b border-tv-border">
      {/* Left: Brand */}
      <div className="flex items-center gap-0">
        <img
          src={logoUrl}
          alt="Threat Arc"
          className="h-7 w-auto mr-3 object-contain select-none"
        />
        <span className="font-mono font-bold text-[13px] text-tv-text-primary tracking-tight mr-3">THREAT ARC</span>
        <div className="h-3.5 w-px bg-tv-border mr-3" />
        <span className="text-[11px] text-tv-text-muted hidden md:inline">{REPORT.overview.project}</span>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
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

// ── LeftNav — collapsed (48 px, no scrollbar) / expands on hover ──────────────
export function LeftNav() {
  const { activeSection, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  function scrollToSection(id: string) {
    if (id === 'action-plan') {
      dispatch({ type: 'TOGGLE_ACTION_PLAN_PANEL' })
      return
    }
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })
    dispatch({ type: 'SET_ACTIVE_SECTION', section: id })
  }

  return (
    <nav
      className={cn(
        'group fixed left-0 top-12 bottom-0 z-[200] flex flex-col',
        'bg-tv-bg-panel border-r border-tv-border',
        'w-[48px] hover:w-[210px]',
        'transition-[width] duration-200 ease-in-out',
        // scrollbar hidden when collapsed; visible when expanded (overflow-y manages via hover)
        'overflow-x-hidden overflow-y-hidden hover:overflow-y-auto',
        // hide scrollbar visually on webkit at all times
        '[&::-webkit-scrollbar]:hidden'
      )}
      style={{ scrollbarWidth: 'none' }}
    >
      <div className="py-3 flex-1 min-w-[210px]">
        {NAV_STRUCTURE.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && 'mt-1')}>
            {/* Phase label */}
            {group.phase && (
              <div className="px-3 pt-3 pb-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap">
                <span className="font-mono text-[8px] font-bold text-tv-text-subtle uppercase tracking-[0.18em]">
                  {group.phase}
                </span>
              </div>
            )}
            {!group.phase && gi === 0 && <div className="h-2" />}

            {/* Nav items */}
            {group.items.map((item) => {
              const isActive = activeSection === item.id
              const count = item.id === 'action-plan' ? planCount : 0
              const iconDef = NAV_ICONS[item.id]

              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  title={item.label}
                  className={cn(
                    'w-full flex items-center gap-2.5 py-2 text-left transition-all border-l-[2px]',
                    'pl-[15px]',
                    isActive
                      ? 'bg-tv-accent-bg border-l-[#2563eb]'
                      : 'border-l-transparent hover:bg-tv-bg-raised hover:border-l-tv-border-med'
                  )}
                >
                  {/* Colored icon */}
                  <span className="flex-shrink-0 transition-transform group-hover:scale-90 duration-150">
                    {iconDef?.el}
                  </span>

                  {/* Label row — appears on hover */}
                  <span className="flex items-center gap-1.5 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <span className={cn(
                      'font-mono text-[8px] text-tv-text-subtle select-none w-5 text-right flex-shrink-0',
                      isActive && 'text-[#2563eb]'
                    )}>
                      {item.abbr}
                    </span>
                    <span className={cn(
                      'text-[11px]',
                      isActive ? 'font-semibold text-tv-text-primary' : 'font-medium text-tv-text-muted'
                    )}>
                      {item.label}
                    </span>
                  </span>

                  {count > 0 && (
                    <span className="ml-auto mr-2 flex-shrink-0 flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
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
  const { actionPlanPanelOpen, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const planCount = Object.keys(actionPlan).length

  return (
    <div className="min-h-screen bg-tv-bg-deep text-tv-text-primary">
      <TopBar />
      <LeftNav />
      <ScrollSpy />

      {/* Main content — shifts left when Action Plan panel is open */}
      <main
        className="ml-[48px] pt-12 transition-[margin-right] duration-300 ease-in-out"
        style={{ marginRight: actionPlanPanelOpen ? 380 : 0 }}
      >
        <div className="max-w-[1400px] mx-auto px-6 py-6">
          {children}
        </div>
      </main>

      {/* Floating Action Plan button — bottom right */}
      <button
        onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN_PANEL' })}
        className={cn(
          'fixed bottom-6 right-6 z-[190] flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg',
          'text-[12px] font-semibold transition-all duration-200',
          actionPlanPanelOpen
            ? 'bg-[#1d4ed8] text-white border border-[#3b82f6]'
            : 'bg-[#2563eb] text-white border border-[#3b82f6] hover:bg-[#1d4ed8] hover:shadow-xl'
        )}
        style={{
          right: actionPlanPanelOpen ? 396 : 24,
          boxShadow: '0 4px 20px rgba(37,99,235,0.45)',
        }}
      >
        {/* Calendar icon */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
          <path d="M8 14h.01M12 14h.01M16 14h.01"/>
        </svg>
        Action Plan
        {planCount > 0 && (
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-[#2563eb] text-[9px] font-bold">
            {planCount}
          </span>
        )}
      </button>
    </div>
  )
}
