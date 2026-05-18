from flask import Blueprint, request, jsonify
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import LabelEncoder
import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

price_bp = Blueprint('price', __name__)

def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "smart_agro_db")
    )

@price_bp.route('/predict', methods=['POST'])
def predict_price():
    data = request.json
    category = data.get('category')
    season = data.get('season')
    area = data.get('area')

    try:
        conn = get_db_connection()
        query = """
            SELECT p.category, p.season, u.area, p.price 
            FROM product p 
            JOIN user u ON p.farmer_id = u.id
        """
        df = pd.read_sql(query, conn)
        conn.close()

        if len(df) < 5:
            return jsonify({"predicted_price": 100.0, "note": "Insufficient data for accurate prediction, returning default."})

        le = LabelEncoder()
        df['category_enc'] = le.fit_transform(df['category'])
        df['season_enc'] = le.fit_transform(df['season'])
        df['area_enc'] = le.fit_transform(df['area'])

        X = df[['category_enc', 'season_enc', 'area_enc']]
        y = df['price']

        model = LinearRegression()
        model.fit(X, y)

        # Encode input
        input_data = pd.DataFrame([[category, season, area]], columns=['category', 'season', 'area'])
        # Simplified encoding for prediction
        cat_enc = le.fit_transform([category])[0] if category in df['category'].values else 0
        sea_enc = le.fit_transform([season])[0] if season in df['season'].values else 0
        are_enc = le.fit_transform([area])[0] if area in df['area'].values else 0

        prediction = model.predict([[cat_enc, sea_enc, are_enc]])
        
        return jsonify({"predicted_price": float(prediction[0])})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
