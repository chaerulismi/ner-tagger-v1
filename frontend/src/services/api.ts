import axios from 'axios'
import { Project, Document, Annotation } from '../contexts/ProjectContext'

// Get API URL from environment or use default
const getApiUrl = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL
  }
  return 'http://localhost:8000/api/v1'
}

const API_BASE_URL = getApiUrl()

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Project API calls
export const projectAPI = {
  getAll: async (): Promise<Project[]> => {
    const response = await api.get('/projects/')
    return response.data
  },

  getById: async (id: number): Promise<Project> => {
    const response = await api.get(`/projects/${id}`)
    return response.data
  },

  create: async (project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project> => {
    const response = await api.post('/projects/', project)
    return response.data
  },

  update: async (id: number, project: Partial<Project>): Promise<Project> => {
    const response = await api.put(`/projects/${id}`, project)
    return response.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/projects/${id}`)
  },
}

// Document API calls
export const documentAPI = {
  getAll: async (projectId?: number, status?: string): Promise<Document[]> => {
    const params = new URLSearchParams()
    if (projectId) params.append('project_id', projectId.toString())
    if (status) params.append('status', status)
    
    const response = await api.get(`/annotations/documents/?${params.toString()}`)
    return response.data
  },

  getById: async (id: number): Promise<Document> => {
    const response = await api.get(`/annotations/documents/${id}`)
    return response.data
  },

  create: async (document: Omit<Document, 'id' | 'created_at' | 'updated_at'>): Promise<Document> => {
    const response = await api.post('/annotations/documents', document)
    return response.data
  },

  update: async (id: number, document: Partial<Document>): Promise<Document> => {
    const response = await api.put(`/annotations/documents/${id}`, document)
    return response.data
  },

  upload: async (projectId: number, file: File): Promise<{ message: string }> => {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await api.post(`/annotations/upload/${projectId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
}

// Annotation API calls
export const annotationAPI = {
  getAll: async (documentId?: number, entityType?: string): Promise<Annotation[]> => {
    const params = new URLSearchParams()
    if (documentId) params.append('document_id', documentId.toString())
    if (entityType) params.append('entity_type', entityType)
    
    const response = await api.get(`/annotations/?${params.toString()}`)
    return response.data
  },

  create: async (annotation: Omit<Annotation, 'id' | 'created_at' | 'updated_at'>): Promise<Annotation> => {
    const response = await api.post('/annotations/', annotation)
    return response.data
  },

  update: async (id: number, annotation: Partial<Annotation>): Promise<Annotation> => {
    const response = await api.put(`/annotations/${id}`, annotation)
    return response.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/annotations/${id}`)
  },

  createBulk: async (annotations: Omit<Annotation, 'id' | 'created_at' | 'updated_at'>[]): Promise<Annotation[]> => {
    const response = await api.post('/annotations/bulk', annotations)
    return response.data
  },

  export: async (documentId: number, format: string, includeMetadata: boolean = true): Promise<{ data: string; filename: string }> => {
    const response = await api.post(`/annotations/export/${documentId}`, {
      format,
      include_metadata: includeMetadata,
    })
    return response.data
  },
}

export default api
