import { REPORT } from '../../../lib/data'
import { SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'

// ── Phase illustrations — glob import (base-path-safe) ────────────
const _kcGlob = import.meta.glob<{ default: string }>(
  '@/assets/node-icons/kc-*.png',
  { eager: true },
)
function _kci(file: string): string {
  const mod = _kcGlob[`/src/assets/node-icons/${file}`]
  return mod?.default ?? ''
}

const PHASE_IMAGES: Record<string, string> = {
  Recon:     _kci('kc-recon.png'),
  Weaponize: _kci('kc-weaponize.png'),
  Deliver:   _kci('kc-deliver.png'),
  Exploit:   _kci('kc-exploit.png'),
  Install:   _kci('kc-install.png'),
  C2:        _kci('kc-c2.png'),
  Impact:    _kci('kc-impact.png'),
  Cover:     _kci('kc-cover.png'),
}

// ── Phase ring accent colours ─────────────────────────────────────
const PHASE_RING: Record<string, { border: string; bg: string }> = {
  Recon:     { border: '#93c5fd', bg: '#eff6ff' },   // blue
  Weaponize: { border: '#f9a8d4', bg: '#fdf2f8' },   // pink
  Deliver:   { border: '#fbbf24', bg: '#fffbeb' },   // amber
  Exploit:   { border: '#ef4444', bg: '#fff5f5' },   // red — critical
  Install:   { border: '#c084fc', bg: '#faf5ff' },   // purple
  C2:        { border: '#5eead4', bg: '#f0fdfa' },   // teal
  Impact:    { border: '#ef4444', bg: '#fff5f5' },   // red — critical
  Cover:     { border: '#94a3b8', bg: '#f8fafc' },   // slate
}

function timeIsAlert(tw: string) {
  return tw.includes('⚠')
}

export function KillChainSection() {
  const { killChain } = REPORT
  const phaseCount = killChain.phases.length

  return (
    <section id="section-kill-chain" className="mb-10">
      <SectionHeading
        number={4}
        title={`Kill Chain Analysis – ${killChain.scenario}`}
        subtitle={`Highest risk scenario · All ${phaseCount} phases sourced directly from your uploaded documentation · Detection window: ${killChain.detectionWindow}`}
      />

      {/* ── Scenario summary bar ──────────────────────────────────── */}
      <div className="mb-5 rounded-[4px] border border-tv-border bg-tv-bg-panel px-5 py-3.5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-tv-text-primary mb-0.5">
            Scenario 1 · Highest Risk · {killChain.impactEstimate} Impact · {killChain.clientsAtRisk} Enterprise Clients at Risk
          </p>
          <p className="text-[10px] text-tv-text-muted">
            <span className="font-mono text-[9px] uppercase tracking-wider mr-1.5">Source documentation:</span>
            {killChain.sourceDocs.join(' · ')}
          </p>
        </div>
        <div className="flex-shrink-0">
          <span className="inline-flex items-center px-2.5 py-1 rounded-[3px] bg-[#7f1d1d] text-white font-mono font-bold text-[9px] uppercase tracking-widest border border-[#dc2626]">
            CRITICAL KILL CHAIN
          </span>
        </div>
      </div>

      {/* ── Phase timeline ────────────────────────────────────────── */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-start min-w-[920px] gap-0">
          {killChain.phases.map((phase, i) => {
            const ring     = PHASE_RING[phase.phase] ?? { border: '#94a3b8', bg: '#f8fafc' }
            const img      = PHASE_IMAGES[phase.phase]
            const alert    = timeIsAlert(phase.timeWindow)
            const isLast   = i === killChain.phases.length - 1

            return (
              <div key={phase.phase} className="flex items-start flex-1 min-w-0">
                {/* Phase cell */}
                <div className="flex flex-col items-center flex-1 min-w-0 px-1">

                  {/* ── Illustrated circle ── */}
                  <div
                    className="relative mb-2.5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      width: 72, height: 72,
                      background: ring.bg,
                      border: `2.5px solid ${ring.border}`,
                      boxShadow: `0 2px 8px ${ring.border}40`,
                    }}
                  >
                    {img ? (
                      <img
                        src={img}
                        alt={phase.phase}
                        className="w-[52px] h-[52px] object-contain select-none pointer-events-none"
                        draggable={false}
                      />
                    ) : (
                      <span className="font-mono text-[11px] font-bold text-tv-text-muted">
                        {phase.phase.substring(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* ── Phase name ── */}
                  <p className="font-bold text-[10px] uppercase tracking-widest text-tv-text-primary mb-1.5 text-center">
                    {phase.phase}
                  </p>

                  {/* ── Detail ── */}
                  <p className="text-[9px] text-tv-text-secondary leading-relaxed text-center mb-1.5 line-clamp-4">
                    {phase.detail}
                  </p>

                  {/* ── Source doc / MITRE ref ── */}
                  <p className="font-mono text-[8px] text-[#2563eb] dark:text-[#60a5fa] text-center mb-2 leading-tight line-clamp-2">
                    {phase.sourceDoc}
                  </p>

                  {/* ── Time badge ── */}
                  <span className={cn(
                    'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-[8px] font-bold border',
                    alert
                      ? 'bg-[#fff7ed] border-[#f97316] text-[#c2410c]'
                      : 'bg-tv-bg-raised border-tv-border text-tv-text-muted'
                  )}>
                    {phase.timeWindow}
                  </span>
                </div>

                {/* ── Chevron connector ── */}
                {!isLast && (
                  <div className="flex items-center self-start mt-[22px] flex-shrink-0 px-0.5">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M6 4l6 5-6 5" stroke="var(--tv-border-strong)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
