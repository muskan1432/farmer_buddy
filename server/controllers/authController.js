const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer Setup for Profile Pictures
const uploadDir = path.join(__dirname, '../static/uploads/profiles');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `profile-${req.user.id}-${Date.now()}${path.extname(file.originalname)}`)
});

exports.uploadProfile = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) return cb(null, true);
    cb(new Error('Only .jpg and .jpeg images are allowed!'));
  }
});

exports.register = async (req, res) => {
  const { name, email, password, role, area, phone, language_pref } = req.body;

  try {
    const [existingUser] = await db.execute('SELECT * FROM user WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await db.execute(
      'INSERT INTO user (name, email, password, role, area, phone, language_pref) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, role, area, phone, language_pref || 'english']
    );

    const userId = result.insertId;

    // Create default notification preferences
    await db.execute('INSERT INTO notification_preferences (user_id) VALUES (?)', [userId]);

    const token = jwt.sign(
      { id: userId, role, name, area },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: { 
        id: userId, 
        name, 
        email, 
        role, 
        area, 
        phone, 
        language_pref: language_pref || 'english', 
        profile_picture: null 
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const [users] = await db.execute('SELECT * FROM user WHERE email = ?', [email]);
    if (users.length === 0) return res.status(400).json({ message: 'Invalid credentials' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // Update last login
    await db.execute('UPDATE user SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name, area: user.area },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        area: user.area,
        phone: user.phone,
        language_pref: user.language_pref,
        profile_picture: user.profile_picture ? `http://localhost:5000/static/uploads/profiles/${user.profile_picture}` : null,
        last_login: new Date()
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  const { name, phone, area, language_pref, deleteProfilePicture } = req.body;
  const userId = req.user.id;
  let profile_picture = req.file ? req.file.filename : null;

  try {
    if (deleteProfilePicture === 'true' || deleteProfilePicture === true) {
      const [existing] = await db.execute('SELECT profile_picture FROM user WHERE id = ?', [userId]);
      if (existing[0]?.profile_picture) {
        const oldPath = path.join(uploadDir, existing[0].profile_picture);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      await db.execute('UPDATE user SET profile_picture = NULL WHERE id = ?', [userId]);
      profile_picture = null;
    }

    let sql = 'UPDATE user SET name = ?, phone = ?, area = ?, language_pref = ?';
    let params = [name, phone, area, language_pref];

    if (profile_picture) {
      // Delete old pic if new one is uploaded
      const [existing] = await db.execute('SELECT profile_picture FROM user WHERE id = ?', [userId]);
      if (existing[0]?.profile_picture) {
        const oldPath = path.join(uploadDir, existing[0].profile_picture);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      
      sql += ', profile_picture = ?';
      params.push(profile_picture);
    }

    sql += ' WHERE id = ?';
    params.push(userId);

    await db.execute(sql, params);

    const [updated] = await db.execute('SELECT * FROM user WHERE id = ?', [userId]);
    const user = updated[0];

    res.json({
      message: 'Profile updated successfully',
      user: {
        ...user,
        profile_picture: user.profile_picture ? `http://localhost:5000/static/uploads/profiles/${user.profile_picture}` : null
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  try {
    const [users] = await db.execute('SELECT password FROM user WHERE id = ?', [userId]);
    const isMatch = await bcrypt.compare(currentPassword, users[0].password);
    if (!isMatch) return res.status(400).json({ message: 'Current password incorrect' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    await db.execute('UPDATE user SET password = ? WHERE id = ?', [hashedPassword, userId]);

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteAccount = async (req, res) => {
  const userId = req.user.id;
  try {
    await db.execute('DELETE FROM user WHERE id = ?', [userId]);
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Payment Methods
exports.getPaymentMethods = async (req, res) => {
  try {
    const [methods] = await db.execute('SELECT * FROM payment_methods WHERE user_id = ?', [req.user.id]);
    res.json(methods);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.addPaymentMethod = async (req, res) => {
  const { type, details } = req.body;
  try {
    await db.execute('INSERT INTO payment_methods (user_id, type, details) VALUES (?, ?, ?)', [req.user.id, type, JSON.stringify(details)]);
    res.json({ message: 'Payment method added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.removePaymentMethod = async (req, res) => {
  try {
    await db.execute('DELETE FROM payment_methods WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Payment method removed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.setDefaultPayment = async (req, res) => {
  try {
    await db.execute('UPDATE payment_methods SET is_default = FALSE WHERE user_id = ?', [req.user.id]);
    await db.execute('UPDATE payment_methods SET is_default = TRUE WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Default payment method set' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// Addresses
exports.getAddresses = async (req, res) => {
  try {
    const [addresses] = await db.execute('SELECT * FROM addresses WHERE user_id = ?', [req.user.id]);
    res.json(addresses);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.addAddress = async (req, res) => {
  const { full_name, phone, address_line1, address_line2, city, state, pincode, landmark } = req.body;
  try {
    // Check if this is the user's first address
    const [existing] = await db.execute('SELECT id FROM addresses WHERE user_id = ?', [req.user.id]);
    const is_default = existing.length === 0 ? 1 : 0;

    await db.execute(
      'INSERT INTO addresses (user_id, full_name, phone, address_line1, address_line2, city, state, pincode, landmark, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, full_name, phone, address_line1, address_line2, city, state, pincode, landmark, is_default]
    );
    res.json({ message: 'Address added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.updateAddress = async (req, res) => {
  const { full_name, phone, address_line1, address_line2, city, state, pincode, landmark } = req.body;
  const addressId = req.params.id;
  try {
    await db.execute(
      `UPDATE addresses SET 
       full_name = ?, phone = ?, address_line1 = ?, address_line2 = ?, 
       city = ?, state = ?, pincode = ?, landmark = ? 
       WHERE id = ? AND user_id = ?`,
      [full_name, phone, address_line1, address_line2, city, state, pincode, landmark, addressId, req.user.id]
    );
    res.json({ message: 'Address updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.removeAddress = async (req, res) => {
  try {
    await db.execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Address removed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.setDefaultAddress = async (req, res) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();
  try {
    await connection.execute('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [req.user.id]);
    const [result] = await connection.execute('UPDATE addresses SET is_default = TRUE WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    
    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Address not found' });
    }
    
    await connection.commit();
    res.json({ message: 'Default address set' });
  } catch (err) { 
    await connection.rollback();
    res.status(500).json({ error: err.message }); 
  } finally {
    connection.release();
  }
};

// Notification Preferences
exports.getNotifications = async (req, res) => {
  try {
    const [prefs] = await db.execute('SELECT * FROM notification_preferences WHERE user_id = ?', [req.user.id]);
    res.json(prefs[0] || {});
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.updateNotifications = async (req, res) => {
  const { order_updates, promotions, price_alerts, new_products, ai_tips } = req.body;
  try {
    await db.execute(
      `UPDATE notification_preferences SET 
       order_updates = ?, promotions = ?, price_alerts = ?, new_products = ?, ai_tips = ? 
       WHERE user_id = ?`,
      [order_updates, promotions, price_alerts, new_products, ai_tips, req.user.id]
    );
    res.json({ message: 'Preferences updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
