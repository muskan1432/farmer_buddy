const db = require('../config/db');

// POST /api/orders - Create multiple orders from cart
exports.placeOrder = async (req, res) => {
  const { items } = req.body; // Array of { product_id, quantity }
  const consumer_id = req.user.id;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'No items in order' });
  }

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    for (const item of items) {
      // 1. Create order
      const [result] = await connection.execute(
        'INSERT INTO orders (consumer_id, product_id, quantity, status) VALUES (?, ?, ?, "Placed")',
        [consumer_id, item.product_id, item.quantity]
      );

      const order_id = result.insertId;

      // 2. Log initial status
      await connection.execute(
        'INSERT INTO order_status_log (order_id, status) VALUES (?, "Placed")',
        [order_id]
      );

      // 3. Reduce product quantity
      await connection.execute(
        'UPDATE product SET quantity = quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // 4. Clear only active cart items (keep saved for later)
    await connection.execute('DELETE FROM cart WHERE consumer_id = ? AND saved_for_later = FALSE', [consumer_id]);

    await connection.commit();
    res.status(201).json({ message: 'Order placed successfully' });
  } catch (err) {
    await connection.rollback();
    console.error('Order placement error:', err);
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
};

// GET /api/orders/consumer - Get all orders for consumer
exports.getConsumerOrders = async (req, res) => {
  const consumer_id = req.user.id;
  try {
    const [orders] = await db.execute(
      `SELECT o.*, p.name as product_name, p.price, p.unit, p.image_url, p.image_source, 
              u.name as farmer_name,
              r.rating as review_rating, r.comment as review_comment
       FROM orders o 
       LEFT JOIN product p ON o.product_id = p.id 
       LEFT JOIN user u ON p.farmer_id = u.id 
       LEFT JOIN reviews r ON r.order_id = o.id
       WHERE o.consumer_id = ? 
       ORDER BY o.created_at DESC`,
      [consumer_id]
    );

    console.log(`[DEBUG] Fetched ${orders.length} orders for consumer ${consumer_id}`);

    // Fetch status timeline and format image URL
    for (let order of orders) {
      order.image_url = order.image_source === 'unsplash' 
        ? order.image_url 
        : order.image_url 
          ? `http://localhost:5000/static/uploads/products/${order.image_url}` 
          : null;
      
      const [logs] = await db.execute(
        'SELECT status, updated_at FROM order_status_log WHERE order_id = ? ORDER BY updated_at ASC',
        [order.id]
      );
      order.status_timeline = logs;
    }

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/orders/farmer - Get all orders for farmer
exports.getFarmerOrders = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [orders] = await db.execute(
      `SELECT o.*,
              p.name as product_name, p.price as product_price, p.unit, p.image_url, p.image_source,
              u.name as consumer_name, u.phone as consumer_phone, u.area as consumer_area,
              r.rating as review_rating, r.comment as review_comment
       FROM orders o
       JOIN product p ON o.product_id = p.id
       JOIN user u ON o.consumer_id = u.id
       LEFT JOIN reviews r ON r.order_id = o.id
       WHERE p.farmer_id = ?
       ORDER BY o.created_at DESC`,
      [farmer_id]
    );

    for (let order of orders) {
      order.image_url = order.image_source === 'unsplash' 
        ? order.image_url 
        : order.image_url 
          ? `http://localhost:5000/static/uploads/products/${order.image_url}` 
          : null;
    }

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/orders/:id/status - Update order status (Farmer)
exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  const order_id = req.params.id;
  const farmer_id = req.user.id;

  try {
    // Verify farmer owns the product in this order
    const [orderCheck] = await db.execute(
      'SELECT o.id FROM orders o JOIN product p ON o.product_id = p.id WHERE o.id = ? AND p.farmer_id = ?',
      [order_id, farmer_id]
    );

    if (orderCheck.length === 0) {
      return res.status(403).json({ message: 'Unauthorized to update this order' });
    }

    // Update status and log
    await db.execute('UPDATE orders SET status = ? WHERE id = ?', [status, order_id]);
    await db.execute('INSERT INTO order_status_log (order_id, status) VALUES (?, ?)', [order_id, status]);

    res.json({ message: 'Order status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/orders/:id/payment - Complete payment (Consumer)
exports.completePayment = async (req, res) => {
  const order_id = req.params.id;
  const consumer_id = req.user.id;

  try {
    const [result] = await db.execute(
      'UPDATE orders SET payment_status = "completed" WHERE id = ? AND consumer_id = ? AND status = "Delivered"',
      [order_id, consumer_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Order not found, not delivered, or already paid' });
    }

    res.json({ message: 'Payment completed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/orders/:id - Cancel order (Consumer)
exports.cancelOrder = async (req, res) => {
  const order_id = req.params.id;
  const consumer_id = req.user.id;

  try {
    const [orderCheck] = await db.execute(
      'SELECT * FROM orders WHERE id = ? AND consumer_id = ? AND status = "Placed"',
      [order_id, consumer_id]
    );

    if (orderCheck.length === 0) {
      return res.status(403).json({ message: 'Order not found or cannot be cancelled' });
    }

    await db.execute('UPDATE orders SET status = "Cancelled" WHERE id = ?', [order_id]);
    await db.execute('INSERT INTO order_status_log (order_id, status) VALUES (?, "Cancelled")', [order_id]);

    res.json({ message: 'Order cancelled successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
