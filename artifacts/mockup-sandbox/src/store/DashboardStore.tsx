import { createContext, useContext, useReducer, type ReactNode } from 'react'
import type { DashboardState, FindingFilters, SortField, SortDirection, Priority, Severity, ActionPlanItem } from '../types'

const DEFAULT_FILTERS: FindingFilters = {
  severity: [],
  tactic: '',
  owner: '',
  priority: [],
  search: '',
}

const INITIAL_STATE: DashboardState = {
  mode: 'analyst',
  activeSection: 'overview',
  searchOpen: false,
  searchQuery: '',
  selectedFindingId: null,
  activeNodeId: null,
  activeAttackPathTab: '',
  activeRecTab: 'P0',
  findingFilters: DEFAULT_FILTERS,
  findingSort: { field: 'score', direction: 'desc' },
  mitreFilter: [],
  matrixSelection: null,
  actionPlan: {},
  actionPlanPanelOpen: false,
}

type Action =
  | { type: 'SET_MODE'; mode: 'executive' | 'analyst' }
  | { type: 'SET_ACTIVE_SECTION'; section: string }
  | { type: 'OPEN_SEARCH' }
  | { type: 'CLOSE_SEARCH' }
  | { type: 'SET_SEARCH_QUERY'; query: string }
  | { type: 'SELECT_FINDING'; id: string | null }
  | { type: 'SELECT_NODE'; id: string | null }
  | { type: 'SET_ATTACK_PATH_TAB'; tabId: string }
  | { type: 'SET_REC_TAB'; priority: Priority }
  | { type: 'SET_FINDING_FILTERS'; filters: Partial<FindingFilters> }
  | { type: 'CLEAR_FINDING_FILTERS' }
  | { type: 'SET_FINDING_SORT'; field: SortField; direction: SortDirection }
  | { type: 'SET_MITRE_FILTER'; ids: string[] }
  | { type: 'SET_MATRIX_SELECTION'; sel: { asset: string; severity: Severity } | null }
  | { type: 'TOGGLE_ACTION_PLAN'; findingId: string }
  | { type: 'UPDATE_ACTION_PLAN'; findingId: string; patch: Partial<ActionPlanItem> }
  | { type: 'CLEAR_ACTION_PLAN' }
  | { type: 'OPEN_ACTION_PLAN_PANEL' }
  | { type: 'CLOSE_ACTION_PLAN_PANEL' }
  | { type: 'TOGGLE_ACTION_PLAN_PANEL' }
  | { type: 'DRILL_FINDINGS'; filters: Partial<FindingFilters> }
  | { type: 'NAV_TO_FINDING'; findingId: string }

function reducer(state: DashboardState, action: Action): DashboardState {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.mode }
    case 'SET_ACTIVE_SECTION':
      return { ...state, activeSection: action.section }
    case 'OPEN_SEARCH':
      return { ...state, searchOpen: true }
    case 'CLOSE_SEARCH':
      return { ...state, searchOpen: false, searchQuery: '' }
    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.query }
    case 'SELECT_FINDING':
      return { ...state, selectedFindingId: action.id }
    case 'SELECT_NODE':
      return { ...state, activeNodeId: action.id }
    case 'SET_ATTACK_PATH_TAB':
      return { ...state, activeAttackPathTab: action.tabId }
    case 'SET_REC_TAB':
      return { ...state, activeRecTab: action.priority }
    case 'SET_FINDING_FILTERS':
      return { ...state, findingFilters: { ...state.findingFilters, ...action.filters } }
    case 'CLEAR_FINDING_FILTERS':
      return { ...state, findingFilters: DEFAULT_FILTERS }
    case 'SET_FINDING_SORT':
      return { ...state, findingSort: { field: action.field, direction: action.direction } }
    case 'SET_MITRE_FILTER':
      return { ...state, mitreFilter: action.ids }
    case 'SET_MATRIX_SELECTION':
      return { ...state, matrixSelection: action.sel }
    case 'TOGGLE_ACTION_PLAN': {
      const next = { ...state.actionPlan }
      if (next[action.findingId]) {
        delete next[action.findingId]
      } else {
        next[action.findingId] = {
          findingId: action.findingId,
          assignee: '',
          dueDate: '',
          status: 'Open',
          notes: '',
        }
      }
      return { ...state, actionPlan: next }
    }
    case 'UPDATE_ACTION_PLAN': {
      const item = state.actionPlan[action.findingId]
      if (!item) return state
      return {
        ...state,
        actionPlan: {
          ...state.actionPlan,
          [action.findingId]: { ...item, ...action.patch },
        },
      }
    }
    case 'CLEAR_ACTION_PLAN':
      return { ...state, actionPlan: {} }
    case 'OPEN_ACTION_PLAN_PANEL':
      return { ...state, actionPlanPanelOpen: true }
    case 'CLOSE_ACTION_PLAN_PANEL':
      return { ...state, actionPlanPanelOpen: false }
    case 'TOGGLE_ACTION_PLAN_PANEL':
      return { ...state, actionPlanPanelOpen: !state.actionPlanPanelOpen }
    case 'DRILL_FINDINGS':
      return {
        ...state,
        activeSection: 'findings',
        findingFilters: { ...DEFAULT_FILTERS, ...action.filters },
      }
    case 'NAV_TO_FINDING':
      return { ...state, selectedFindingId: action.findingId }
    default:
      return state
  }
}

const StateCtx = createContext<DashboardState>(INITIAL_STATE)
const DispatchCtx = createContext<React.Dispatch<Action>>(() => {})

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE)
  return (
    <StateCtx.Provider value={state}>
      <DispatchCtx.Provider value={dispatch}>
        {children}
      </DispatchCtx.Provider>
    </StateCtx.Provider>
  )
}

export function useDashboard() {
  return useContext(StateCtx)
}

export function useDispatch() {
  return useContext(DispatchCtx)
}
