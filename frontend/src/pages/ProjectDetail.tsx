import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { 
  ArrowLeft, FileText, Trash2, Upload, Plus, 
  CheckCircle, Clock, AlertCircle
} from 'lucide-react'
import { projectAPI, documentAPI, annotationAPI } from '../services/api'
import { Project, Document, Annotation } from '../contexts/ProjectContext'

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [project, setProject] = useState<Project | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [loading, setLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newDocument, setNewDocument] = useState({
    content: '',
    status: 'pending'
  })

  useEffect(() => {
    if (id) {
      fetchProjectData()
    }
  }, [id])

  const fetchProjectData = async () => {
    try {
      setLoading(true)
      const [projectData, documentsData] = await Promise.all([
        projectAPI.getById(parseInt(id!)),
        documentAPI.getAll(parseInt(id!))
      ])
      
      setProject(projectData)
      setDocuments(documentsData)
      
      // Fetch annotations for all documents
      const allAnnotations: Annotation[] = []
      for (const doc of documentsData) {
        const docAnnotations = await annotationAPI.getAll(doc.id)
        allAnnotations.push(...docAnnotations)
      }
      setAnnotations(allAnnotations)
    } catch (error) {
      console.error('Error fetching project data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadDocuments = async () => {
    if (!uploadFile) return
    
    try {
      await documentAPI.upload(parseInt(id!), uploadFile)
      await fetchProjectData() // Refresh data
      setShowUploadModal(false)
      setUploadFile(null)
    } catch (error) {
      console.error('Error uploading documents:', error)
    }
  }

  const handleCreateDocument = async () => {
    if (!newDocument.content.trim()) return
    
    try {
      await documentAPI.create({
        ...newDocument,
        project_id: parseInt(id!)
      })
      await fetchProjectData() // Refresh data
      setShowCreateModal(false)
      setNewDocument({ content: '', status: 'pending' })
    } catch (error) {
      console.error('Error creating document:', error)
    }
  }

  const handleDeleteDocument = async (documentId: number) => {
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      return
    }
    
    try {
      // Note: The backend should handle cascading deletes for annotations
      await documentAPI.update(documentId, { status: 'deleted' })
      await fetchProjectData() // Refresh data
    } catch (error) {
      console.error('Error deleting document:', error)
    }
  }

  const getDocumentStats = (documentId: number) => {
    const docAnnotations = annotations.filter(ann => ann.document_id === documentId)
    const totalAnnotations = docAnnotations.length
    const entityTypes = [...new Set(docAnnotations.map(ann => ann.entity_type))]
    
    return { totalAnnotations, entityTypes }
  }

  const getProjectStats = () => {
    const totalDocuments = documents.length
    const pendingDocuments = documents.filter(doc => doc.status === 'pending').length
    const completedDocuments = documents.filter(doc => doc.status === 'completed').length
    const totalAnnotations = annotations.length
    const uniqueEntityTypes = [...new Set(annotations.map(ann => ann.entity_type))]
    
    return {
      totalDocuments,
      pendingDocuments,
      completedDocuments,
      totalAnnotations,
      uniqueEntityTypes: uniqueEntityTypes.length
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-gray-500">Project not found</p>
      </div>
    )
  }

  const stats = getProjectStats()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="flex items-center space-x-4">
          <Link to="/projects" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Projects
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            <p className="text-gray-600 mt-2">{project.description || 'No description'}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {project.entity_types.map(type => (
                <span
                  key={type}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-secondary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Document
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn btn-primary"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Documents
          </button>
        </div>
      </div>

      {/* Project Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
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
              <Clock className="w-6 h-6 text-warning-600" />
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
              <CheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900">{stats.completedDocuments}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <FileText className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Annotations</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAnnotations}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <FileText className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Entity Types</p>
              <p className="text-2xl font-bold text-gray-900">{stats.uniqueEntityTypes}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Documents</h2>
          <div className="text-sm text-gray-500">
            {stats.completedDocuments} of {stats.totalDocuments} completed
          </div>
        </div>
        
        {documents.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No documents yet</p>
            <p className="text-sm text-gray-400 mb-4">Add documents manually or upload a text file</p>
            <div className="flex space-x-3 justify-center">
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-secondary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Document
              </button>
              <button
                onClick={() => setShowUploadModal(true)}
                className="btn btn-primary"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Documents
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {documents.map(document => {
              const docStats = getDocumentStats(document.id)
              return (
                <div key={document.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="font-medium text-gray-900">Document {document.id}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        document.status === 'completed' 
                          ? 'bg-success-100 text-success-800'
                          : document.status === 'in_progress'
                          ? 'bg-warning-100 text-warning-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {document.status.replace('_', ' ')}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                      {document.content.substring(0, 150)}...
                    </p>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>{docStats.totalAnnotations} annotations</span>
                      <span>{docStats.entityTypes.length} entity types</span>
                      <span>{new Date(document.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    <Link
                      to={`/projects/${project.id}/annotate/${document.id}`}
                      className="btn btn-primary text-sm"
                    >
                      {document.status === 'completed' ? 'Review' : 'Annotate'}
                    </Link>
                    
                    <button
                      onClick={() => handleDeleteDocument(document.id)}
                      className="btn btn-danger text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Upload Documents Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Documents</h3>
            
            <div className="space-y-4">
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
                  disabled={!uploadFile}
                  className="btn btn-primary flex-1 disabled:opacity-50"
                >
                  Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Document Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Document</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Content
                </label>
                <textarea
                  value={newDocument.content}
                  onChange={(e) => setNewDocument(prev => ({ ...prev, content: e.target.value }))}
                  className="input"
                  rows={8}
                  placeholder="Enter document text content..."
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateDocument}
                  disabled={!newDocument.content.trim()}
                  className="btn btn-primary flex-1 disabled:opacity-50"
                >
                  Add Document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProjectDetail
