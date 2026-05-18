const db = require('../config/db');

// POST /api/reviews - Submit a review
exports.submitReview = async (req, res) => {
  const { order_id, product_id, rating, comment } = req.body;
  const consumer_id = req.user.id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Invalid rating. Must be between 1 and 5.' });
  }

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    // 1. Verify order exists, belongs to consumer, and is Paid
    const [order] = await connection.execute(
      'SELECT id FROM orders WHERE id = ? AND consumer_id = ? AND payment_status = "completed"',
      [order_id, consumer_id]
    );

    if (order.length === 0) {
      await connection.rollback();
      return res.status(403).json({ message: 'Order not found or payment not completed' });
    }

    // 2. Check if review already exists
    const [existing] = await connection.execute(
      'SELECT id FROM reviews WHERE order_id = ?',
      [order_id]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Review already submitted for this order' });
    }

    // 3. Insert review
    await connection.execute(
      'INSERT INTO reviews (order_id, product_id, consumer_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [order_id, product_id, consumer_id, rating, comment]
    );

    // 4. Recalculate average rating for product
    // Formula: (sum of all ratings) / (count of all ratings)
    const [ratingStats] = await connection.execute(
      'SELECT AVG(rating) as avg_rating FROM reviews WHERE product_id = ?',
      [product_id]
    );
    
    const newAvg = ratingStats[0].avg_rating || 4.5; // Default to 4.5 if no reviews

    await connection.execute(
      'UPDATE product SET avg_rating = ? WHERE id = ?',
      [newAvg, product_id]
    );

    await connection.commit();
    res.status(201).json({ message: 'Review submitted successfully', avg_rating: newAvg });
  } catch (err) {
    await connection.rollback();
    console.error('Review submission error:', err);
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
};

// GET /api/reviews/product/:productId - Get reviews for a product
exports.getProductReviews = async (req, res) => {
  const { productId } = req.params;
  try {
    const [reviews] = await db.execute(
      `SELECT r.*, u.name as consumer_name 
       FROM reviews r 
       JOIN user u ON r.consumer_id = u.id 
       WHERE r.product_id = ? 
       ORDER BY r.created_at DESC`,
      [productId]
    );

    const [avg] = await db.execute(
      'SELECT AVG(rating) as average FROM reviews WHERE product_id = ?',
      [productId]
    );

    res.json({ 
      reviews, 
      average: parseFloat(avg[0].average || 4.5).toFixed(1) 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
