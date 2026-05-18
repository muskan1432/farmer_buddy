const db = require('../config/db');

// ─── GET /api/analytics/dashboard-stats ──────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [productsRow] = await db.execute(
      'SELECT COUNT(*) AS total FROM product WHERE farmer_id = ?',
      [farmer_id]
    );

    const [ordersRow] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM orders o
       JOIN product p ON o.product_id = p.id
       WHERE p.farmer_id = ?
         AND o.status NOT IN ('Delivered', 'Cancelled')`,
      [farmer_id]
    );

    // Delivered revenue (status = 'Delivered' only)
    const [deliveredRevenueRow] = await db.execute(
      `SELECT COALESCE(SUM(o.quantity * p.price), 0) AS total
       FROM orders o
       JOIN product p ON o.product_id = p.id
       WHERE p.farmer_id = ?
         AND o.status = 'Delivered'`,
      [farmer_id]
    );

    // Accepted revenue (Confirmed + Dispatched + Delivered)
    const [acceptedRevenueRow] = await db.execute(
      `SELECT COALESCE(SUM(o.quantity * p.price), 0) AS total
       FROM orders o
       JOIN product p ON o.product_id = p.id
       WHERE p.farmer_id = ?
         AND o.status IN ('Confirmed', 'Dispatched', 'Delivered')`,
      [farmer_id]
    );

    const [alertsRow] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM godown_assignments ga
       JOIN godowns g ON ga.godown_id = g.id
       WHERE ga.farmer_id = ?
         AND g.total_capacity > 0
         AND (g.current_stock / g.total_capacity) > 0.85`,
      [farmer_id]
    );

    res.json({
      total_products:   productsRow[0].total,
      pending_orders:   ordersRow[0].total,
      total_revenue:    parseFloat(deliveredRevenueRow[0].total),   // delivered only
      accepted_revenue: parseFloat(acceptedRevenueRow[0].total),    // all non-cancelled
      godown_alerts:    alertsRow[0].total
    });
  } catch (err) {
    console.error('dashboard-stats error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── Existing endpoints (kept intact) ────────────────────────────────────────
exports.getRevenue = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [data] = await db.execute('SELECT * FROM view_monthly_revenue WHERE farmer_id = ?', [farmer_id]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getTopProducts = async (req, res) => {
  try {
    const [data] = await db.execute('SELECT * FROM view_top_products');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBySeason = async (req, res) => {
  try {
    const [data] = await db.execute('SELECT * FROM view_sales_by_season');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getOrderStatus = async (req, res) => {
  try {
    const [data] = await db.execute('SELECT * FROM view_order_status_breakdown');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getCategoryAverages = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT
         category,
         ROUND(AVG(price), 2) AS avg_price,
         COUNT(*) AS product_count
       FROM product
       WHERE category IS NOT NULL AND quantity > 0
       GROUP BY category
       ORDER BY product_count DESC
       LIMIT 5`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ─── Farmer product revenue summary (for PriceTrendsReport) ──────────────────
exports.getProductRevenueSummary = async (req, res) => {
  const farmer_id = req.user.id;
  try {
    const [rows] = await db.execute(
      `SELECT
         p.id,
         p.name,
         p.category,
         p.price,
         p.unit,
         COALESCE(SUM(o.quantity), 0)          AS total_quantity_sold,
         COALESCE(SUM(o.quantity * p.price), 0) AS total_revenue
       FROM product p
       LEFT JOIN orders o ON o.product_id = p.id AND o.status = 'Delivered'
       WHERE p.farmer_id = ?
       GROUP BY p.id, p.name, p.category, p.price, p.unit
       ORDER BY total_revenue DESC`,
      [farmer_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};