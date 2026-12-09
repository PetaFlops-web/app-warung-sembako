
from pydantic import BaseModel


class ClusteringStatusResponse(BaseModel):
    service: str
    algorithm: str
    model_loaded: bool
    status: str
    message: str
