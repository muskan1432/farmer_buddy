from flask import Blueprint, request, jsonify
from google import genai
from google.genai import types
import os, cv2, numpy as np, base64, uuid, json
from dotenv import load_dotenv

load_dotenv()

chat_bp = Blueprint('chat', __name__)

# Initialize New Gemini Client
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
print("API KEY LOADED:", GEMINI_API_KEY[:10] if GEMINI_API_KEY else "NOT FOUND")
client = genai.Client(api_key=GEMINI_API_KEY)
MODEL_ID = "gemini-2.5-flash"

UPLOAD_FOLDER = "static/uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def analyze_crop_with_opencv(image_path):
    """Performs color analysis and spot detection using OpenCV only."""
    img = cv2.imread(image_path)
    if img is None: return None
    
    img = cv2.resize(img, (512, 512))
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    total_pixels = 512 * 512

    # Color Masks (Green, Yellow, Brown)
    green_mask = cv2.inRange(hsv, np.array([35, 40, 40]), np.array([85, 255, 255]))
    yellow_mask = cv2.inRange(hsv, np.array([20, 60, 60]), np.array([35, 255, 255]))
    brown_mask = cv2.inRange(hsv, np.array([5, 40, 30]), np.array([20, 200, 160]))

    green_pct = round((cv2.countNonZero(green_mask) / total_pixels) * 100, 1)
    yellow_pct = round((cv2.countNonZero(yellow_mask) / total_pixels) * 100, 1)
    brown_pct = round((cv2.countNonZero(brown_mask) / total_pixels) * 100, 1)

    # Spot Detection
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (11, 11), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 2)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    spot_count = len([c for c in contours if 50 < cv2.contourArea(c) < 5000])

    # Health Score Calculation
    health_score = max(0, min(100, int(100 - (100 - green_pct)*0.3 - yellow_pct*2.0 - brown_pct*3.0 - (spot_count*0.5 if spot_count > 3 else 0))))

    return {
        "green_pct": green_pct,
        "yellow_pct": yellow_pct,
        "brown_pct": brown_pct,
        "spot_count": spot_count,
        "health_score": health_score
    }

@chat_bp.route('/text', methods=['POST'])
def chat_text():
    data = request.json
    message = data.get('message')
    user_role = data.get('user_role', 'farmer')

    if not message:
        return jsonify({"error": "Message is required"}), 400

    prompt = f"""System: You are an expert agricultural advisor for Indian farmers. The user is a {user_role}. Give practical advice in simple language.
    IMPORTANT RULE: Always respond in the EXACT same language the user writes in. If the user writes in English, reply in English only. If Hindi, reply in Hindi only. If Kannada, reply in Kannada only. Never switch languages on your own.

    User: {message}"""
    
    try:
        response = client.models.generate_content(model=MODEL_ID, contents=prompt)
        return jsonify({"response": response.text})
    except Exception as e:
        error_str = str(e)
        if '429' in error_str:
            return jsonify({
                "response": "AI advisor is busy right now (quota limit reached). Please try again in a few minutes! 🌿"
            }), 200
        return jsonify({"error": error_str}), 500

