# Smart Agro Marketplace — Full Stack Platform

A premium, AI-driven marketplace connecting Indian farmers and consumers directly.

## 🏗️ Architecture
- **Layer 1: Database (MySQL)** — 8 tables, triggers, stored procedures, and analytics views.
- **Layer 2: Backend (Node.js/Express)** — JWT auth, role-based access, and direct MySQL integration.
- **Layer 3: Frontend (React/Vite/Tailwind)** — Premium dark mode, responsive design, multilingual support.
- **Layer 4: AI/ML Service (Flask)** — Gemini 1.5 Flash chatbot, disease detection, and price prediction.

## 🚀 Setup Instructions

### 1. Database (Layer 1)
- Import `database/schema.sql` into your MySQL server.
- The database is named `smart_agro_db`.

### 2. Backend (Layer 2)
- Navigate to `server/`.
- Run `npm install`.
- Rename `.env.example` to `.env` and update your database credentials.
- Run `npm start` (or `npm run dev` with nodemon).

### 3. AI/ML Service (Layer 4)
- Navigate to `ml/`.
- Create a virtual environment: `python -m venv venv`.
- Activate venv and run `pip install -r requirements.txt`.
- Create a `.env` file with your `GEMINI_API_KEY`.
- Run `python app.py`.

### 4. Frontend (Layer 3)
- Navigate to `client/`.
- Run `npm install`.
- Run `npm run dev`.

## 🎨 Design System
- **Background**: #0a0a0a (Dark)
- **Primary Accent**: #22c55e (Green)
- **Font**: Inter / Poppins

## 🤖 AI Features
- **AI Advisor**: Real-time agricultural advice using Gemini.
- **Disease Detection**: Image-based diagnosis (mock logic included).
- **Price Prediction**: Historical data-based trend forecasting.
