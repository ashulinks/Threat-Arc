import type { Finding, FindingFilters, SortField, SortDirection, Severity } from '../types'
import { SEVERITY_ORDER } from './severity'
import { REPORT } from './data'

export function applyFindingFilters(findings: Finding[], filters: FindingFilters): Finding[] {
  let result = [...findings]

  if (filters.severity.length > 0) {
    result = result.filter(f => filters.severity.includes(f.severity))
  }
  if (filters.tactic) {
    result = result.filter(f => f.tactic === filters.tactic)
  }
  if (filters.owner) {
    result = result.filter(f => f.owner === filters.owner)
  }
  if (filters.priority.length > 0) {
    result = result.filter(f => filters.priority.includes(f.priority))
  }
  if (filters.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(f =>
      f.id.toLowerCase().includes(q) ||
      f.title.toLowerCase().includes(q) ||
      f.tactic.toLowerCase().includes(q) ||
      f.technique.toLowerCase().includes(q) ||
      f.owner.toLowerCase().includes(q)
    )
  }

  return result
}

export function sortFindings(findings: Finding[], sort: { field: SortField; direction: SortDirection }): Finding[] {
  const dir = sort.direction === 'asc' ? 1 : -1
  return [...findings].sort((a, b) => {
    switch (sort.field) {
      case 'id': return dir * a.id.localeCompare(b.id)
      case 'title': return dir * a.title.localeCompare(b.title)
      case 'tactic': return dir * a.tactic.localeCompare(b.tactic)
      case 'technique': return dir * a.technique.localeCompare(b.technique)
      case 'severity': return dir * (SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity])
      case 'score': return dir * (b.score - a.score)
      case 'owner': return dir * a.owner.localeCompare(b.owner)
      case 'timeline': return dir * a.timeline.localeCompare(b.timeline)
      default: return 0
    }
  })
}

export interface SearchResult {
  type: 'finding' | 'tactic' | 'technique' | 'owner' | 'recommendation'
  id: string
  label: string
  subtitle: string
  section: string
}

export function buildSearchIndex(): SearchResult[] {
  const results: SearchResult[] = []

  REPORT.findings.forEach(f => {
    results.push({ type: 'finding', id: f.id, label: f.title, subtitle: `${f.id} · ${f.severity} · ${f.tactic}`, section: 'findings' })
  })

  const tactics = [...new Set(REPORT.findings.map(f => f.tactic))]
  tactics.forEach(t => {
    const count = REPORT.findings.filter(f => f.tactic === t).length
    results.push({ type: 'tactic', id: t, label: t, subtitle: `${count} findings`, section: 'mitre' })
  })

  const techniques = [...new Set(REPORT.findings.map(f => f.technique))]
  techniques.forEach(t => {
    results.push({ type: 'technique', id: t, label: t, subtitle: 'MITRE Technique', section: 'mitre' })
  })

  const owners = [...new Set(REPORT.findings.map(f => f.owner))]
  owners.forEach(o => {
    const count = REPORT.findings.filter(f => f.owner === o).length
    results.push({ type: 'owner', id: o, label: o, subtitle: `${count} findings`, section: 'findings' })
  })

  REPORT.recommendations.forEach(r => {
    results.push({ type: 'recommendation', id: r.id, label: r.title, subtitle: `${r.priority} · ${r.timeline}`, section: 'recommendations' })
  })

  return results
}

export function runSearch(index: SearchResult[], query: string): SearchResult[] {
  if (!query || query.length < 2) return []
  const q = query.toLowerCase()
  return index.filter(r =>
    r.label.toLowerCase().includes(q) ||
    r.subtitle.toLowerCase().includes(q) ||
    r.id.toLowerCase().includes(q)
  ).slice(0, 12)
}

export function filterFindingsByDomain(domainId: string): Finding[] {
  const domain = REPORT.aiRiskDomains.find(d => d.id === domainId)
  if (!domain) return []
  const ids = domain.items.flatMap(i => i.linkedFindingId ? [i.linkedFindingId] : [])
  return REPORT.findings.filter(f => ids.includes(f.id))
}

export function filterFindingsByTechniqueId(techniqueId: string): Finding[] {
  return REPORT.findings.filter(f => f.technique.includes(techniqueId))
}

export function filterFindingsByTactic(tactic: string): Finding[] {
  return REPORT.findings.filter(f => f.tactic === tactic)
}

export function filterFindingsByMatrix(asset: string, severity: Severity): Finding[] {
  const lower = asset.toLowerCase()
  return REPORT.findings.filter(f =>
    f.severity === severity &&
    (f.owner.toLowerCase().includes(lower) ||
     f.businessImpact.toLowerCase().includes(lower) ||
     f.title.toLowerCase().includes(lower))
  )
}
