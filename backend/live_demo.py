import time

import cv2
from ultralytics import YOLO

model = YOLO("models/my_model.pt")

cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("Could not open webcam (device 0)")

prev_time = time.time()

while True:
    ok, frame = cap.read()
    if not ok:
        break

    results = model(frame, verbose=False)[0]

    for box in results.boxes:
        x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
        cls_name = model.names[int(box.cls[0])]
        conf = float(box.conf[0])
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 140, 255), 2)
        cv2.putText(
            frame, f"{cls_name} {conf:.2f}", (x1, max(y1 - 8, 0)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 140, 255), 2,
        )

    now = time.time()
    fps = 1 / (now - prev_time) if now > prev_time else 0
    prev_time = now
    cv2.putText(
        frame, f"FPS: {fps:.2f}  Objects: {len(results.boxes)}", (10, 24),
        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2,
    )

    cv2.imshow("FabricAI Live Demo (press q to quit)", frame)
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
