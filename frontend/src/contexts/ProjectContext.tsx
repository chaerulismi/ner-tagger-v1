import React, { createContext, useContext, useReducer, ReactNode } from 'react'

export interface Project {
  id: number
  name: string
  description: string
  entity_types: string[]
  created_at: string
  updated_at?: string
}

export interface Document {
  id: number
  project_id: number
  content: string
  status: string
  created_at: string
  updated_at?: string
}

export interface Annotation {
  id: number
  document_id: number
  entity_type: string
  start_pos: number
  end_pos: number
  text: string
  bio_tag: string
  confidence: number
  created_at: string
  updated_at?: string
}

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  documents: Document[]
  currentDocument: Document | null
  annotations: Annotation[]
  loading: boolean
  error: string | null
}

type ProjectAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_PROJECTS'; payload: Project[] }
  | { type: 'SET_CURRENT_PROJECT'; payload: Project | null }
  | { type: 'SET_DOCUMENTS'; payload: Document[] }
  | { type: 'SET_CURRENT_DOCUMENT'; payload: Document | null }
  | { type: 'SET_ANNOTATIONS'; payload: Annotation[] }
  | { type: 'ADD_ANNOTATION'; payload: Annotation }
  | { type: 'UPDATE_ANNOTATION'; payload: Annotation }
  | { type: 'DELETE_ANNOTATION'; payload: number }
  | { type: 'CLEAR_STATE' }

const initialState: ProjectState = {
  projects: [],
  currentProject: null,
  documents: [],
  currentDocument: null,
  annotations: [],
  loading: false,
  error: null,
}

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload }
    case 'SET_PROJECTS':
      return { ...state, projects: action.payload }
    case 'SET_CURRENT_PROJECT':
      return { ...state, currentProject: action.payload }
    case 'SET_DOCUMENTS':
      return { ...state, documents: action.payload }
    case 'SET_CURRENT_DOCUMENT':
      return { ...state, currentDocument: action.payload }
    case 'SET_ANNOTATIONS':
      return { ...state, annotations: action.payload }
    case 'ADD_ANNOTATION':
      return { ...state, annotations: [...state.annotations, action.payload] }
    case 'UPDATE_ANNOTATION':
      return {
        ...state,
        annotations: state.annotations.map(ann =>
          ann.id === action.payload.id ? action.payload : ann
        ),
      }
    case 'DELETE_ANNOTATION':
      return {
        ...state,
        annotations: state.annotations.filter(ann => ann.id !== action.payload),
      }
    case 'CLEAR_STATE':
      return initialState
    default:
      return state
  }
}

interface ProjectContextType {
  state: ProjectState
  dispatch: React.Dispatch<ProjectAction>
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(projectReducer, initialState)

  return (
    <ProjectContext.Provider value={{ state, dispatch }}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider')
  }
  return context
}
