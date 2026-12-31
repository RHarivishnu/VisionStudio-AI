import base64
import io
from typing import Tuple
import cv2
import numpy as np
from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps

MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}


async def read_and_validate_image(file: UploadFile) -> Tuple[bytes, Image.Image, dict]:
    """Read an uploaded image, validate its type and size, and fix EXIF orientation."""
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No image file was provided.")

    filename = file.filename.lower()
    has_valid_ext = any(filename.endswith(ext) for ext in ALLOWED_EXTENSIONS)
    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES and not has_valid_ext:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP image.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image file is too large. Maximum allowed size is 15 MB.",
        )

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.load()
        # Correct smartphone/camera EXIF orientation
        img = ImageOps.exif_transpose(img)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not decode the uploaded file as a valid image.",
        )

    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGBA" if "A" in img.getbands() else "RGB")

    metadata = {
        "width": img.width,
        "height": img.height,
        "format": (img.format or "PNG").upper(),
        "size_bytes": len(raw_bytes),
        "has_alpha": img.mode == "RGBA",
    }
    return raw_bytes, img, metadata


def pil_to_cv2_bgra(img: Image.Image) -> np.ndarray:
    """Convert a PIL Image to an OpenCV BGRA numpy array (preserving alpha if present)."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba)
    return cv2.cvtColor(arr, cv2.COLOR_RGBA2BGRA)


def pil_to_cv2_bgr(img: Image.Image) -> np.ndarray:
    """Convert a PIL Image to an OpenCV BGR numpy array."""
    rgb = img.convert("RGB")
    arr = np.array(rgb)
    return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)


def cv2_to_pil(arr: np.ndarray) -> Image.Image:
    """Convert an OpenCV BGR, BGRA, or Grayscale numpy array back to a PIL Image."""
    if arr.ndim == 2:
        return Image.fromarray(arr, mode="L").convert("RGB")
    if arr.shape[2] == 4:
        rgba = cv2.cvtColor(arr, cv2.COLOR_BGRA2RGBA)
        return Image.fromarray(rgba, mode="RGBA")
    rgb = cv2.cvtColor(arr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgb, mode="RGB")


def pil_to_data_url(img: Image.Image, fmt: str = "PNG", quality: int = 95) -> str:
    """Encode a PIL Image into a base64 data URL for safe API transport."""
    buf = io.BytesIO()
    fmt_upper = fmt.upper()
    if fmt_upper in ("JPG", "JPEG"):
        # JPEG does not support transparency; composite onto white background
        if img.mode == "RGBA":
            bg = Image.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.split()[3])
            img_to_save = bg
        else:
            img_to_save = img.convert("RGB")
        img_to_save.save(buf, format="JPEG", quality=quality, optimize=True)
        mime = "image/jpeg"
    else:
        img.save(buf, format="PNG", optimize=True)
        mime = "image/png"

    encoded = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:{mime};base64,{encoded}"
