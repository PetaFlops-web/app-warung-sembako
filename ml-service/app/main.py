
from fastapi import FastAPI
from app.routes import health, clustering

app = FastAPI(
    title="Warung Sembako ML Service",
    description="Machine Learning API for inventory analysis and stock management",
    version="1.0.0"
)

# Register API routes
app.include_router(health.router)
app.include_router(clustering.router)


@app.get("/")
def root():
    return {
        "service": "Warung Sembako ML Service",
        "status": "running",
        "version": "1.0.0"
    }
