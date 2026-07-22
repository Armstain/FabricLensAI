# Tools and Technologies Used in FabricAI Thesis Project

This document provides a detailed summary of all software tools, machine learning frameworks, libraries, servers, mobile dependencies, and build environments used in the **FabricAI System**. This can be directly incorporated into the *Methodology*, *Tools & Technologies*, or *Implementation* chapter of your thesis.

---

## 1. Computer Vision & Machine Learning Frameworks

* **Ultralytics YOLO (YOLOv8)**: Deep learning object detection framework used for training and running real-time fabric defect detection models (detecting defects such as holes, slubs, snags, stains, etc.).
* **PyTorch**: Deep learning backend framework powering Ultralytics YOLO for neural network execution, GPU acceleration, and weight management (`.pt` files).
* **TensorFlow Lite (TFLite) / LiteRT**: Light-weight edge AI runtime used for model quantization and float32 export (`my_model_float32.tflite`), allowing real-time object detection directly on mobile devices without server dependence.
* **Google Colab**: Cloud-based GPU notebook environment used for running model conversion and export scripts (`model.export(format="tflite", imgsz=320)`).
* **OpenCV (`opencv-python` / `cv2`)**: Computer vision library used in Python scripts for camera stream acquisition, real-time bounding box rendering, video frame processing, and FPS latency profiling (`live_demo.py`).
* **Pillow (PIL) & ImageOps**: Python image processing library used for image file reading, EXIF rotation auto-correction, RGB color-space conversion, and image preprocessing before feeding into detection pipelines.

---

## 2. Mobile Application Architecture (Frontend & On-Device AI)

* **React Native (v0.81.5)**: Cross-platform application framework enabling high-performance mobile UI development for Android and iOS using JavaScript/JSX.
* **Expo SDK (v54)**: Comprehensive suite of development tools, native modules, and runtime engines supporting app lifecycle management and platform APIs.
* **Expo Application Services (EAS) & EAS Build**: Cloud build pipeline used to compile custom native Android binaries and APK releases (`app-release.apk`).
* **React Native Vision Camera (v4.7.2)**: High-speed native camera library supporting raw camera frame access and real-time custom frame processors.
* **React Native Fast TFLite (v1.6.1)**: Native TensorFlow Lite runtime wrapper providing low-level C++ GPU/NPU acceleration for running `.tflite` models directly on mobile devices.
* **Vision Camera Resize Plugin (v3.2.0)**: Hardware-accelerated frame transformation plugin that crops and resizes camera frames to $320 \times 320$ pixels inside real-time frame processors.
* **React Native Worklets Core (v1.6.3)**: High-performance JS worklet engine enabling multi-threaded frame processing off the main UI thread.
* **AsyncStorage (`@react-native-async-storage/async-storage`)**: Persistent, unencrypted key-value database for storing inspection session logs, fabric roll details, defect counts, and historical report metadata locally on device.
* **React Navigation (v7)**: Navigation routing framework supporting tabbed screen layout (Dashboard, Scan, History) and nested stack transitions (New Scan, Live Scan, Results).
* **Expo Google Fonts (`@expo-google-fonts/archivo`, `@expo-google-fonts/ibm-plex-mono`)**: Custom typography package for consistent UI font rendering across operating systems.

---

## 3. Backend & REST API Infrastructure

* **Python 3**: Main backend development language.
* **FastAPI**: Asynchronous web framework used to expose web services for remote image detection (`/detect`), system health validation (`/health`), and remote model file serving (`/model.tflite`).
* **Uvicorn**: Asynchronous Server Gateway Interface (ASGI) HTTP server engine hosting the FastAPI web app.
* **python-multipart**: Streaming multi-part form data parser allowing high-throughput image uploads from mobile clients to the backend API.
* **FastAPI CORS Middleware**: Security middleware configured to handle cross-origin resource sharing between mobile clients and local API servers.

---

## 4. Build, Development & Version Control Ecosystem

* **Node.js & npm**: JavaScript runtime and package manager used for dependency management and running the Expo dev server.
* **Android Studio / Android SDK & Gradle**: Native Android build environment and compilation toolchain used to package native code modules and generate final APK binaries.
* **Babel (`babel-preset-expo`)**: JavaScript compiler converting ESNext and JSX features into compatible JavaScript code.
* **Git & GitHub**: Distributed version control system used for codebase tracking and repository collaboration.

---

## 5. Summary Matrix (Thesis Quick Reference)

| Domain | Tools & Technologies Used | Primary Function / Purpose |
| :--- | :--- | :--- |
| **Deep Learning** | Ultralytics YOLO, PyTorch, TensorFlow Lite | Model training, quantization, and edge deployment |
| **Computer Vision** | OpenCV, Pillow (PIL) | Image manipulation, EXIF handling, camera testing |
| **Mobile Frontend** | React Native, Expo SDK, React Navigation | Cross-platform mobile user interface & navigation |
| **Edge AI Engine** | Fast TFLite, Vision Camera, Worklets Core | On-device hardware-accelerated real-time inference |
| **Backend REST API** | Python, FastAPI, Uvicorn, Python-Multipart | Remote model inference server & APK/model distribution |
| **Local Storage** | React Native AsyncStorage | On-device session & inspection history persistence |
| **Cloud & Packaging** | Google Colab, EAS (Expo Application Services) | Model format conversion & Android APK build automation |
| **Build Tools** | Node.js, npm, Babel, Android SDK, Gradle, Git | Project compilation, package management & source control |
