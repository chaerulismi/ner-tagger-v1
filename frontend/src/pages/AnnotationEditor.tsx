import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Download, ArrowLeft, Plus, Trash2, 
  CheckCircle, AlertCircle, Info
} from 'lucide-react'
import { documentAPI, annotationAPI } from '../services/api'
import { Document, Annotation } from '../contexts/ProjectContext'

interface BIOAnnotation {
  text: string
  bio_tag: string
  entity_type: string | null
}

const AnnotationEditor: React.FC = () => {
  const { id: projectId, documentId } = useParams<{ id: string; documentId: string }>()
  const navigate = useNavigate()
  const textRef = useRef<HTMLDivElement>(null)
  
  const [document, setDocument] = useState<Document | null>(null)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedText, setSelectedText] = useState('')
  const [selectionStart, setSelectionStart] = useState(0)
  const [selectionEnd, setSelectionEnd] = useState(0)
  const [showAnnotationForm, setShowAnnotationForm] = useState(false)
  const [entityTypes, setEntityTypes] = useState<string[]>([])
  const [newEntityType, setNewEntityType] = useState('')
  const [bioFormat, setBioFormat] = useState<BIOAnnotation[]>([])
  const [exportFormat, setExportFormat] = useState('json')
  const [showExportModal, setShowExportModal] = useState(false)

  useEffect(() => {
    if (projectId && documentId) {
      fetchDocumentAndAnnotations()
    }
  }, [projectId, documentId])

  useEffect(() => {
    if (document && annotations.length > 0) {
      generateBIOFormat()
    }
  }, [document, annotations])

  const fetchDocumentAndAnnotations = async () => {
    try {
      setLoading(true)
      const [docData, annData] = await Promise.all([
        documentAPI.getById(parseInt(documentId!)),
        annotationAPI.getAll(parseInt(documentId!))
      ])
      
      setDocument(docData)
      setAnnotations(annData)
      
      // Extract entity types from existing annotations
      const types = [...new Set(annData.map(ann => ann.entity_type))]
      setEntityTypes(types)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateBIOFormat = () => {
    if (!document) return

    const sortedAnnotations = [...annotations].sort((a, b) => a.start_pos - b.start_pos)
    const bio: BIOAnnotation[] = []
    let currentPos = 0

    for (const annotation of sortedAnnotations) {
      // Add O tags for text before this annotation
      if (annotation.start_pos > currentPos) {
        const textBefore = document.content.substring(currentPos, annotation.start_pos)
        if (textBefore.trim()) {
          bio.push({
            text: textBefore,
            bio_tag: 'O',
            entity_type: null
          })
        }
      }

      // Add the annotation
      bio.push({
        text: annotation.text,
        bio_tag: annotation.bio_tag,
        entity_type: annotation.entity_type
      })

      currentPos = annotation.end_pos
    }

    // Add O tag for remaining text
    if (currentPos < document.content.length) {
      const remainingText = document.content.substring(currentPos)
      if (remainingText.trim()) {
        bio.push({
          text: remainingText,
          bio_tag: 'O',
          entity_type: null
        })
      }
    }

    setBioFormat(bio)
  }

  const handleTextSelection = () => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    const text = selection.toString().trim()
    
    if (text.length > 0) {
      setSelectedText(text)
      setSelectionStart(range.startOffset)
      setSelectionEnd(range.endOffset)
      setShowAnnotationForm(true)
    }
  }

  const handleCreateAnnotation = async (entityType: string, bioTag: string) => {
    if (!document || !selectedText) return

    try {
      const annotation: Omit<Annotation, 'id' | 'created_at' | 'updated_at'> = {
        document_id: document.id,
        entity_type: entityType,
        start_pos: selectionStart,
        end_pos: selectionEnd,
        text: selectedText,
        bio_tag: bioTag,
        confidence: 100
      }

      const newAnnotation = await annotationAPI.create(annotation)
      setAnnotations(prev => [...prev, newAnnotation])
      
      // Add entity type if it's new
      if (!entityTypes.includes(entityType)) {
        setEntityTypes(prev => [...prev, entityType])
      }

      // Clear selection
      setSelectedText('')
      setShowAnnotationForm(false)
      window.getSelection()?.removeAllRanges()
    } catch (error) {
      console.error('Error creating annotation:', error)
    }
  }

  const handleDeleteAnnotation = async (annotationId: number) => {
    try {
      await annotationAPI.delete(annotationId)
      setAnnotations(prev => prev.filter(ann => ann.id !== annotationId))
    } catch (error) {
      console.error('Error deleting annotation:', error)
    }
  }

  const handleExport = async () => {
    if (!document) return

    try {
      const result = await annotationAPI.export(document.id, exportFormat, true)
      
      // Create and download file
      const blob = new Blob([result.data], { type: 'text/plain' })
      const url = window.URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = result.filename
      a.click()
      window.URL.revokeObjectURL(url)
      
      setShowExportModal(false)
    } catch (error) {
      console.error('Error exporting:', error)
    }
  }

  const addEntityType = () => {
    if (newEntityType.trim() && !entityTypes.includes(newEntityType.trim())) {
      setEntityTypes(prev => [...prev, newEntityType.trim()])
      setNewEntityType('')
    }
  }

  const removeEntityType = (entityType: string) => {
    setEntityTypes(prev => prev.filter(type => type !== entityType))
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!document) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-gray-500">Document not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="btn btn-secondary"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Project
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Annotation Editor</h1>
            <p className="text-gray-600">Document ID: {document.id}</p>
          </div>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setShowExportModal(true)}
            className="btn btn-secondary"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </button>
          <button
            onClick={() => {
              // Update document status to completed
              documentAPI.update(document.id, { status: 'completed' })
              setDocument(prev => prev ? { ...prev, status: 'completed' } : null)
            }}
            className="btn btn-success"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Mark Complete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Entity Types Panel */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Entity Types</h3>
          
          <div className="space-y-3">
            {entityTypes.map(entityType => (
              <div key={entityType} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-700">{entityType}</span>
                <button
                  onClick={() => removeEntityType(entityType)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            
            <div className="flex space-x-2">
              <input
                type="text"
                value={newEntityType}
                onChange={(e) => setNewEntityType(e.target.value)}
                placeholder="New entity type"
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

        {/* Text Editor */}
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Document Text</h3>
            
            <div
              ref={textRef}
              className="min-h-[400px] p-4 border border-gray-300 rounded-lg bg-white text-gray-900 leading-relaxed cursor-text"
              contentEditable
              onMouseUp={handleTextSelection}
              onKeyUp={handleTextSelection}
              suppressContentEditableWarning
            >
              {document.content}
            </div>

            <div className="mt-4 text-sm text-gray-600">
              <Info className="w-4 h-4 inline mr-2" />
              Select text to create annotations. Use B (Beginning), I (Inside), or O (Outside) tags.
            </div>
          </div>
        </div>
      </div>

      {/* Annotations List */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Annotations</h3>
        
        {annotations.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No annotations yet. Select text above to create annotations.</p>
        ) : (
          <div className="space-y-3">
            {annotations.map(annotation => (
              <div key={annotation.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      annotation.bio_tag === 'B' ? 'bg-blue-100 text-blue-800' :
                      annotation.bio_tag === 'I' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {annotation.bio_tag}
                    </span>
                    <span className="font-medium text-gray-900">{annotation.entity_type}</span>
                    <span className="text-sm text-gray-600">({annotation.confidence}%)</span>
                  </div>
                  <p className="text-sm text-gray-700 mt-1">"{annotation.text}"</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Position: {annotation.start_pos}-{annotation.end_pos}
                  </p>
                </div>
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleDeleteAnnotation(annotation.id)}
                    className="btn btn-danger text-sm"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BIO Format Display */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">BIO Format Preview</h3>
        
        <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm overflow-x-auto">
          {bioFormat.map((item, index) => (
            <span
              key={index}
              className={`${
                item.bio_tag === 'O' ? 'text-gray-400' :
                item.bio_tag === 'B' ? 'text-blue-400' :
                'text-green-400'
              }`}
            >
              {item.text}
            </span>
          ))}
        </div>
      </div>

      {/* Annotation Form Modal */}
      {showAnnotationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Annotation</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Selected Text
                </label>
                <p className="p-3 bg-gray-100 rounded-lg text-gray-900">{selectedText}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Entity Type
                </label>
                <select className="input" id="entityTypeSelect">
                  {entityTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  BIO Tag
                </label>
                <select className="input" id="bioTagSelect">
                  <option value="B">B (Beginning)</option>
                  <option value="I">I (Inside)</option>
                  <option value="O">O (Outside)</option>
                </select>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowAnnotationForm(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const entityTypeSelect = window.document.getElementById('entityTypeSelect') as HTMLSelectElement
                    const bioTagSelect = window.document.getElementById('bioTagSelect') as HTMLSelectElement
                    if (entityTypeSelect && bioTagSelect) {
                      handleCreateAnnotation(entityTypeSelect.value, bioTagSelect.value)
                    }
                  }}
                  className="btn btn-primary flex-1"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Annotations</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format
                </label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="input"
                >
                  <option value="json">JSON</option>
                  <option value="conll">CoNLL</option>
                  <option value="spacy">spaCy</option>
                  <option value="brat">Brat</option>
                </select>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExport}
                  className="btn btn-primary flex-1"
                >
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AnnotationEditor
