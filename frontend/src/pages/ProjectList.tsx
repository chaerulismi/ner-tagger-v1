import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, FolderOpen, Edit3, Trash2, Upload, FileText, X } from 'lucide-react'
import { projectAPI, documentAPI } from '../services/api'
import { Project, Document } from '../contexts/ProjectContext'

const ProjectList: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    entity_types: [] as string[]
  })
  const [newEntityType, setNewEntityType] = useState('')
  const [selectedProject, setSelectedProject] = useState<number | null>(null)
  const [uploadFile, setUploadFile] = useState<File | null>(null)

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const [projectsData, documentsData] = await Promise.all([
        projectAPI.getAll(),
        documentAPI.getAll()
      ])
      setProjects(projectsData)
      setDocuments(documentsData)
    } catch (error) {
      console.error('Error fetching projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProject = async () => {
    try {
      const project = await projectAPI.create(newProject)
      setProjects(prev => [...prev, project])
      setShowCreateModal(false)
      setNewProject({ name: '', description: '', entity_types: [] })
    } catch (error) {
      console.error('Error creating project:', error)
    }
  }

  const handleUpdateProject = async () => {
    if (!editingProject) return
    
    try {
      const updatedProject = await projectAPI.update(editingProject.id, editingProject)
      setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p))
      setEditingProject(null)
    } catch (error) {
      console.error('Error updating project:', error)
    }
  }

  const handleDeleteProject = async (projectId: number) => {
    if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return
    }
    
    try {
      await projectAPI.delete(projectId)
      setProjects(prev => prev.filter(p => p.id !== projectId))
    } catch (error) {
      console.error('Error deleting project:', error)
    }
  }

  const handleUploadDocuments = async () => {
    if (!selectedProject || !uploadFile) return
    
    try {
      await documentAPI.upload(selectedProject, uploadFile)
      await fetchProjects() // Refresh to show new documents
      setShowUploadModal(false)
      setSelectedProject(null)
      setUploadFile(null)
    } catch (error) {
      console.error('Error uploading documents:', error)
    }
  }

  const addEntityType = () => {
    if (newEntityType.trim() && !newProject.entity_types.includes(newEntityType.trim())) {
      setNewProject(prev => ({
        ...prev,
        entity_types: [...prev.entity_types, newEntityType.trim()]
      }))
      setNewEntityType('')
    }
  }

  const removeEntityType = (entityType: string) => {
    setNewProject(prev => ({
      ...prev,
      entity_types: prev.entity_types.filter(type => type !== entityType)
    }))
  }

  const getProjectStats = (projectId: number) => {
    const projectDocs = documents.filter(doc => doc.project_id === projectId)
    const total = projectDocs.length
    const pending = projectDocs.filter(doc => doc.status === 'pending').length
    const completed = projectDocs.filter(doc => doc.status === 'completed').length
    
    return { total, pending, completed }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600 mt-2">Manage your NER annotation projects</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn btn-secondary"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Documents
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </button>
        </div>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="text-center py-12">
          <FolderOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
          <p className="text-gray-500 mb-6">Get started by creating your first NER annotation project</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => {
            const stats = getProjectStats(project.id)
            return (
              <div key={project.id} className="card hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{project.name}</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      {project.description || 'No description'}
                    </p>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                      <span className="flex items-center">
                        <FileText className="w-4 h-4 mr-1" />
                        {stats.total} docs
                      </span>
                      <span className="flex items-center">
                        <div className="w-2 h-2 bg-warning-500 rounded-full mr-1"></div>
                        {stats.pending} pending
                      </span>
                      <span className="flex items-center">
                        <div className="w-2 h-2 bg-success-500 rounded-full mr-1"></div>
                        {stats.completed} completed
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      {project.entity_types.map(type => (
                        <span
                          key={type}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
                        >
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                  <Link
                    to={`/projects/${project.id}`}
                    className="btn btn-primary text-sm"
                  >
                    <FolderOpen className="w-4 h-4 mr-1" />
                    View Project
                  </Link>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setEditingProject(project)}
                      className="btn btn-secondary text-sm"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteProject(project.id)}
                      className="btn btn-danger text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Project</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  value={newProject.name}
                  onChange={(e) => setNewProject(prev => ({ ...prev, name: e.target.value }))}
                  className="input"
                  placeholder="Enter project name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                  className="input"
                  rows={3}
                  placeholder="Enter project description"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Entity Types
                </label>
                <div className="space-y-2">
                  {newProject.entity_types.map(type => (
                    <div key={type} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">{type}</span>
                      <button
                        onClick={() => removeEntityType(type)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newEntityType}
                      onChange={(e) => setNewEntityType(e.target.value)}
                      placeholder="Add entity type"
                      className="input flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && addEntityType()}
                    />
                    <button
                      onClick={addEntityType}
                      className="btn btn-primary"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateProject}
                  disabled={!newProject.name.trim()}
                  className="btn btn-primary flex-1 disabled:opacity-50"
                >
                  Create Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {editingProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Project</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  value={editingProject.name}
                  onChange={(e) => setEditingProject(prev => prev ? { ...prev, name: e.target.value } : null)}
                  className="input"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={editingProject.description || ''}
                  onChange={(e) => setEditingProject(prev => prev ? { ...prev, description: e.target.value } : null)}
                  className="input"
                  rows={3}
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setEditingProject(null)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateProject}
                  className="btn btn-primary flex-1"
                >
                  Update Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Documents Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Documents</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Project
                </label>
                <select
                  value={selectedProject || ''}
                  onChange={(e) => setSelectedProject(Number(e.target.value))}
                  className="input"
                >
                  <option value="">Choose a project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Text File (.txt)
                </label>
                <input
                  type="file"
                  accept=".txt"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="input"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Upload a .txt file. Documents should be separated by double newlines.
                </p>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUploadDocuments}
                  disabled={!selectedProject || !uploadFile}
                  className="btn btn-primary flex-1 disabled:opacity-50"
                >
                  Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProjectList
