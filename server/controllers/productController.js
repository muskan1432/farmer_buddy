const db = require('../config/db');
const { translate } = require('@vitalets/google-translate-api');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

const uploadDir = path.join(__dirname, '../static/uploads/products');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
exports.upload = multer({ storage });

// Helper to download and save image from internet using Wikipedia API
const downloadAndSaveImage = async (searchTerm, filename) => {
  try {
    // 1. Search Wikipedia for the best matching article
    const searchRes = await axios.get('https://en.wikipedia.org/w/api.php', {
      params: { action: 'query', list: 'search', srsearch: searchTerm, format: 'json' },
      headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
      timeout: 5000
    });
    
    if (!searchRes.data.query.search || searchRes.data.query.search.length === 0) {
      return false;
    }
    
    const title = searchRes.data.query.search[0].title;
    
    // 2. Get the main image of the article
    const imgRes = await axios.get('https://en.wikipedia.org/w/api.php', {
      params: { action: 'query', prop: 'pageimages', format: 'json', piprop: 'original', titles: title },
      headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
      timeout: 5000
    });
    
    const pages = imgRes.data.query.pages;
    const pageId = Object.keys(pages)[0];
    
    if (pageId === '-1' || !pages[pageId].original) {
      return false;
    }
    
    const imageUrl = pages[pageId].original.source;
    
    // 3. Download the actual image
    const response = await axios({
      url: imageUrl,
      method: 'GET',
      responseType: 'stream',
      headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
      timeout: 10000
    });

    const writer = fs.createWriteStream(path.join(uploadDir, filename));
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  } catch (error) {
    console.error(`Failed to download image for ${searchTerm}:`, error.message);
    return false;
  }
};


// Add a new product
exports.addProduct = async (req, res) => {
  let { name, price, quantity, unit, category, season, sourceLanguage } = req.body;
  const farmer_id = req.user.id;

  try {
    // Auto-translate to English if not already in English
    if (sourceLanguage && sourceLanguage !== 'en') {
      try {
        const nameResult = await translate(name, { to: 'en' });
        const categoryResult = await translate(category, { to: 'en' });
        name = nameResult.text;
        category = categoryResult.text;
        console.log(`[Backend Auto-Translate] Translated product to English: ${name}`);
      } catch (transErr) {
        console.error('Auto-translation failed:', transErr);
      }
    }
    
    let image_url = req.file ? req.file.filename : null;
    let image_source = req.file ? 'upload' : 'unsplash';

    if (!image_url) {
      // Auto-fetch and SAVE image locally for persistence using Wikipedia
      const filename = `auto-${Date.now()}-${name.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      const success = await downloadAndSaveImage(name, filename);
      
      if (success !== false) {
        image_url = filename;
        image_source = 'upload'; // Now treated as a local upload
      } else {
        // Fallback if download fails
        image_url = null;
        image_source = null;
      }
    }

    const [result] = await db.execute(
      'INSERT INTO product (farmer_id, name, price, quantity, unit, category, season, image_url, image_source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [farmer_id, name, price, quantity, unit, category, season, image_url, image_source]
    );

    res.status(201).json({ id: result.insertId, message: 'Product added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all products with filters
exports.getProducts = async (req, res) => {
  const { category, season, area, minPrice, maxPrice, search } = req.query;
  
  let sql = `
    SELECT 
      p.*, 
      u.name as farmer_name, 
      u.area as farmer_area, 
      u.phone as farmer_phone,
      (SELECT COALESCE(SUM(o.quantity), 0) FROM orders o WHERE o.product_id = p.id AND o.status = 'Delivered') as total_sold
    FROM product p 
    JOIN user u ON p.farmer_id = u.id 
    WHERE 1=1
  `;
  
  let params = [];

  if (category) {
    sql += ' AND p.category = ?';
    params.push(category);
  }

  if (season) {
    sql += ' AND p.season = ?';
    params.push(season);
  }

  if (area) {
    sql += ' AND u.area LIKE ?';
    params.push(`%${area}%`);
  }

  if (minPrice) {
    sql += ' AND p.price >= ?';
    params.push(parseFloat(minPrice));
  }

  if (maxPrice) {
    sql += ' AND p.price <= ?';
    params.push(parseFloat(maxPrice));
  }

  if (search) {
    sql += ' AND p.name LIKE ?';
    params.push(`%${search}%`);
  }

  sql += ' ORDER BY p.id DESC';

  try {
    const [products] = await db.execute(sql, params);
    
    const productsWithUrl = products.map(p => ({
      ...p,
      image_url: p.image_source === 'unsplash' 
        ? p.image_url 
        : p.image_url 
          ? `http://localhost:5000/static/uploads/products/${p.image_url}` 
          : null
    }));
    
    res.json(productsWithUrl);
  } catch (err) {
    console.error('Database error in getProducts:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Get product by ID
exports.getProductById = async (req, res) => {
  try {
    const [product] = await db.execute(
      `SELECT 
        p.*, 
        u.name as farmer_name, 
        u.email as farmer_email, 
        u.phone as farmer_phone, 
        u.area as farmer_area 
      FROM product p 
      JOIN user u ON p.farmer_id = u.id 
      WHERE p.id = ?`,
      [req.params.id]
    );
    
    if (product.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    const p = product[0];
    p.image_url = p.image_source === 'unsplash' 
      ? p.image_url 
      : p.image_url 
        ? `http://localhost:5000/static/uploads/products/${p.image_url}` 
        : null;
    
    res.json(p);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  let { name, price, quantity, unit, category, season, sourceLanguage } = req.body;
  const farmer_id = req.user.id;

  try {
    if (sourceLanguage && sourceLanguage !== 'en') {
      try {
        const nameResult = await translate(name, { to: 'en' });
        const categoryResult = await translate(category, { to: 'en' });
        name = nameResult.text;
        category = categoryResult.text;
      } catch (transErr) {
        console.error('Auto-translation failed during update:', transErr);
      }
    }

    const [existing] = await db.execute('SELECT * FROM product WHERE id = ? AND farmer_id = ?', [req.params.id, farmer_id]);
    if (existing.length === 0) {
      return res.status(403).json({ message: 'Unauthorized or product not found' });
    }

    const image_url = req.file ? req.file.filename : null;
    const image_source = req.file ? 'upload' : null;

    let sql = 'UPDATE product SET name=?, price=?, quantity=?, unit=?, category=?, season=?';
    let params = [name, price, quantity, unit, category, season];

    if (image_url) {
      sql += ', image_url = ?, image_source = ?';
      params.push(image_url, image_source);
    }

    sql += ' WHERE id=?';
    params.push(req.params.id);

    await db.execute(sql, params);

    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [result] = await db.execute('DELETE FROM product WHERE id = ? AND farmer_id = ?', [req.params.id, farmer_id]);
    if (result.affectedRows === 0) {
      return res.status(403).json({ message: 'Unauthorized or product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/products/my-products — returns only the logged-in farmer's products
exports.getMyProducts = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [products] = await db.execute(
      'SELECT * FROM product WHERE farmer_id = ? ORDER BY id DESC',
      [farmer_id]
    );
    const productsWithUrl = products.map(p => ({
      ...p,
      image_url: p.image_source === 'unsplash'
        ? p.image_url
        : p.image_url
          ? `http://localhost:5000/static/uploads/products/${p.image_url}`
          : null
    }));
    res.json(productsWithUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
