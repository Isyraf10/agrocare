import os

from celery import Celery

from inference import run_inference

celery_app = Celery(
    "agrocare",
    broker=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
    backend=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
)


@celery_app.task(name="diagnose_image")
def diagnose_image(image_path: str) -> dict[str, object]:
    return run_inference(image_path)
