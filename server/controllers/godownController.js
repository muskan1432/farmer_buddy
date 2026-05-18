const db = require('../config/db');

// ─── GET /api/godowns?area=<area> ─────────────────────────────────────────────
// Case-insensitive partial match on area. Returns { godowns, areaMatch }
exports.getGodowns = async (req, res) => {
  try {
    const { area } = req.query;
    const cleanArea = (area || '').trim().toLowerCase();

    // Fetch all godowns with occupancy calculation
    const [allGodowns] = await db.execute(
      `SELECT
         g.*,
         CASE WHEN g.total_capacity > 0
              THEN ROUND((g.current_stock / g.total_capacity) * 100, 2)
              ELSE 0
         END AS occupancy_percentage
       FROM godowns g`
    );

    if (allGodowns.length === 0) {
      return res.json({ godowns: [], areaMatch: false });
    }

    // Fuzzy match helper for common city name variations
    const isLocal = (godownArea, targetArea) => {
      const g = godownArea.toLowerCase();
      const t = targetArea.toLowerCase();
      if (g.includes(t) || t.includes(g)) return true;
      // Common aliases
      if ((t.includes('bangalore') || t.includes('bengaluru')) && 
          (g.includes('bangalore') || g.includes('bengaluru'))) return true;
      return false;
    };

    // Sort by area match
    const sorted = [...allGodowns].sort((a, b) => {
      const aMatch = isLocal(a.area, cleanArea) ? 1 : 0;
      const bMatch = isLocal(b.area, cleanArea) ? 1 : 0;
      return bMatch - aMatch;
    });

    const localGodowns = sorted.filter(g => isLocal(g.area, cleanArea));
    const areaMatch = localGodowns.length > 0;

    // Always show at least 4 godowns if they exist in the DB
    const result = sorted.slice(0, 4);

    res.json({ 
      godowns: result, 
      areaMatch: areaMatch
    });
  } catch (err) {
    console.error('getGodowns error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── POST /api/godowns/assign ─────────────────────────────────────────────────
// Body: { godown_id, product_id, quantity }
exports.assignGodown = async (req, res) => {
  const { godown_id, product_id, quantity } = req.body;
  const farmer_id = req.user.id;
  try {
    if (!godown_id || !product_id || !quantity) {
      return res.status(400).json({ error: 'godown_id, product_id and quantity are required' });
    }

    // Check available space
    const [godownRows] = await db.execute(
      'SELECT * FROM godowns WHERE id = ?', [godown_id]
    );
    if (godownRows.length === 0) return res.status(404).json({ error: 'Godown not found' });

    const godown = godownRows[0];
    const available = godown.total_capacity - godown.current_stock;
    if (quantity > available) {
      return res.status(400).json({ error: `Only ${available} kg space available in this godown` });
    }

    // Insert assignment
    await db.execute(
      'INSERT INTO godown_assignments (farmer_id, godown_id, product_id, quantity_stored, assigned_date) VALUES (?, ?, ?, ?, NOW())',
      [farmer_id, godown_id, product_id, quantity]
    );

    // Update godown current_stock
    await db.execute(
      'UPDATE godowns SET current_stock = current_stock + ? WHERE id = ?',
      [quantity, godown_id]
    );

    // Check if godown is now > 85% full and auto-create notification
    const [updated] = await db.execute('SELECT * FROM godowns WHERE id = ?', [godown_id]);
    const occ = updated[0].total_capacity > 0
      ? updated[0].current_stock / updated[0].total_capacity
      : 0;

    if (occ > 0.85) {
      await db.execute(
        'INSERT INTO notifications (user_id, message, is_read, created_at) VALUES (?, ?, FALSE, NOW())',
        [farmer_id, `Warning: Godown ${updated[0].name} is over 85% full. Please arrange to move your produce.`]
      );
    }

    res.json({ message: 'Godown space assigned successfully!' });
  } catch (err) {
    console.error('assignGodown error:', err);
    res.status(400).json({ error: err.message });
  }
};

// ─── DELETE /api/godowns/release/:assignmentId ───────────────────────────────
exports.releaseGodown = async (req, res) => {
  try {
    // Get assignment to restore stock
    const [rows] = await db.execute(
      'SELECT * FROM godown_assignments WHERE id = ?', [req.params.assignmentId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Assignment not found' });

    const { godown_id, quantity_stored } = rows[0];

    await db.execute('DELETE FROM godown_assignments WHERE id = ?', [req.params.assignmentId]);
    await db.execute(
      'UPDATE godowns SET current_stock = GREATEST(current_stock - ?, 0) WHERE id = ?',
      [quantity_stored, godown_id]
    );

    res.json({ message: 'Godown assignment released successfully' });
  } catch (err) {
    console.error('releaseGodown error:', err);
    res.status(400).json({ error: err.message });
  }
};

// ─── GET /api/godowns/farmer/:farmerId ───────────────────────────────────────
// Returns full details: godown name, product name, occupancy %, days since assigned
exports.getFarmerAssignments = async (req, res) => {
  try {
    const [assignments] = await db.execute(
      `SELECT
         ga.id,
         ga.farmer_id,
         ga.godown_id,
         ga.product_id,
         ga.quantity_stored,
         ga.assigned_date,
         DATEDIFF(NOW(), ga.assigned_date) AS days_since_assigned,
         g.name        AS godown_name,
         g.area        AS godown_area,
         g.current_stock,
         g.total_capacity,
         CASE WHEN g.total_capacity > 0
              THEN ROUND((g.current_stock / g.total_capacity) * 100, 2)
              ELSE 0
         END           AS occupancy_percentage,
         p.name        AS product_name,
         p.price       AS product_price
       FROM godown_assignments ga
       JOIN godowns g  ON ga.godown_id  = g.id
       JOIN product p  ON ga.product_id = p.id
       WHERE ga.farmer_id = ?
       ORDER BY ga.assigned_date DESC`,
      [req.params.farmerId]
    );
    res.json(assignments);
  } catch (err) {
    console.error('getFarmerAssignments error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── POST /api/notifications (convenience used by frontend) ──────────────────
// The notification routes file already handles POST through notificationController.
// This helper is called internally from assignGodown — no separate export needed.
