import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.config import METADATA_PATH, MODEL_PATH
from app.routes import clustering, health
from app.services.clustering_service import (
    InputValidationError,
    StockClusteringPredictor,
    set_predictor,
)

_HTTP_CODES = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "DUPLICATE",
    429: "RATE_LIMITED",
    500: "INTERNAL_SERVER_ERROR",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    model_path = Path(os.getenv("CLUSTERING_MODEL_PATH", str(MODEL_PATH)))
    metadata_path = Path(os.getenv("CLUSTERING_METADATA_PATH", str(METADATA_PATH)))
    predictor = StockClusteringPredictor(model_path, metadata_path)  # load .pkl once
    app.state.predictor = predictor
    set_predictor(predictor)
    try:
        yield
    finally:
        set_predictor(None)


app = FastAPI(
    title="Warung Sembako ML Service",
    description="Machine Learning API for inventory stock risk clustering",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(health.router)
app.include_router(clustering.router)


@app.exception_handler(InputValidationError)
async def input_validation_error(request: Request, exc: InputValidationError):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "status": "error",
            "code": "BAD_REQUEST",
            "errors": [{exc.field: str(exc)}],
        },
    )


@app.exception_handler(RequestValidationError)
async def request_validation_error(request: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        loc = [str(p) for p in err.get("loc", []) if p != "body"]
        field = ".".join(loc) if loc else "body"
        errors.append({field: err.get("msg", "Input tidak valid")})
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "status": "error",
            "code": "BAD_REQUEST",
            "errors": errors or [{"body": "Request tidak valid"}],
        },
    )


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    code = _HTTP_CODES.get(exc.status_code, "ERROR")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "status": "error",
            "code": code,
            "errors": [{"message": str(exc.detail)}],
        },
    )


@app.get("/")
def root(request: Request):
    predictor = getattr(request.app.state, "predictor", None)
    return {
        "service": "Warung Sembako ML Service",
        "status": "running",
        "version": "1.0.0",
        "model_loaded": predictor is not None,
        "endpoints": {
            "health": "/health",
            "status": "/api/v1/clustering/status",
            "model_info": "/api/v1/clustering/model-info",
            "predict": "/api/v1/clustering/predict",
            "predict_batch": "/api/v1/clustering/predict-batch",
            "docs": "/docs",
        },
    }
