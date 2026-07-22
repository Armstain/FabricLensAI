import logging
import os
import time

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from PIL import Image, ImageOps
from ultralytics import YOLO

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("fabricai")

# Temporary debug aid: saves every uploaded photo so we can inspect exactly what
# the model receives from the phone. Remove once capture is confirmed working.
CAPTURES_DIR = "captures"
os.makedirs(CAPTURES_DIR, exist_ok=True)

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


# The mobile app downloads the TFLite model from here at runtime instead of
# bundling it into the APK — lets us ship model updates without an app rebuild.
TFLITE_PATH = "models/my_model_float32.tflite"


APK_PATH = "app-release.apk"


@app.get("/app-release.apk")
def get_release_apk():
    if not os.path.exists(APK_PATH):
        raise HTTPException(status_code=404, detail="APK not placed on backend yet")
    return FileResponse(APK_PATH, media_type="application/vnd.android.package-archive", filename="fabric-defect-scanner.apk")


@app.get("/model.tflite")
def get_tflite_model():
    if not os.path.exists(TFLITE_PATH):
        raise HTTPException(status_code=404, detail="TFLite model not exported yet")
    return FileResponse(TFLITE_PATH, media_type="application/octet-stream", filename="my_model_float32.tflite")


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    start = time.time()
    raw_image = Image.open(file.file)
    image = ImageOps.exif_transpose(raw_image).convert("RGB")
    image_width, image_height = image.size

    capture_path = os.path.join(CAPTURES_DIR, f"{int(time.time() * 1000)}.jpg")
    image.save(capture_path, "JPEG")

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
