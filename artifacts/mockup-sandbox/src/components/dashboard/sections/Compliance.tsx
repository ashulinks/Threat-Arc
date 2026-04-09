import { REPORT } from '../../../lib/data'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, FindingIdBadge, ComplianceStatusBadge } from '../Primitives'
import { cn } from '../../../lib/utils'

export function ComplianceSection() {
  const dispatch = useDispatch()
  const { compliancePosture, complianceControls, complianceGaps } = REPORT

  return (
    <section id="section-compliance" className="mb-10">
      <SectionHeading
        number={10}
        title="Compliance Mapping"
        subtitle="Indicative compliance posture — tracing 6 frameworks against findings"
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
        {/* Posture bars */}
        <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-[#111b2e] border-b border-[#1c2d47]">
            <span className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Framework Posture</span>
            <span className="ml-2 font-mono text-[8px] text-[#0891b2] bg-[#0a1020] border border-[#164e63] rounded-[2px] px-1.5 py-0.5">~ indicative</span>
          </div>
          <div className="divide-y divide-[#1c2d47]">
            {compliancePosture.map((item) => (
              <div key={item.framework} className="px-4 py-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12px] font-medium text-[#f0f4ff]">{item.framework}</span>
                  <ComplianceStatusBadge status={item.status} />
                </div>
                {item.statusDetail && (
                  <p className="text-[10px] text-[#4f6a96] mb-1.5">{item.statusDetail}</p>
                )}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-[5px] bg-[#162038]">
                    <div
                      className={cn('h-full',
                        item.completionPct < 30 ? 'bg-[#dc2626]' :
                        item.completionPct < 60 ? 'bg-[#ea580c]' :
                        item.completionPct < 80 ? 'bg-[#d97706]' : 'bg-[#16a34a]'
                      )}
                      style={{ width: `${item.completionPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#8fa3c8] w-8 text-right">{item.completionPct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Control status */}
        <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-[#111b2e] border-b border-[#1c2d47]">
            <span className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Control Status</span>
          </div>
          <div className="divide-y divide-[#1c2d47]">
            {complianceControls.map((item) => (
              <div key={item.control} className="px-4 py-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] text-[#f0f4ff]">{item.control}</span>
                  <ComplianceStatusBadge status={item.status} />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-[4px] bg-[#162038]">
                    <div
                      className={cn('h-full',
                        item.completionPct < 30 ? 'bg-[#dc2626]' :
                        item.completionPct < 60 ? 'bg-[#ea580c]' :
                        item.completionPct < 80 ? 'bg-[#d97706]' : 'bg-[#16a34a]'
                      )}
                      style={{ width: `${item.completionPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#8fa3c8] w-8 text-right">{item.completionPct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gap table */}
      {complianceGaps.length > 0 && (
        <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-[#111b2e] border-b border-[#1c2d47]">
            <span className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Compliance Gap Register</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse">
              <thead>
                <tr className="bg-[#111b2e] border-b border-[#243552]">
                  {['Finding', 'Requirement', 'Gap', 'Evidence Needed', 'Timeline', 'Sev'].map(h => (
                    <th key={h} className="px-3 py-2 text-left font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {complianceGaps.map((gap, i) => (
                  <tr
                    key={i}
                    onClick={() => dispatch({ type: 'SELECT_FINDING', id: gap.findingId })}
                    className={cn(
                      'border-b border-[#1c2d47] last:border-b-0 cursor-pointer hover:bg-[#162038] transition-colors',
                      i % 2 === 0 ? 'bg-[#0d1424]' : 'bg-[#080d1a]'
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <FindingIdBadge id={gap.findingId} />
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-[11px] text-[#8fa3c8] max-w-[140px] truncate" title={gap.complianceRequirement}>{gap.complianceRequirement}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-[11px] text-[#f0f4ff] max-w-[180px] truncate" title={gap.gapDescription}>{gap.gapDescription}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-[10px] text-[#4f6a96] max-w-[140px] truncate" title={gap.requiredEvidence}>{gap.requiredEvidence}</p>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className={cn('text-[10px] font-semibold',
                        gap.timeline.includes('0–30') ? 'text-[#ef4444]' :
                        gap.timeline.includes('30–90') ? 'text-[#f97316]' : 'text-[#f59e0b]'
                      )}>
                        {gap.timeline}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={cn('font-mono text-[9px] font-bold uppercase',
                        gap.severity === 'CRITICAL' ? 'text-[#ef4444]' :
                        gap.severity === 'HIGH' ? 'text-[#f97316]' :
                        gap.severity === 'MEDIUM' ? 'text-[#f59e0b]' : 'text-[#22c55e]'
                      )}>
                        {gap.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
