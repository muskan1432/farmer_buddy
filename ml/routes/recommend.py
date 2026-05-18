from flask import Blueprint, jsonify
import pandas as pd
from sklearn.neighbors import NearestNeighbors
import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

recommend_bp = Blueprint('recommend', __name__)

def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "smart_agro_db")
    )

@recommend_bp.route('/<int:consumer_id>', methods=['GET'])
def recommend(consumer_id):
    try:
        conn = get_db_connection()
        query = "SELECT consumer_id, product_id, COUNT(*) as rating FROM orders GROUP BY consumer_id, product_id"
        df = pd.read_sql(query, conn)
        conn.close()

        if df.empty:
            return jsonify([])

        pivot = df.pivot(index='consumer_id', columns='product_id', values='rating').fillna(0)
        
        if consumer_id not in pivot.index:
            return jsonify([])

        model = NearestNeighbors(metric='cosine', algorithm='brute')
        model.fit(pivot.values)

        distances, indices = model.kneighbors(pivot.loc[consumer_id].values.reshape(1, -1), n_neighbors=3)
        
        # Simple recommendation: products bought by similar users
        similar_user_index = indices.flatten()[1]
        similar_user_products = pivot.iloc[similar_user_index]
        recommendations = similar_user_products[similar_user_products > 0].index.tolist()
        
        return jsonify(recommendations[:5])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
