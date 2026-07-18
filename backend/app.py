import logging
import time

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from ultralytics import YOLO

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("fabricai")

app = FastAPI(title="FabricAI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO("models/my_model.pt")


@app.get("/health")
def health():
    return {"status": "ok", "classes": model.names}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    start = time.time()
    image = Image.open(file.file).convert("RGB")
    image_width, image_height = image.size

    results = model(image)[0]
    detections = []
    for box in results.boxes:
        x1, y1, x2, y2 = [round(v, 2) for v in box.xyxy[0].tolist()]
        detections.append({
            "class": model.names[int(box.cls[0])],
            "confidence": round(float(box.conf[0]), 4),
            "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
        })

    elapsed_ms = round((time.time() - start) * 1000, 1)
    logger.info("detect file=%s detections=%d elapsed_ms=%s", file.filename, len(detections), elapsed_ms)

    return {
        "filename": file.filename,
        "image_width": image_width,
        "image_height": image_height,
        "detections": detections,
        "elapsed_ms": elapsed_ms,
    }
