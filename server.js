const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const db = require('./config/db');

// Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const godownRoutes = require('./routes/godownRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const cartRoutes = require('./routes/cartRoutes');
const translateRoutes = require('./routes/translateRoutes');


dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, 'static')));

// Database Migrations
const runMigrations = async () => {
  try {
    await db.execute('ALTER TABLE product ADD COLUMN image_url VARCHAR(255) DEFAULT NULL');
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') console.error('Migration error (image_url):', err.message);
  }

  try {
    await db.execute("ALTER TABLE product ADD COLUMN image_source ENUM('upload', 'unsplash') DEFAULT 'upload'");
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') console.error('Migration error (image_source):', err.message);
  }

  try {
    await db.execute('ALTER TABLE cart ADD COLUMN saved_for_later BOOLEAN DEFAULT FALSE');
    console.log('Added saved_for_later column');
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') console.error('Migration error (saved_for_later):', err.message);
  }

  // Profile and Security Migrations
  try {
    await db.execute('ALTER TABLE user ADD COLUMN profile_picture VARCHAR(255) DEFAULT NULL');
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') console.error('Migration error (profile_picture):', err.message);
  }
  
  try {
    await db.execute('ALTER TABLE user ADD COLUMN last_login TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') console.error('Migration error (last_login):', err.message);
  }

  // New Feature Tables
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS payment_methods (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM('upi', 'bank') NOT NULL,
        details JSON NOT NULL,
        is_default BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        address_line1 VARCHAR(255) NOT NULL,
        address_line2 VARCHAR(255),
        city VARCHAR(100) NOT NULL,
        state VARCHAR(100) NOT NULL,
        pincode VARCHAR(10) NOT NULL,
        landmark VARCHAR(255),
        is_default BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS notification_preferences (
        user_id INT PRIMARY KEY,
        order_updates BOOLEAN DEFAULT TRUE,
        promotions BOOLEAN DEFAULT TRUE,
        price_alerts BOOLEAN DEFAULT TRUE,
        new_products BOOLEAN DEFAULT TRUE,
        ai_tips BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
      )
    `);
    console.log('Database migrations completed');
  } catch (err) {
    console.error('Migration error (tables):', err.message);
  }
};
runMigrations();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/godowns', godownRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/translate', translateRoutes);


app.get('/', (req, res) => {
  res.send('Smart Agro Marketplace API is running...');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
