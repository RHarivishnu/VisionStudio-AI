import os
from typing import Optional
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
import io

from background_removal import remove_background
from face_detection import apply_face_privacy, detect_faces_with_boxes
from image_editor import apply_edits, apply_filter
from utils import pil_to_data_url, read_and_validate_image

app = FastAPI(
    title="VisionStudio AI API",
    description="AI-Powered Intelligent Image Editing Using Computer Vision",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check():
    """Verify the backend service is running."""
    return {
        "status": "ok",
        "service": "VisionStudio AI",
        "version": "1.0.0",
    }


@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    """Validate an uploaded image and return metadata + normalized preview data URL."""
    _, img, metadata = await read_and_validate_image(file)
    fmt = "PNG" if img.mode == "RGBA" else "PNG"
    return {
        "image": pil_to_data_url(img, fmt=fmt),
        **metadata,
    }


@app.post("/api/background-remove")
async def api_background_remove(
    file: UploadFile = File(...),
    mode: str = Form("transparent"),
    bg_color: str = Form("#ffffff"),
    bg_image: Optional[UploadFile] = File(None),
):
    """Remove background using rembg (U2-Net) and optionally apply solid/custom background."""
    _, img, _ = await read_and_validate_image(file)

    bg_bytes = None
    if mode == "custom_image" and bg_image is not None:
        bg_bytes, _, _ = await read_and_validate_image(bg_image)

    try:
        result = remove_background(
            img=img,
            mode=mode,
            bg_color=bg_color,
            bg_image_bytes=bg_bytes,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Background removal failed: {str(exc)}",
        )

    return {
        "image": pil_to_data_url(result, fmt="PNG"),
        "width": result.width,
        "height": result.height,
        "has_alpha": result.mode == "RGBA",
    }


@app.post("/api/edit")
async def api_edit_image(
    file: UploadFile = File(...),
    brightness: float = Form(0.0),
    contrast: float = Form(0.0),
    saturation: float = Form(0.0),
    sharpness: float = Form(0.0),
    rotate: float = Form(0.0),
    flip_horizontal: bool = Form(False),
    flip_vertical: bool = Form(False),
    grayscale: bool = Form(False),
    resize_width: Optional[int] = Form(None),
    resize_height: Optional[int] = Form(None),
    crop_x: Optional[int] = Form(None),
    crop_y: Optional[int] = Form(None),
    crop_width: Optional[int] = Form(None),
    crop_height: Optional[int] = Form(None),
):
    """Apply geometric and tonal edits using Pillow and OpenCV."""
    _, img, _ = await read_and_validate_image(file)

    try:
        result = apply_edits(
            img=img,
            brightness=brightness,
            contrast=contrast,
            saturation=saturation,
            sharpness=sharpness,
            rotate=rotate,
            flip_horizontal=flip_horizontal,
            flip_vertical=flip_vertical,
            grayscale=grayscale,
            resize_width=resize_width,
            resize_height=resize_height,
            crop_x=crop_x,
            crop_y=crop_y,
            crop_width=crop_width,
            crop_height=crop_height,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Image edit failed: {str(exc)}")

    return {
        "image": pil_to_data_url(result, fmt="PNG"),
        "width": result.width,
        "height": result.height,
        "has_alpha": result.mode == "RGBA",
    }


@app.post("/api/filter")
async def api_filter_image(
    file: UploadFile = File(...),
    filter_name: str = Form(...),
    intensity: int = Form(50),
):
    """Apply a creative OpenCV filter."""
    _, img, _ = await read_and_validate_image(file)

    try:
        result = apply_filter(img=img, filter_name=filter_name, intensity=intensity)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Filter failed: {str(exc)}")

    return {
        "image": pil_to_data_url(result, fmt="PNG"),
        "width": result.width,
        "height": result.height,
        "filter_name": filter_name,
    }


@app.post("/api/face-detect")
async def api_face_detect(file: UploadFile = File(...)):
    """Detect faces using OpenCV Haar Cascade and return annotated image + count."""
    _, img, _ = await read_and_validate_image(file)

    try:
        annotated, faces = detect_faces_with_boxes(img)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Face detection failed: {str(exc)}")

    return {
        "image": pil_to_data_url(annotated, fmt="PNG"),
        "face_count": len(faces),
        "faces": faces,
        "width": annotated.width,
        "height": annotated.height,
    }


@app.post("/api/face-blur")
async def api_face_blur(
    file: UploadFile = File(...),
    mode: str = Form("blur"),
    strength: int = Form(35),
):
    """Blur or pixelate detected faces for privacy."""
    _, img, _ = await read_and_validate_image(file)

    if mode not in ("blur", "pixelate"):
        raise HTTPException(status_code=400, detail="Mode must be 'blur' or 'pixelate'.")

    try:
        result, count = apply_face_privacy(img=img, mode=mode, strength=strength)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Face privacy processing failed: {str(exc)}")

    return {
        "image": pil_to_data_url(result, fmt="PNG"),
        "face_count": count,
        "mode": mode,
        "width": result.width,
        "height": result.height,
    }


@app.post("/api/export")
async def api_export_image(
    file: UploadFile = File(...),
    format: str = Form("png"),
    quality: int = Form(95),
):
    """Convert and stream the final image in PNG or JPG format for download."""
    _, img, _ = await read_and_validate_image(file)
    fmt = format.lower().strip()
    buf = io.BytesIO()

    if fmt in ("jpg", "jpeg"):
        if img.mode == "RGBA":
            from PIL import Image as PILImage
            bg = PILImage.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.split()[3])
            out = bg
        else:
            out = img.convert("RGB")
        out.save(buf, format="JPEG", quality=max(10, min(quality, 100)), optimize=True)
        media_type = "image/jpeg"
    else:
        img.save(buf, format="PNG", optimize=True)
        media_type = "image/png"

    return Response(content=buf.getvalue(), media_type=media_type)


# Serve built React frontend when deployed (e.g. Docker / Hugging Face Spaces)
_FRONTEND_DIST = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
)
if os.path.isdir(_FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="frontend")
