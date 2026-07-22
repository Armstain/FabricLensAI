# Run this in Google Colab (TFLite export is not supported on Windows).
#
# 1. Open https://colab.research.google.com → New notebook
# 2. Upload models/my_model.pt via the Files sidebar (folder icon, left edge)
# 3. Paste this whole file into a cell and run it
# 4. Download my_model_saved_model/my_model_float32.tflite from the Files sidebar
# 5. Put it at backend/models/my_model_float32.tflite on the dev machine

# %pip install ultralytics
from ultralytics import YOLO

model = YOLO("my_model.pt")
model.export(format="tflite", imgsz=320)
# Output: my_model_saved_model/my_model_float32.tflite (input 320x320, output [1, 7, 2100])
