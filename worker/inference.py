import os
from pathlib import Path
from typing import Any


def run_inference(image_path: str) -> dict[str, Any]:
    model_path = Path(os.getenv("MODEL_PATH", "/app/models/disease.onnx"))
    if not model_path.is_file():
        raise FileNotFoundError(
            f"ONNX model not found at {model_path}. Add the model artifact before running inference."
        )

    import onnxruntime as ort

    session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
    raise NotImplementedError(
        f"Image preprocessing and model output mapping are not configured (inputs: {session.get_inputs()}, image: {image_path})."
    )
