from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import annotation_routes, project_routes
from database.database import engine
from database.models import Base

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="NER Annotation API",
    description="API for annotating Named Entity Recognition datasets with BIO format",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(annotation_routes.router, prefix="/api/v1")
app.include_router(project_routes.router, prefix="/api/v1")

@app.get("/")
async def root():
    return {"message": "NER Annotation API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
