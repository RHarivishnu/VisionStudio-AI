# VisionStudio AI

**AI-Powered Intelligent Image Editing Using Computer Vision**

VisionStudio AI is a locally running web application built with **React + Vite + Tailwind CSS** on the frontend and **Python 3.11 + FastAPI + OpenCV + Pillow + rembg** on the backend. Everything runs 100% locally on CPU (`localhost`) with no paid APIs or cloud subscriptions.

---

## Project Structure

```text
VisionStudio-AI/
├── backend/
│   ├── main.py                  # FastAPI routes, CORS, validation & error handling
│   ├── image_editor.py          # OpenCV & Pillow editing + 7 creative filters
│   ├── background_removal.py    # AI background removal using rembg (U2-Net)
│   ├── face_detection.py        # OpenCV Haar Cascade face detection & privacy blur/pixelate
│   ├── utils.py                 # Image validation, EXIF orientation, RGB/BGR/RGBA helpers
│   └── requirements.txt         # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TopNav.jsx       # Logo, Home, Project badge, Undo/Redo/Reset, Export
│   │   │   ├── LeftSidebar.jsx  # Tool navigation menu
│   │   │   ├── CenterCanvas.jsx # Drag-drop upload, zoom, checkerboard & before/after slider
│   │   │   ├── RightSidebar.jsx # Tool settings, sliders, Apply & Reset controls
│   │   │   └── ExportModal.jsx  # Export as PNG or JPG with filename & quality
│   │   ├── api.js               # Fetch client connecting React to FastAPI
│   │   ├── App.jsx              # Main application state & Undo/Redo history
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── sample_images/               # Sample test images
├── .gitignore
└── README.md
```

---

## Prerequisites (Windows 11)

- **Python 3.11** (64-bit)
- **Node.js 18+** and **npm**

---

## Installation & Running on Localhost (Windows PowerShell)

### 1. Start the Backend Server (`http://localhost:8000`)

Open **PowerShell** in the `VisionStudio-AI\backend` folder:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- FastAPI interactive docs: **http://localhost:8000/docs**
- Health check endpoint: **http://localhost:8000/api/health**

> **Note on AI Background Removal (`rembg`):**  
> The very first time you click **Remove Background**, `rembg` automatically downloads the **U2-Net** deep-learning model weights (~176 MB) to your local user cache (`~/.u2net`). Every run after that works completely offline.

---

### 2. Start the Frontend Server (`http://localhost:5173`)

Open a **second PowerShell** window in `VisionStudio-AI\frontend`:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser and visit: **http://localhost:5173**

---

## API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check if the FastAPI backend is online |
| `POST` | `/api/upload` | Validate JPG/PNG/WEBP upload, fix EXIF orientation, return metadata |
| `POST` | `/api/background-remove` | AI background removal (`transparent`, `solid`, or `custom_image`) |
| `POST` | `/api/edit` | Crop, rotate, flip, resize, brightness, contrast, saturation, sharpness, grayscale |
| `POST` | `/api/filter` | Apply `cartoon`, `pencil_sketch`, `sepia`, `black_and_white`, `gaussian_blur`, `sharpen`, or `canny_edge` |
| `POST` | `/api/face-detect` | Detect faces using OpenCV Haar Cascade and draw bounding boxes |
| `POST` | `/api/face-blur` | Blur or pixelate detected faces for privacy protection |
| `POST` | `/api/export` | Export final processed image as PNG (with alpha) or JPG |

---

## Computer Vision Algorithms Explained (For Presentation / Viva)

1. **AI Background Removal (`rembg` + U2-Net)**
   - Uses a pre-trained **U2-Net** (U-Square Net) salient object detection neural network running via ONNX Runtime on CPU.
   - Predicts a soft alpha matte separating the foreground subject from the background, producing a transparent RGBA PNG.

2. **Face Detection & Privacy (`OpenCV Haar Cascade`)**
   - Uses `haarcascade_frontalface_default.xml` with histogram equalization (`cv2.equalizeHist`) and multi-scale sliding-window detection (`detectMultiScale`).
   - **Blur Mode:** Applies a strong `cv2.GaussianBlur` kernel inside each detected face bounding box.
   - **Pixelate Mode:** Downsamples the face Region of Interest (ROI) to a small grid and upscales with `INTER_NEAREST` interpolation.

3. **Creative Filters (`OpenCV`)**
   - **Cartoon Effect:** Applies edge-preserving `cv2.bilateralFilter` smoothing combined with an ink-style `cv2.adaptiveThreshold` edge mask.
   - **Pencil Sketch:** Inverts a grayscale image, applies Gaussian blur, and blends via color-dodge division (`cv2.divide`).
   - **Canny Edge Detection:** Smooths noise with Gaussian blur and extracts strong/weak edges using hysteresis thresholding (`cv2.Canny`).
   - **Sepia & B&W:** Uses a 3×3 color transformation matrix (`cv2.transform`) for Sepia and CLAHE contrast enhancement for Black & White.

4. **Image Editing (`Pillow` + `OpenCV`)**
   - Handles EXIF orientation correction (`ImageOps.exif_transpose`), preserves alpha transparency during rotation/tonal edits, and converts cleanly between PIL RGB/RGBA and OpenCV BGR/BGRA.
