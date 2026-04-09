import { REPORT } from '../../../lib/data'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { Severity } from '../../../types'

const SEV_STYLE: Record<Severity, { text: string; bg: string; border: string }> = {
  CRITICAL: { text: 'text-[#ef4444]', bg: 'bg-[rgba(127,29,29,0.18)]', border: 'border border-[#7f1d1d]' },
  HIGH:     { text: 'text-[#f97316]', bg: 'bg-[rgba(124,45,18,0.12)]', border: '' },
  MEDIUM:   { text: 'text-[#f59e0b]', bg: 'bg-[rgba(120,53,15,0.08)]', border: '' },
  LOW:      { text: 'text-[#22c55e]', bg: '',                            border: '' },
  OK:       { text: 'text-[#22c55e]', bg: '',                            border: '' },
}

const SEV_HEADER: Record<Severity, string> = {
  CRITICAL: 'text-[#ef4444]',
  HIGH:     'text-[#f97316]',
  MEDIUM:   'text-[#f59e0b]',
  LOW:      'text-[#22c55e]',
  OK:       'text-[#22c55e]',
}

export function RiskMatrixSection() {
  const dispatch = useDispatch()
  const { riskMatrixRows } = REPORT

  // Derive column headers from the first row's cells
  const colSeverities: Severity[] = riskMatrixRows[0]?.cells.map(c => c.severity) ?? []

  function handleCellClick(severity: Severity, count: number) {
    if (count === 0) return
    dispatch({ type: 'DRILL_FINDINGS', filters: { severity: [severity] } })
  }

  return (
    <section id="section-risk-matrix" className="mb-10">
      <SectionHeading
        number={6}
        title="Risk Priority Matrix"
        subtitle="Asset risk exposure by severity — click any cell to filter findings"
      />

      <div className="bg-tv-bg-panel border border-tv-border rounded-md overflow-hidden overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-tv-bg-raised">
              <th className="px-4 py-3 border-b border-r border-tv-border text-left min-w-[180px]">
                <span className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">Asset / Severity</span>
              </th>
              {colSeverities.map(sev => (
                <th key={sev} className="px-4 py-3 border-b border-r border-tv-border last:border-r-0 text-center min-w-[100px]">
                  <span className={cn('font-mono text-[9px] font-bold uppercase tracking-widest', SEV_HEADER[sev])}>
                    {sev}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {riskMatrixRows.map((row, ri) => (
              <tr key={row.asset} className={cn('border-b border-tv-border last:border-b-0', ri % 2 === 0 ? 'bg-tv-bg-panel' : 'bg-tv-bg-deep')}>
                <td className="px-4 py-3 border-r border-tv-border">
                  <p className="text-[12px] font-medium text-tv-text-primary">{row.asset}</p>
                  <p className="text-[10px] text-tv-text-muted mt-0.5">{row.assetDetail}</p>
                </td>
                {row.cells.map((cell) => {
                  const s = SEV_STYLE[cell.severity]
                  const hasFindings = cell.count > 0
                  return (
                    <td
                      key={cell.severity}
                      onClick={() => handleCellClick(cell.severity, cell.count)}
                      className={cn(
                        'px-4 py-3 border-r border-tv-border last:border-r-0 text-center transition-all',
                        hasFindings ? `${s.bg} ${s.border} cursor-pointer hover:outline hover:outline-1 hover:outline-[#2563eb]` : 'cursor-default',
                      )}
                    >
                      <p className={cn('font-bold text-[22px] leading-none', hasFindings ? s.text : 'text-tv-text-subtle')}>
                        {cell.count}
                      </p>
                      <p className="text-[9px] text-tv-text-muted mt-0.5 uppercase">Issues</p>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-[10px] text-tv-text-muted">
        Click any non-zero cell to filter the findings table by that severity level
      </p>
    </section>
  )
}
