#!/bin/bash

# Set Python path to include the backend directory
export PYTHONPATH="/app/backend:$PYTHONPATH"

# Start the backend API server
echo "Starting NER Annotation Backend..."
cd /app/backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 &

# Wait for backend to start
echo "Waiting for backend to start..."
sleep 10

# Check if backend is running
if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "Backend is running successfully"
else
    echo "Warning: Backend health check failed, but continuing..."
fi

# Start nginx
echo "Starting Nginx..."
nginx -g "daemon off;"
