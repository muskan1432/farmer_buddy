# ══════════════════════════════════════════════
#  image_analyzer.py — CropDoc Smart Integration
#  Step 1: OpenCV   — image quality + color analysis
#  Step 2: PyTorch  — feature extraction (EfficientNet)
#  Step 3: Gemini   — smart crop diagnosis from image
# ══════════════════════════════════════════════

import cv2
import torch
import torchvision.transforms as transforms
import torchvision.models as models
import numpy as np
from PIL import Image
import base64, requests, json, os, re
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-1.5-flash"

# ══════════════════════════════════════════════
#  STEP 1 — OPENCV IMAGE ANALYSIS
# ══════════════════════════════════════════════

def analyze_with_opencv(image_path):
    img_bgr = cv2.imread(image_path)
    if img_bgr is None:
        return {"error": "Cannot read image"}

    img_bgr = cv2.resize(img_bgr, (512, 512))
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    img_hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    img_lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)

    total_pixels = 512 * 512

    # Healthy green
    green_mask = cv2.inRange(img_hsv, np.array([35, 40, 40]), np.array([85, 255, 255]))
    green_pct = round((cv2.countNonZero(green_mask) / total_pixels) * 100, 1)

    # Yellow (stress / nutrient deficiency)
    yellow_mask = cv2.inRange(img_hsv, np.array([20, 60, 60]), np.array([35, 255, 255]))
    yellow_pct = round((cv2.countNonZero(yellow_mask) / total_pixels) * 100, 1)

    # Brown (necrosis / disease)
    brown_mask = cv2.inRange(img_hsv, np.array([5, 40, 30]), np.array([20, 200, 160]))
    brown_pct = round((cv2.countNonZero(brown_mask) / total_pixels) * 100, 1)

    # Dark spots (fungal lesions)
    dark_mask = cv2.inRange(img_hsv, np.array([0, 0, 0]), np.array([180, 255, 60]))
    dark_pct = round((cv2.countNonZero(dark_mask) / total_pixels) * 100, 1)

    # White patches (powdery mildew)
    white_mask = cv2.inRange(img_bgr, np.array([200, 200, 200]), np.array([255, 255, 255]))
    white_pct = round((cv2.countNonZero(white_mask) / total_pixels) * 100, 1)

    # Spot/lesion detection
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (11, 11), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 2)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    spots = [c for c in contours if 50 < cv2.contourArea(c) < 5000]
    spot_count = len(spots)

    # Texture
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    texture_score = round(float(laplacian.var()), 2)
    sharpness = "sharp" if texture_score > 200 else "blurry"

    # CLAHE Enhancement
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l, a, b_ch = cv2.split(img_lab)
    l_enhanced = clahe.apply(l)
    enhanced = cv2.merge([l_enhanced, a, b_ch])
    enhanced_rgb = cv2.cvtColor(enhanced, cv2.COLOR_LAB2RGB)

    # Proper health score
    health_score = max(0, min(100, int(
        100
        - (100 - green_pct) * 0.3
        - yellow_pct * 2.0
        - brown_pct * 3.0
        - dark_pct * 0.5
        - white_pct * 1.5
        - (spot_count * 0.5 if spot_count > 3 else 0)
    )))

    conditions = []
    if yellow_pct > 10:  conditions.append("yellowing detected")
    if brown_pct > 8:    conditions.append("brown lesions detected")
    if dark_pct > 20:    conditions.append("dark spots present")
    if white_pct > 8:    conditions.append("white patches present")
    if spot_count > 8:   conditions.append(f"{spot_count} lesion spots detected")
    if green_pct > 55 and yellow_pct < 5 and brown_pct < 3:
        conditions.append("predominantly healthy green")
    if not conditions:   conditions.append("normal appearance")

    return {
        "green_pct":    green_pct,
        "yellow_pct":   yellow_pct,
        "brown_pct":    brown_pct,
        "dark_pct":     dark_pct,
        "white_pct":    white_pct,
        "spot_count":   spot_count,
        "health_score": health_score,
        "sharpness":    sharpness,
        "texture":      texture_score,
        "conditions":   conditions,
        "enhanced_img": enhanced_rgb
    }


