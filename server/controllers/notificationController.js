const db = require('../config/db');

// Notifications
exports.createNotification = async (req, res) => {
  const { user_id, message } = req.body;
  const uid = user_id || req.user?.id;
  if (!uid || !message) return res.status(400).json({ error: 'user_id and message are required' });
  try {
    await db.execute(
      'INSERT INTO notifications (user_id, message, is_read, created_at) VALUES (?, ?, FALSE, NOW())',
      [uid, message]
    );
    res.status(201).json({ message: 'Notification created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const [notifications] = await db.execute(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY is_read ASC, created_at DESC',
      [req.params.userId]
    );
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    await db.execute('UPDATE notifications SET is_read = TRUE WHERE id = ?', [req.params.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.readAll = async (req, res) => {
  try {
    await db.execute('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.params.userId]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Reviews
exports.addReview = async (req, res) => {
  const { order_id, rating, comment } = req.body;
  const consumer_id = req.user.id;
  try {
    const [order] = await db.execute('SELECT * FROM orders WHERE id = ? AND consumer_id = ? AND status = "Delivered"', [order_id, consumer_id]);
    if (order.length === 0) return res.status(400).json({ message: 'Can only review delivered orders' });

    const [existing] = await db.execute('SELECT * FROM reviews WHERE order_id = ?', [order_id]);
    if (existing.length > 0) return res.status(400).json({ message: 'Review already exists for this order' });

    await db.execute(
      'INSERT INTO reviews (order_id, consumer_id, rating, comment) VALUES (?, ?, ?, ?)',
      [order_id, consumer_id, rating, comment]
    );
    res.status(201).json({ message: 'Review added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getProductReviews = async (req, res) => {
  try {
    const [reviews] = await db.execute(
      'SELECT r.*, u.name as consumer_name FROM reviews r JOIN user u ON r.consumer_id = u.id JOIN orders o ON r.order_id = o.id WHERE o.product_id = ?',
      [req.params.productId]
    );
    const [avg] = await db.execute('SELECT AVG(rating) as average FROM reviews r JOIN orders o ON r.order_id = o.id WHERE o.product_id = ?', [req.params.productId]);
    res.json({ reviews, average: avg[0].average });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
