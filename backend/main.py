from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from mysql_config import init_database
from backend.routes import projects, tasks, auth, comments
import asyncio
import os

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Initializing MySQL database...")
    try:
        await init_database()
        print("MySQL database initialized successfully!")
    except Exception as e:
        print(f"Failed to initialize database: {e}")
    yield
    print("Application shutdown complete.")

app = FastAPI(
    title="Inundation Prediction API (MySQL)",
    description="API for inundation prediction task management with MySQL backend",
    version="2.0.0",
    redirect_slashes=False,
    lifespan=lifespan
)

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (React frontend) for non-API routes
if os.path.exists("static"):
    app.mount("/", StaticFiles(directory="static", html=True), name="static")

# Include routers under /api
app.include_router(auth.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")
app.include_router(comments.router, prefix="/api")

@app.get("/api/")
async def root():
    return {
        "message": "Inundation Prediction API with MySQL is running",
        "version": "2.0.0",
        "database": "MySQL",
        "docs": "/docs"
    }

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy", 
        "service": "inundation-prediction-api-mysql",
        "database": "MySQL",
        "version": "2.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("API_PORT", 8080))
    host = os.getenv("API_HOST", "0.0.0.0")
    print(f"Starting server on {host}:{port}")
    uvicorn.run(app, host=host, port=port)