# ══════════════════════════════════════════════
#  STEP 2 — PYTORCH FEATURE EXTRACTION
# ══════════════════════════════════════════════

_efficientnet = None

def get_efficientnet():
    global _efficientnet
    if _efficientnet is None:
        try:
            model = models.efficientnet_b4(
                weights=models.EfficientNet_B4_Weights.IMAGENET1K_V1
            )
        except Exception:
            model = models.efficientnet_b4(weights=None)
        model.eval()
        _efficientnet = torch.nn.Sequential(*list(model.children())[:-1])
        _efficientnet.eval()
    return _efficientnet


def extract_pytorch_features(image_path):
    try:
        transform = transforms.Compose([
            transforms.Resize((380, 380)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
        ])
        img = Image.open(image_path).convert("RGB")
        tensor = transform(img).unsqueeze(0)

        model = get_efficientnet()
        with torch.no_grad():
            features = model(tensor)
            features = features.squeeze()

        feat_np   = features.numpy()
        feat_mean = float(feat_np.mean())
        feat_std  = float(feat_np.std())
        feat_max  = float(feat_np.max())

        activation = "high" if feat_mean > 0.5 else "moderate" if feat_mean > 0.2 else "low"

        return {
            "activation_level":  activation,
            "feature_mean":      round(feat_mean, 4),
            "feature_std":       round(feat_std, 4),
            "feature_max":       round(feat_max, 4),
            "visual_complexity": "complex" if feat_std > 0.5 else "simple"
        }
    except Exception as e:
        return {"activation_level": "unknown", "error": str(e)}


# ══════════════════════════════════════════════
#  STEP 3 — GEMINI VISION AI DIAGNOSIS
# ══════════════════════════════════════════════

CROP_ANALYSIS_PROMPT = """You are CropDoc AI, an expert agricultural scientist and plant pathologist.
Analyze this crop image with the following CV data:

OPENCV ANALYSIS:
{opencv_stats}

PYTORCH FEATURES:
{pytorch_features}

Respond ONLY with a valid JSON object:
{{
  "crop_type": "string",
  "crop_variety": "string",
  "growth_stage": "string",
  "overall_health": "string",
  "health_score": number,
  "is_diseased": boolean,
  "disease": "Main disease name or 'Healthy'",
  "severity": "Mild/Moderate/Severe",
  "treatment": "Short treatment advice",
  "home_remedy": "One natural remedy",
  "action_plan": ["Step 1", "Step 2", "Step 3"],
  "recovery_time": "Estimated recovery time",
  "yield_impact": "Estimated yield loss if untreated"
}}"""

def diagnose_with_gemini(image_path, opencv_stats, pytorch_features):
    if not GEMINI_API_KEY:
        return {"error": "GEMINI_API_KEY not set"}

    with open(image_path, "rb") as f:
        img_bytes = f.read()
    img_b64 = base64.b64encode(img_bytes).decode("utf-8")

    opencv_text = f"Health Score: {opencv_stats.get('health_score')}, Green: {opencv_stats.get('green_pct')}%, Conditions: {opencv_stats.get('conditions')}"
    pytorch_text = f"Activation: {pytorch_features.get('activation_level')}, Complexity: {pytorch_features.get('visual_complexity')}"

    prompt = CROP_ANALYSIS_PROMPT.format(opencv_stats=opencv_text, pytorch_features=pytorch_text)

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        body = {
            "contents": [{
                "parts": [
                    {"inline_data": {"mime_type": "image/jpeg", "data": img_b64}},
                    {"text": prompt}
                ]
            }]
        }
        resp = requests.post(url, json=body, timeout=30)
        data = resp.json()
        
        text = data['candidates'][0]['content']['parts'][0]['text']
        # Extract JSON
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        return {"error": "Could not parse Gemini response"}
    except Exception as e:
        return {"error": str(e)}

def full_analysis(image_path):
    opencv_stats = analyze_with_opencv(image_path)
    pytorch_feats = extract_pytorch_features(image_path)
    diagnosis = diagnose_with_gemini(image_path, opencv_stats, pytorch_feats)
    return diagnosis
