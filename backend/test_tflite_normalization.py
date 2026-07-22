import numpy as np
from PIL import Image
from ai_edge_litert.interpreter import Interpreter

IMG_PATH = r"C:\Users\Seraphin\Downloads\my_model_4\train\val_batch0_pred.jpg"
MODEL_PATH = "models/my_model_float32.tflite"
SIZE = 320

image = Image.open(IMG_PATH).convert("RGB").resize((SIZE, SIZE))
hwc = np.asarray(image, dtype=np.float32)  # 0..255
chw_raw = np.transpose(hwc, (2, 0, 1))[None, ...]  # 0..255, NCHW
chw_norm = chw_raw / 255.0  # 0..1, NCHW

interpreter = Interpreter(model_path=MODEL_PATH)
interpreter.allocate_tensors()
input_index = interpreter.get_input_details()[0]["index"]
output_index = interpreter.get_output_details()[0]["index"]


def run(name, data):
    interpreter.set_tensor(input_index, data.astype(np.float32))
    interpreter.invoke()
    output = interpreter.get_tensor(output_index)[0]  # [7, 2100]
    class_scores = output[4:]
    best_per_anchor = class_scores.max(axis=0)
    top = np.sort(best_per_anchor)[-5:][::-1]
    print(f"{name}: max_score={best_per_anchor.max():.4f}  top5={top.round(4)}  count>0.25={(best_per_anchor > 0.25).sum()}")


run("0..255 (raw)", chw_raw)
run("0..1 (normalized)", chw_norm)
