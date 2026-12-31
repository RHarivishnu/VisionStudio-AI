from typing import Dict, List, Tuple
import cv2
import numpy as np
from PIL import Image

from utils import cv2_to_pil, pil_to_cv2_bgra

_CASCADE_PATH = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
_FACE_CASCADE = cv2.CascadeClassifier(_CASCADE_PATH)


def _find_faces(bgr: np.ndarray) -> List[Tuple[int, int, int, int]]:
    """Detect faces using OpenCV Haar Cascade classifier."""
    if _FACE_CASCADE.empty():
        raise RuntimeError("Failed to load OpenCV Haar Cascade classifier.")

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)

    faces = _FACE_CASCADE.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(30, 30),
    )
    return [(int(x), int(y), int(w), int(h)) for (x, y, w, h) in faces]


def detect_faces_with_boxes(img: Image.Image) -> Tuple[Image.Image, List[Dict[str, int]]]:
    """Detect faces and draw bounding boxes with labels on a copy of the image."""
    bgra = pil_to_cv2_bgra(img)
    has_alpha = img.mode == "RGBA"
    bgr = bgra[:, :, :3].copy()
    alpha = bgra[:, :, 3] if has_alpha else None

    faces = _find_faces(bgr)
    face_boxes: List[Dict[str, int]] = []

    # Scale stroke thickness proportionally to image size
    thickness = max(2, min(bgr.shape[0], bgr.shape[1]) // 220)
    font_scale = max(0.5, min(bgr.shape[0], bgr.shape[1]) / 900.0)

    for idx, (x, y, w, h) in enumerate(faces, start=1):
        face_boxes.append({"x": x, "y": y, "w": w, "h": h})
        # Soft blue accent box (BGR: 246, 130, 59 -> #3b82f6)
        cv2.rectangle(bgr, (x, y), (x + w, y + h), (246, 130, 59), thickness)
        label = f"Face {idx}"
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, font_scale, 2)
        label_y = max(th + 8, y)
        cv2.rectangle(bgr, (x, label_y - th - 8), (x + tw + 10, label_y), (246, 130, 59), -1)
        cv2.putText(
            bgr,
            label,
            (x + 5, label_y - 4),
            cv2.FONT_HERSHEY_SIMPLEX,
            font_scale,
            (255, 255, 255),
            2,
            cv2.LINE_AA,
        )

    if has_alpha and alpha is not None:
        return cv2_to_pil(np.dstack((bgr, alpha))), face_boxes

    return cv2_to_pil(bgr), face_boxes


def apply_face_privacy(
    img: Image.Image,
    mode: str = "blur",
    strength: int = 25,
) -> Tuple[Image.Image, int]:
    """Blur or pixelate detected faces for privacy protection."""
    bgra = pil_to_cv2_bgra(img)
    has_alpha = img.mode == "RGBA"
    bgr = bgra[:, :, :3].copy()
    alpha = bgra[:, :, 3] if has_alpha else None

    faces = _find_faces(bgr)
    norm_strength = max(5, min(strength, 100))

    for (x, y, w, h) in faces:
        roi = bgr[y : y + h, x : x + w]
        if roi.size == 0:
            continue

        if mode == "pixelate":
            # Downsample then nearest-neighbor upsample for crisp mosaic blocks
            blocks = max(3, int(24 - (norm_strength / 100.0) * 18))
            small_w = max(2, min(w, blocks))
            small_h = max(2, min(h, blocks))
            temp = cv2.resize(roi, (small_w, small_h), interpolation=cv2.INTER_LINEAR)
            bgr[y : y + h, x : x + w] = cv2.resize(
                temp, (w, h), interpolation=cv2.INTER_NEAREST
            )
        else:
            # Gaussian blur with odd kernel size proportional to face size & strength
            k = max(15, int(min(w, h) * (0.2 + norm_strength / 150.0)))
            if k % 2 == 0:
                k += 1
            bgr[y : y + h, x : x + w] = cv2.GaussianBlur(roi, (k, k), 0)

    if has_alpha and alpha is not None:
        return cv2_to_pil(np.dstack((bgr, alpha))), len(faces)

    return cv2_to_pil(bgr), len(faces)
