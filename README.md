# NER Annotation Tool

A comprehensive web application for annotating Named Entity Recognition (NER) datasets with BIO (Beginning-Inside-Outside) output format. This tool supports all possible NER tagging scenarios and provides a modern, intuitive interface for data annotation.

## Features

### 🏷️ **Comprehensive NER Tagging**
- **BIO Format Support**: Full Beginning-Inside-Outside tagging system
- **Entity Type Management**: Customizable entity types for each project
- **Text Selection**: Click and drag to select text for annotation
- **Bulk Operations**: Create multiple annotations at once
- **Validation**: Ensures proper BIO tag sequences and text positioning

### 📊 **Project Management**
- **Multiple Projects**: Organize annotations by project
- **Document Management**: Upload text files or create documents manually
- **Progress Tracking**: Monitor annotation progress and completion status
- **Statistics Dashboard**: View project metrics and annotation counts

### 🔄 **Export & Import**
- **Multiple Formats**: Export to JSON, CoNLL, spaCy, and Brat formats
- **File Upload**: Support for .txt files with document separation
- **Bulk Operations**: Handle large datasets efficiently

### 🎨 **Modern UI/UX**
- **Responsive Design**: Works on desktop and mobile devices
- **Real-time Preview**: See BIO format output as you annotate
- **Keyboard Shortcuts**: Efficient annotation workflow
- **Dark Mode**: Comfortable viewing in any lighting condition

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (React + TS)  │◄──►│   (FastAPI)     │◄──►│   (SQLite)      │
│                 │    │                 │    │                 │
│ • Dashboard     │    │ • REST API      │    │ • Projects      │
│ • Annotation    │    │ • BIO Generation│    │ • Documents     │
│ • Project Mgmt  │    │ • Export/Import │    │ • Annotations   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ner-tagger-v1
   ```

2. **Build and run with Docker Compose**
   ```bash
   # Production build
   docker-compose up --build
   
   # Development mode
   docker-compose -f docker-compose.dev.yml up --build
   ```

3. **Access the application**
   - Frontend: http://localhost:3000 (dev) or http://localhost (prod)
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

### Manual Setup

#### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Usage Guide

### 1. Create a Project
- Navigate to Projects → New Project
- Define entity types (e.g., PERSON, ORGANIZATION, LOCATION)
- Add project description

### 2. Upload Documents
- Use the upload feature to add .txt files
- Documents should be separated by double newlines
- Or create documents manually with the "Add Document" feature

### 3. Annotate Text
- Open a document in the annotation editor
- Select text by clicking and dragging
- Choose entity type and BIO tag:
  - **B**: Beginning of entity
  - **I**: Inside/continuation of entity
  - **O**: Outside/not part of any entity
- Save annotations

### 4. Export Results
- Choose from multiple export formats:
  - **JSON**: Full annotation data with metadata
  - **CoNLL**: Standard NLP format
  - **spaCy**: Compatible with spaCy training
  - **Brat**: Brat annotation format

## API Endpoints

### Projects
- `GET /api/v1/projects/` - List all projects
- `POST /api/v1/projects/` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Documents
- `GET /api/v1/annotations/documents/` - List documents
- `POST /api/v1/annotations/documents` - Create document
- `GET /api/v1/annotations/documents/{id}` - Get document with annotations
- `POST /api/v1/annotations/upload/{project_id}` - Upload text file

### Annotations
- `GET /api/v1/annotations/` - List annotations
- `POST /api/v1/annotations/` - Create annotation
- `POST /api/v1/annotations/bulk` - Create multiple annotations
- `PUT /api/v1/annotations/{id}` - Update annotation
- `DELETE /api/v1/annotations/{id}` - Delete annotation
- `POST /api/v1/annotations/export/{document_id}` - Export annotations

## Database Schema

### Projects
- `id`: Primary key
- `name`: Project name
- `description`: Project description
- `entity_types`: JSON array of entity types
- `created_at`, `updated_at`: Timestamps

### Documents
- `id`: Primary key
- `project_id`: Foreign key to projects
- `content`: Document text content
- `status`: pending/in_progress/completed
- `created_at`, `updated_at`: Timestamps

### Annotations
- `id`: Primary key
- `document_id`: Foreign key to documents
- `entity_type`: Type of entity (PERSON, ORG, etc.)
- `start_pos`, `end_pos`: Character positions in document
- `text`: Annotated text
- `bio_tag`: B, I, or O
- `confidence`: Annotation confidence (0-100)
- `created_at`, `updated_at`: Timestamps

## Development

### Project Structure
```
ner-tagger-v1/
├── backend/                 # FastAPI backend
│   ├── api/                # API routes and schemas
│   ├── database/           # Database models and connection
│   ├── main.py            # FastAPI application entry point
│   └── requirements.txt   # Python dependencies
├── frontend/               # React frontend
│   ├── src/               # Source code
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service layer
│   │   └── contexts/      # React context providers
│   ├── package.json       # Node.js dependencies
│   └── tailwind.config.js # Tailwind CSS configuration
├── docker-compose.yml      # Production Docker setup
├── docker-compose.dev.yml  # Development Docker setup
├── Dockerfile             # Production Docker image
└── nginx.conf             # Nginx configuration
```

### Development Commands
```bash
# Backend development
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Frontend development
cd frontend
npm run dev

# Run tests
cd backend && python -m pytest
cd frontend && npm test

# Build production
cd frontend && npm run build
```

## Docker Commands

### Production
```bash
# Build and run
docker-compose up --build

# Run in background
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f
```

### Development
```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up --build

# Rebuild specific service
docker-compose -f docker-compose.dev.yml build frontend-dev

# Access container shell
docker-compose -f docker-compose.dev.yml exec backend-dev bash
```

## Configuration

### Environment Variables
- `DATABASE_URL`: Database connection string (default: SQLite)
- `ENVIRONMENT`: Environment mode (development/production)
- `VITE_API_URL`: Frontend API base URL

### Database Options
- **SQLite** (default): File-based database for development
- **PostgreSQL**: Production database (update DATABASE_URL)
- **MySQL**: Alternative production database

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/docs` endpoint
- Review the code examples in the README

## Roadmap

- [ ] User authentication and authorization
- [ ] Collaborative annotation features
- [ ] Advanced export formats (XML, CSV)
- [ ] Annotation quality metrics
- [ ] Machine learning model integration
- [ ] Real-time collaboration
- [ ] Mobile app version
- [ ] Advanced search and filtering
- [ ] Annotation templates
- [ ] Integration with popular NLP frameworks
