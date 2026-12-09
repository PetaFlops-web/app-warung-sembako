
def get_clustering_status():
    return {
        "service": "clustering",
        "algorithm": "K-Means",
        "model_loaded": False,
        "status": "development",
        "message": "Clustering model is not loaded yet."
    }
