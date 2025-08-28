from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
import json
import re
from database.database import get_db
from database.models import Document, Annotation, Project
from api.schemas import (
    DocumentCreate, DocumentUpdate, Document,
    AnnotationCreate, AnnotationUpdate, Annotation,
    DocumentWithAnnotations, ExportFormat, ExportResult
)

router = APIRouter(prefix="/annotations", tags=["annotations"])

# Document routes
@router.post("/documents", response_model=Document, status_code=status.HTTP_201_CREATED)
def create_document(document: DocumentCreate, db: Session = Depends(get_db)):
    """Create a new document"""
    # Verify project exists
    project = db.query(Project).filter(Project.id == document.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_document = Document(**document.dict())
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    return db_document

@router.get("/documents", response_model=List[Document])
def get_documents(
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get documents with optional filtering"""
    query = db.query(Document)
    
    if project_id:
        query = query.filter(Document.project_id == project_id)
    if status:
        query = query.filter(Document.status == status)
    
    documents = query.offset(skip).limit(limit).all()
    return documents

@router.get("/documents/{document_id}", response_model=DocumentWithAnnotations)
def get_document_with_annotations(document_id: int, db: Session = Depends(get_db)):
    """Get a document with all its annotations and BIO format"""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    annotations = db.query(Annotation).filter(Annotation.document_id == document_id).all()
    
    # Generate BIO format
    bio_format = generate_bio_format(document.content, annotations)
    
    return DocumentWithAnnotations(
        id=document.id,
        content=document.content,
        status=document.status,
        annotations=annotations,
        bio_format=bio_format
    )

@router.put("/documents/{document_id}", response_model=Document)
def update_document(document_id: int, document: DocumentUpdate, db: Session = Depends(get_db)):
    """Update a document"""
    db_document = db.query(Document).filter(Document.id == document_id).first()
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    update_data = document.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_document, field, value)
    
    db.commit()
    db.refresh(db_document)
    return db_document

# Annotation routes
@router.post("/", response_model=Annotation, status_code=status.HTTP_201_CREATED)
def create_annotation(annotation: AnnotationCreate, db: Session = Depends(get_db)):
    """Create a new annotation"""
    # Verify document exists
    document = db.query(Document).filter(Document.id == annotation.document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Validate BIO tag
    if annotation.bio_tag not in ["B", "I", "O"]:
        raise HTTPException(status_code=400, detail="BIO tag must be B, I, or O")
    
    # Validate position
    if annotation.start_pos >= annotation.end_pos:
        raise HTTPException(status_code=400, detail="Start position must be less than end position")
    
    # Validate text matches position
    actual_text = document.content[annotation.start_pos:annotation.end_pos]
    if actual_text != annotation.text:
        raise HTTPException(status_code=400, detail="Text does not match position in document")
    
    db_annotation = Annotation(**annotation.dict())
    db.add(db_annotation)
    db.commit()
    db.refresh(db_annotation)
    return db_annotation

@router.get("/", response_model=List[Annotation])
def get_annotations(
    document_id: Optional[int] = None,
    entity_type: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get annotations with optional filtering"""
    query = db.query(Annotation)
    
    if document_id:
        query = query.filter(Annotation.document_id == document_id)
    if entity_type:
        query = query.filter(Annotation.entity_type == entity_type)
    
    annotations = query.offset(skip).limit(limit).all()
    return annotations

@router.put("/{annotation_id}", response_model=Annotation)
def update_annotation(annotation_id: int, annotation: AnnotationUpdate, db: Session = Depends(get_db)):
    """Update an annotation"""
    db_annotation = db.query(Annotation).filter(Annotation.id == annotation_id).first()
    if not db_annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")
    
    update_data = annotation.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_annotation, field, value)
    
    db.commit()
    db.refresh(db_annotation)
    return db_annotation

@router.delete("/{annotation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_annotation(annotation_id: int, db: Session = Depends(get_db)):
    """Delete an annotation"""
    db_annotation = db.query(Annotation).filter(Annotation.id == annotation_id).first()
    if not db_annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")
    
    db.delete(db_annotation)
    db.commit()
    return None

# Bulk operations
@router.post("/bulk", response_model=List[Annotation], status_code=status.HTTP_201_CREATED)
def create_bulk_annotations(annotations: List[AnnotationCreate], db: Session = Depends(get_db)):
    """Create multiple annotations at once"""
    created_annotations = []
    
    for annotation_data in annotations:
        # Validate document exists
        document = db.query(Document).filter(Document.id == annotation_data.document_id).first()
        if not document:
            raise HTTPException(status_code=404, detail=f"Document {annotation_data.document_id} not found")
        
        # Validate BIO tag
        if annotation_data.bio_tag not in ["B", "I", "O"]:
            raise HTTPException(status_code=400, detail="BIO tag must be B, I, or O")
        
        # Validate position
        if annotation_data.start_pos >= annotation_data.end_pos:
            raise HTTPException(status_code=400, detail="Start position must be less than end position")
        
        # Validate text matches position
        actual_text = document.content[annotation_data.start_pos:annotation_data.end_pos]
        if actual_text != annotation_data.text:
            raise HTTPException(status_code=400, detail="Text does not match position in document")
        
        db_annotation = Annotation(**annotation_data.dict())
        db.add(db_annotation)
        created_annotations.append(db_annotation)
    
    db.commit()
    
    # Refresh all created annotations
    for annotation in created_annotations:
        db.refresh(annotation)
    
    return created_annotations

# Export routes
@router.post("/export/{document_id}", response_model=ExportResult)
def export_document_annotations(
    document_id: int,
    export_format: ExportFormat,
    db: Session = Depends(get_db)
):
    """Export document annotations in various formats"""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    annotations = db.query(Annotation).filter(Annotation.document_id == document_id).all()
    
    if export_format.format == "json":
        data = export_to_json(document, annotations, export_format.include_metadata)
        filename = f"document_{document_id}_annotations.json"
    elif export_format.format == "conll":
        data = export_to_conll(document, annotations)
        filename = f"document_{document_id}_annotations.conll"
    elif export_format.format == "spacy":
        data = export_to_spacy(document, annotations)
        filename = f"document_{document_id}_annotations.json"
    elif export_format.format == "brat":
        data = export_to_brat(document, annotations)
        filename = f"document_{document_id}_annotations.txt"
    else:
        raise HTTPException(status_code=400, detail="Unsupported export format")
    
    return ExportResult(data=data, format=export_format.format, filename=filename)

# File upload
@router.post("/upload/{project_id}")
def upload_documents(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload a text file with documents"""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if not file.filename.endswith('.txt'):
        raise HTTPException(status_code=400, detail="Only .txt files are supported")
    
    try:
        content = file.file.read().decode('utf-8')
        # Split content by double newlines to separate documents
        documents = [doc.strip() for doc in content.split('\n\n') if doc.strip()]
        
        created_docs = []
        for doc_content in documents:
            document = Document(project_id=project_id, content=doc_content)
            db.add(document)
            created_docs.append(document)
        
        db.commit()
        
        return {"message": f"Successfully uploaded {len(created_docs)} documents"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")

# Helper functions
def generate_bio_format(content: str, annotations: List[Annotation]) -> List[dict]:
    """Generate BIO format from annotations"""
    # Sort annotations by start position
    sorted_annotations = sorted(annotations, key=lambda x: x.start_pos)
    
    bio_format = []
    current_pos = 0
    
    for annotation in sorted_annotations:
        # Add O tags for text before this annotation
        if annotation.start_pos > current_pos:
            text_before = content[current_pos:annotation.start_pos]
            if text_before.strip():
                bio_format.append({
                    "text": text_before,
                    "bio_tag": "O",
                    "entity_type": None
                })
        
        # Add the annotation
        bio_format.append({
            "text": annotation.text,
            "bio_tag": annotation.bio_tag,
            "entity_type": annotation.entity_type
        })
        
        current_pos = annotation.end_pos
    
    # Add O tag for remaining text
    if current_pos < len(content):
        remaining_text = content[current_pos:]
        if remaining_text.strip():
            bio_format.append({
                "text": remaining_text,
                "bio_tag": "O",
                "entity_type": None
            })
    
    return bio_format

def export_to_json(document: Document, annotations: List[Annotation], include_metadata: bool) -> str:
    """Export to JSON format"""
    data = {
        "document_id": document.id,
        "content": document.content,
        "annotations": [
            {
                "entity_type": ann.entity_type,
                "start_pos": ann.start_pos,
                "end_pos": ann.end_pos,
                "text": ann.text,
                "bio_tag": ann.bio_tag,
                "confidence": ann.confidence
            }
            for ann in annotations
        ]
    }
    
    if include_metadata:
        data.update({
            "status": document.status,
            "created_at": document.created_at.isoformat() if document.created_at else None,
            "updated_at": document.updated_at.isoformat() if document.updated_at else None
        })
    
    return json.dumps(data, indent=2)

def export_to_conll(document: Document, annotations: List[Annotation]) -> str:
    """Export to CoNLL format"""
    # Sort annotations by start position
    sorted_annotations = sorted(annotations, key=lambda x: x.start_pos)
    
    lines = []
    current_pos = 0
    
    for annotation in sorted_annotations:
        # Add O tags for text before this annotation
        if annotation.start_pos > current_pos:
            text_before = document.content[current_pos:annotation.start_pos]
            for char in text_before:
                if char.strip():
                    lines.append(f"{char}\tO")
        
        # Add the annotation
        text = annotation.text
        for i, char in enumerate(text):
            if i == 0:
                bio_tag = annotation.bio_tag
            else:
                bio_tag = "I" if annotation.bio_tag == "B" else "I"
            
            lines.append(f"{char}\t{bio_tag}-{annotation.entity_type}")
        
        current_pos = annotation.end_pos
    
    # Add O tags for remaining text
    if current_pos < len(document.content):
        remaining_text = document.content[current_pos:]
        for char in remaining_text:
            if char.strip():
                lines.append(f"{char}\tO")
    
    return "\n".join(lines)

def export_to_spacy(document: Document, annotations: List[Annotation]) -> str:
    """Export to spaCy format"""
    data = {
        "text": document.content,
        "entities": [
            {
                "start": ann.start_pos,
                "end": ann.end_pos,
                "label": ann.entity_type
            }
            for ann in annotations
        ]
    }
    
    return json.dumps(data, indent=2)

def export_to_brat(document: Document, annotations: List[Annotation]) -> str:
    """Export to Brat format"""
    lines = []
    
    for i, annotation in enumerate(annotations):
        # Brat format: T1	PERSON 0 5	John
        lines.append(f"T{i+1}\t{annotation.entity_type}\t{annotation.start_pos}\t{annotation.end_pos}\t{annotation.text}")
    
    return "\n".join(lines)
