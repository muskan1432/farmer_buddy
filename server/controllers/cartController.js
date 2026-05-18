const db = require('../config/db');

// GET /api/cart - fetch all cart items for logged-in consumer
exports.getCart = async (req, res) => {
  const consumer_id = req.user.id;
  try {
    const [cartItems] = await db.execute(
      `SELECT c.id, c.product_id, c.quantity, c.saved_for_later, p.name, p.price, p.unit, p.farmer_id, p.image_url 
       FROM cart c 
       JOIN product p ON c.product_id = p.id 
       WHERE c.consumer_id = ?`,
      [consumer_id]
    );

    const itemsWithImages = cartItems.map(item => ({
      ...item,
      image_url: item.image_url ? `http://localhost:5000/static/uploads/products/${item.image_url}` : null
    }));

    res.json(itemsWithImages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/cart - add item to cart
exports.addToCart = async (req, res) => {
  const { product_id, quantity } = req.body;
  const consumer_id = req.user.id;
  try {
    // ON DUPLICATE KEY UPDATE handles if item already exists
    await db.execute(
      `INSERT INTO cart (consumer_id, product_id, quantity) 
       VALUES (?, ?, ?) 
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [consumer_id, product_id, quantity]
    );
    res.status(201).json({ message: 'Item added to cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/cart/:id - update quantity
exports.updateQuantity = async (req, res) => {
  const { quantity } = req.body;
  const { id } = req.params;
  const consumer_id = req.user.id;
  try {
    if (quantity <= 0) {
      await db.execute('DELETE FROM cart WHERE id = ? AND consumer_id = ?', [id, consumer_id]);
      return res.json({ message: 'Item removed from cart' });
    }
    await db.execute(
      'UPDATE cart SET quantity = ? WHERE id = ? AND consumer_id = ?',
      [quantity, id, consumer_id]
    );
    res.json({ message: 'Quantity updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/cart/:id - remove single item
exports.removeFromCart = async (req, res) => {
  const { id } = req.params;
  const consumer_id = req.user.id;
  try {
    await db.execute('DELETE FROM cart WHERE id = ? AND consumer_id = ?', [id, consumer_id]);
    res.json({ message: 'Item removed from cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/cart - clear entire cart
exports.clearCart = async (req, res) => {
  const consumer_id = req.user.id;
  try {
    await db.execute('DELETE FROM cart WHERE consumer_id = ?', [consumer_id]);
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/cart/:id/save - set saved_for_later = TRUE
exports.saveForLater = async (req, res) => {
  const { id } = req.params;
  const consumer_id = req.user.id;
  try {
    await db.execute(
      'UPDATE cart SET saved_for_later = TRUE WHERE id = ? AND consumer_id = ?',
      [id, consumer_id]
    );
    res.json({ message: 'Item saved for later' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/cart/:id/move-to-cart - set saved_for_later = FALSE
exports.moveToCart = async (req, res) => {
  const { id } = req.params;
  const consumer_id = req.user.id;
  try {
    await db.execute(
      'UPDATE cart SET saved_for_later = FALSE WHERE id = ? AND consumer_id = ?',
      [id, consumer_id]
    );
    res.json({ message: 'Item moved to cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
