from flask import Flask, jsonify
from flask_cors import CORS
from routes.chat import chat_bp
import os

app = Flask(__name__)
# Enable CORS for the React frontend
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Serve static files for image uploads
app.static_folder = 'static'

# Register Chat Blueprint
app.register_blueprint(chat_bp, url_prefix='/api/chat')

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy", "service": "AgroConnect ML Service (Lite)"})

if __name__ == '__main__':
    # Ensure static directory for uploads exists
    os.makedirs('static/uploads', exist_ok=True)
    print("🌿 AgroConnect ML Service (Lite - No PyTorch) running on port 5002")
    app.run(port=5002, debug=True, host='0.0.0.0')
