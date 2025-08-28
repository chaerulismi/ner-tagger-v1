from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

# Project schemas
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    entity_types: List[str] = []

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(ProjectBase):
    name: Optional[str] = None
    entity_types: Optional[List[str]] = None

class Project(ProjectBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Document schemas
class DocumentBase(BaseModel):
    content: str
    status: str = "pending"

class DocumentCreate(DocumentBase):
    project_id: int

class DocumentUpdate(DocumentBase):
    content: Optional[str] = None
    status: Optional[str] = None

class Document(DocumentBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Annotation schemas
class AnnotationBase(BaseModel):
    entity_type: str
    start_pos: int
    end_pos: int
    text: str
    bio_tag: str
    confidence: int = 100

class AnnotationCreate(AnnotationBase):
    document_id: int

class AnnotationUpdate(AnnotationBase):
    entity_type: Optional[str] = None
    start_pos: Optional[int] = None
    end_pos: Optional[int] = None
    text: Optional[str] = None
    bio_tag: Optional[str] = None
    confidence: Optional[int] = None

class Annotation(AnnotationBase):
    id: int
    document_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# BIO format schemas
class BIOAnnotation(BaseModel):
    text: str
    bio_tag: str
    entity_type: Optional[str] = None

class DocumentWithAnnotations(BaseModel):
    id: int
    content: str
    status: str
    annotations: List[Annotation]
    bio_format: List[BIOAnnotation]
    
    class Config:
        from_attributes = True

# Export schemas
class ExportFormat(BaseModel):
    format: str  # "json", "conll", "spacy", "brat"
    include_metadata: bool = True

class ExportResult(BaseModel):
    data: str
    format: str
    filename: str
