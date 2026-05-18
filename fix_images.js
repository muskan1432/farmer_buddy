const db = require('./config/db');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, 'static/uploads/products');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

async function migrateImages() {
  const [products] = await db.query('SELECT * FROM product WHERE image_url LIKE "auto-%" OR image_url LIKE "fixed-%" OR image_source = "unsplash"');
  
  for (const product of products) {
    console.log('Fixing image for:', product.name);
    try {
      // Small delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 1000));
      
      const searchRes = await axios.get('https://en.wikipedia.org/w/api.php', {
        params: { action: 'query', list: 'search', srsearch: product.name, format: 'json' },
        headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
        timeout: 5000
      });
      
      if (!searchRes.data.query.search || searchRes.data.query.search.length === 0) continue;
      const title = searchRes.data.query.search[0].title;
      
      const imgRes = await axios.get('https://en.wikipedia.org/w/api.php', {
        params: { action: 'query', prop: 'pageimages', format: 'json', piprop: 'original', titles: title },
        headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
        timeout: 5000
      });
      
      const pages = imgRes.data.query.pages;
      const pageId = Object.keys(pages)[0];
      if (pageId === '-1' || !pages[pageId].original) continue;
      
      const imageUrl = pages[pageId].original.source;
      const response = await axios({ 
        url: imageUrl, 
        method: 'GET', 
        responseType: 'stream', 
        headers: { 'User-Agent': 'AgroConnect/1.0 (contact@agroconnect.com)' },
        timeout: 10000 
      });
      
      const filename = `wiki-${Date.now()}-${product.name.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      const writer = fs.createWriteStream(path.join(uploadDir, filename));
      response.data.pipe(writer);
      
      await new Promise((resolve) => {
        writer.on('finish', resolve);
        writer.on('error', resolve);
      });
      
      await db.query('UPDATE product SET image_url = ?, image_source = ? WHERE id = ?', [filename, 'upload', product.id]);
      console.log('Successfully updated image for', product.name);
    } catch (e) {
      console.error('Error on', product.name, e.message);
    }
  }
  process.exit(0);
}
migrateImages();
