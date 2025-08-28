import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, FolderOpen, FileText, Tag, TrendingUp } from 'lucide-react'
import { projectAPI, documentAPI } from '../services/api'
import { Project, Document } from '../contexts/ProjectContext'

const Dashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalDocuments: 0,
    pendingDocuments: 0,
    completedDocuments: 0,
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectsData, documentsData] = await Promise.all([
          projectAPI.getAll(),
          documentAPI.getAll(),
        ])
        
        setProjects(projectsData)
        setDocuments(documentsData)
        
        const pending = documentsData.filter(doc => doc.status === 'pending').length
        const completed = documentsData.filter(doc => doc.status === 'completed').length
        
        setStats({
          totalProjects: projectsData.length,
          totalDocuments: documentsData.length,
          pendingDocuments: pending,
          completedDocuments: completed,
        })
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome to your NER annotation workspace</p>
        </div>
        <Link
          to="/projects"
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>New Project</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-primary-100 rounded-lg">
              <FolderOpen className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Projects</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalProjects}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Documents</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalDocuments}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-warning-100 rounded-lg">
              <Tag className="w-6 h-6 text-warning-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingDocuments}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-success-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900">{stats.completedDocuments}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Projects */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Recent Projects</h2>
          <Link to="/projects" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
            View all
          </Link>
        </div>
        
        {projects.length === 0 ? (
          <div className="text-center py-8">
            <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No projects yet</p>
            <Link to="/projects" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Create your first project
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {projects.slice(0, 5).map((project) => (
              <div key={project.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h3 className="font-medium text-gray-900">{project.name}</h3>
                  <p className="text-sm text-gray-600">{project.description || 'No description'}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {project.entity_types.length} entity types
                  </p>
                </div>
                <Link
                  to={`/projects/${project.id}`}
                  className="btn btn-secondary text-sm"
                >
                  View Project
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Documents */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Recent Documents</h2>
          <Link to="/projects" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
            View all
          </Link>
        </div>
        
        {documents.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No documents yet</p>
            <p className="text-sm text-gray-400">Upload documents to your projects to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {documents.slice(0, 5).map((document) => (
              <div key={document.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 truncate">
                    {document.content.substring(0, 100)}...
                  </p>
                  <div className="flex items-center space-x-4 mt-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      document.status === 'completed' 
                        ? 'bg-success-100 text-success-800'
                        : document.status === 'in_progress'
                        ? 'bg-warning-100 text-warning-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {document.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(document.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <Link
                  to={`/projects/${document.project_id}/annotate/${document.id}`}
                  className="btn btn-primary text-sm ml-4"
                >
                  Annotate
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
