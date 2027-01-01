const { verifyToken } = require('../utils/jwt');
const { query } = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication token is required' });
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);

    if (decoded.accountType === 'admin') {
      const result = await query(
        'SELECT id, full_name, email, role, is_active FROM admin WHERE id = $1',
        [decoded.id]
      );
      if (result.rows.length === 0 || !result.rows[0].is_active) {
        return res.status(401).json({ error: 'Admin account is invalid or inactive' });
      }
      req.user = {
        ...result.rows[0],
        accountType: 'admin',
      };
      return next();
    }

    const result = await query(
      'SELECT id, full_name, email, phone, role, is_active FROM users WHERE id = $1',
      [decoded.id]
    );
    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({ error: 'User account is invalid or suspended' });
    }
    req.user = {
      ...result.rows[0],
      accountType: 'user',
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.accountType !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}

function requireUser(req, res, next) {
  if (!req.user || req.user.accountType !== 'user') {
    return res.status(403).json({ error: 'Passenger user access required' });
  }
  return next();
}

module.exports = {
  authenticate,
  requireAdmin,
  requireUser,
};
