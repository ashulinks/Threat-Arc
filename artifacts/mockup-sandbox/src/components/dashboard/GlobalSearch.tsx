import { useEffect, useMemo, useState } from 'react'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { buildSearchIndex, runSearch } from '../../lib/filters'
import { cn } from '../../lib/utils'

const TYPE_ICON: Record<string, string> = {
  finding: '⊘',
  tactic: '⊞',
  technique: '⤳',
  owner: '◎',
  recommendation: '✦',
}

const TYPE_LABEL: Record<string, string> = {
  finding: 'Finding',
  tactic: 'Tactic',
  technique: 'Technique',
  owner: 'Owner',
  recommendation: 'Rec',
}

export function GlobalSearch() {
  const { searchOpen, searchQuery } = useDashboard()
  const dispatch = useDispatch()
  const [selected, setSelected] = useState(0)

  const index = useMemo(() => buildSearchIndex(), [])
  const results = useMemo(() => runSearch(index, searchQuery), [index, searchQuery])

  useEffect(() => {
    setSelected(0)
  }, [searchQuery])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        dispatch({ type: 'OPEN_SEARCH' })
      }
      if (e.key === 'Escape') dispatch({ type: 'CLOSE_SEARCH' })
      if (!searchOpen) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected(s => Math.min(s + 1, results.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected(s => Math.max(s - 1, 0))
      }
      if (e.key === 'Enter' && results[selected]) {
        handleSelect(results[selected])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searchOpen, results, selected, dispatch])

  function handleSelect(result: ReturnType<typeof runSearch>[0]) {
    dispatch({ type: 'CLOSE_SEARCH' })
    if (result.type === 'finding') {
      dispatch({ type: 'SELECT_FINDING', id: result.id })
    } else if (result.type === 'tactic') {
      dispatch({ type: 'DRILL_FINDINGS', filters: { tactic: result.id } })
    } else if (result.type === 'owner') {
      dispatch({ type: 'DRILL_FINDINGS', filters: { owner: result.id } })
    } else if (result.type === 'recommendation') {
      const el = document.getElementById('section-recommendations')
      el?.scrollIntoView({ behavior: 'smooth' })
    } else {
      const el = document.getElementById(`section-${result.section}`)
      el?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  if (!searchOpen) return null

  return (
    <div className="fixed inset-0 z-[500] flex items-start justify-center pt-[80px]">
      <div className="absolute inset-0 bg-[#050810]/80" onClick={() => dispatch({ type: 'CLOSE_SEARCH' })} />
      <div className="relative w-full max-w-[600px] mx-4 bg-[#1a2540] border border-[#243552] rounded-lg shadow-2xl overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#1c2d47]">
          <span className="text-[#4f6a96] text-[14px]">⌕</span>
          <input
            autoFocus
            type="text"
            placeholder="Search findings, owners, tactics, techniques, recommendations…"
            value={searchQuery}
            onChange={e => dispatch({ type: 'SET_SEARCH_QUERY', query: e.target.value })}
            className="flex-1 bg-transparent text-[13px] text-[#f0f4ff] placeholder:text-[#4f6a96] outline-none"
          />
          <span className="font-mono text-[9px] text-[#4f6a96] bg-[#111b2e] border border-[#1c2d47] rounded px-1 py-0.5">ESC</span>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div className="max-h-[400px] overflow-y-auto">
            {results.map((r, i) => (
              <button
                key={`${r.type}-${r.id}-${i}`}
                onClick={() => handleSelect(r)}
                onMouseEnter={() => setSelected(i)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors border-b border-[#1c2d47] last:border-0',
                  selected === i ? 'bg-[#162038]' : 'hover:bg-[#111b2e]'
                )}
              >
                <span className="text-[12px] text-[#4f6a96] w-4 flex-shrink-0">{TYPE_ICON[r.type]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] text-[#f0f4ff] truncate">{r.label}</p>
                  <p className="text-[10px] text-[#4f6a96] truncate">{r.subtitle}</p>
                </div>
                <span className="font-mono text-[9px] text-[#4f6a96] bg-[#111b2e] border border-[#1c2d47] rounded-[2px] px-1.5 py-0.5 flex-shrink-0">
                  {TYPE_LABEL[r.type]}
                </span>
              </button>
            ))}
          </div>
        )}

        {searchQuery.length >= 2 && results.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-[12px] text-[#4f6a96]">No results for "{searchQuery}"</p>
          </div>
        )}

        {searchQuery.length === 0 && (
          <div className="px-4 py-4">
            <p className="text-[10px] text-[#4f6a96] font-mono uppercase tracking-widest mb-2">Quick access</p>
            <div className="flex flex-wrap gap-1.5">
              {['Prompt Injection', 'Financial Fraud', 'RLHF', 'SendGrid', 'Security Team'].map(hint => (
                <button
                  key={hint}
                  onClick={() => dispatch({ type: 'SET_SEARCH_QUERY', query: hint })}
                  className="text-[10px] text-[#8fa3c8] bg-[#111b2e] border border-[#1c2d47] rounded-[3px] px-2 py-1 hover:border-[#243552] transition-colors"
                >
                  {hint}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