@chat_bp.route('/image', methods=['POST'])
def chat_image():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files['image']
    ext = os.path.splitext(file.filename)[1]
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)
    
    try:
        # 1. OpenCV Analysis
        cv_data = analyze_crop_with_opencv(filepath)
        if cv_data is None:
            return jsonify({"error": "Could not process image"}), 400
            
        # 2. Prepare for Gemini
        with open(filepath, "rb") as f:
            image_bytes = f.read()
        
        prompt = f"""Analyze this crop image.
        OpenCV Stats: Health Score {cv_data['health_score']}%, Green {cv_data['green_pct']}%, Yellow {cv_data['yellow_pct']}%, Brown {cv_data['brown_pct']}%, Spots detected: {cv_data['spot_count']}.
        
        Provide a full diagnosis:
        1. Crop Type
        2. Disease Name (if any)
        3. Treatment (products and dosage)
        4. Prevention tips
        5. Action Plan (next 7 days)
        
        YOU MUST respond ONLY with a raw JSON object. No markdown. No backticks. No explanation. Start your response with {{ and end with }}. Fields:
        crop_type, disease, diagnosis, treatment, prevention, action_plan, yield_impact, recovery_time, severity."""

        response = client.models.generate_content(
            model=MODEL_ID,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                prompt
            ],
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        
        try:
            result = json.loads(response.text)
        except json.JSONDecodeError:
    # Gemini returned non-JSON, extract what we can
            result = {
                "crop_type": "Unknown",
                "disease": "Analysis complete",
                "diagnosis": response.text[:500],
                "treatment": "Please consult a local agricultural expert",
                "prevention": "Monitor crop regularly",
                "action_plan": "Observe for next 7 days",
                "yield_impact": "Unknown",
                "recovery_time": "Unknown",
                "severity": "Unknown"
             }
        result["health_score"] = cv_data["health_score"]
        result["image_url"] = f"/static/uploads/{filename}"
        
        # Ensure result has diagnosis field for frontend if missing
        if "diagnosis" not in result:
            result["diagnosis"] = f"Health score is {cv_data['health_score']}%. {result.get('disease', 'No specific disease identified')}."
            
        return jsonify(result)
    except Exception as e:
        error_str = str(e)
        if '429' in error_str:
            return jsonify({
                "crop_type": "Analysis incomplete",
                "disease": "API quota exceeded",
                "diagnosis": f"OpenCV Health Score: {cv_data['health_score']}% | Green: {cv_data['green_pct']}% | Yellow: {cv_data['yellow_pct']}% | Brown: {cv_data['brown_pct']}% | Spots: {cv_data['spot_count']}. AI diagnosis unavailable due to quota limit.",
                "treatment": "Please try again tomorrow or use a new API key",
                "prevention": "N/A",
                "action_plan": "N/A",
                "severity": "Unknown",
                "yield_impact": "Unknown",
                "recovery_time": "Unknown"
            }), 200
        return jsonify({"error": error_str}), 500


@chat_bp.route('/price-trends', methods=['POST'])
def price_trends():
    data = request.json
    categories_data = data.get('categories', [])
    farmer_area = data.get('area', 'India')

    if not categories_data:
        return jsonify({"trends": []}), 200

    trends = []
    for cat in categories_data:
        category = cat.get('category')
        avg_price = float(cat.get('avg_price', 0))
        product_count = cat.get('product_count', 0)

        prompt = f"""You are an agricultural market analyst for India.
Farmers on our platform are listing {category} at an average price of Rs.{avg_price:.2f} per kg in {farmer_area} region. There are {product_count} farmers listing this category.

Based on current Indian agricultural market knowledge for {farmer_area} region, is the price trend for {category} going UP or DOWN compared to typical seasonal prices, and by approximately what percentage?

Respond ONLY with a raw JSON object (no markdown, no backticks):
{{"trend": "+12%", "direction": "up", "reason": "one short sentence reason"}}

Keep trend percentage between -25% and +25%. Direction must be exactly "up" or "down"."""

        try:
            response = client.models.generate_content(model=MODEL_ID, contents=prompt)
            import json as json_module
            trend_data = json_module.loads(response.text)
            trends.append({
                "category": category,
                "avg_price": avg_price,
                "product_count": product_count,
                "trend": trend_data.get("trend", "0%"),
                "direction": trend_data.get("direction", "up"),
                "reason": trend_data.get("reason", "")
            })
        except Exception as e:
            trends.append({
                "category": category,
                "avg_price": avg_price,
                "product_count": product_count,
                "trend": "N/A",
                "direction": "up",
                "reason": "AI analysis unavailable"
            })

    return jsonify({"trends": trends})