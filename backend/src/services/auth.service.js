const { query } = require('../config/db');
const { hashPassword, verifyPassword } = require('../utils/hash');
const { signToken } = require('../utils/jwt');
const { AppError } = require('../middleware/errorHandler');

async function registerUser({ fullName, email, phone, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE LOWER(email) = $1', [normalizedEmail]);
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await hashPassword(password);
  const result = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'user')
     RETURNING id, full_name, email, phone, role, is_active, created_at`,
    [fullName.trim(), normalizedEmail, phone.trim(), passwordHash]
  );

  const user = result.rows[0];
  const token = signToken({ id: user.id, email: user.email, role: user.role, accountType: 'user' });
  return {
    token,
    user: {
      ...user,
      accountType: 'user',
    },
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const result = await query(
    `SELECT id, full_name, email, phone, password_hash, role, is_active, created_at
     FROM users WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = result.rows[0];
  if (!user.is_active) {
    throw new AppError('Your account has been suspended. Please contact support.', 403);
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role, accountType: 'user' });
  const { password_hash: _omit, ...safeUser } = user;
  return {
    token,
    user: {
      ...safeUser,
      accountType: 'user',
    },
  };
}

async function loginAdmin({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const result = await query(
    `SELECT id, full_name, email, password_hash, role, is_active, created_at
     FROM admin WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid admin credentials', 401);
  }

  const admin = result.rows[0];
  if (!admin.is_active) {
    throw new AppError('Admin account is inactive', 403);
  }

  const valid = await verifyPassword(password, admin.password_hash);
  if (!valid) {
    throw new AppError('Invalid admin credentials', 401);
  }

  const token = signToken({ id: admin.id, email: admin.email, role: admin.role, accountType: 'admin' });
  const { password_hash: _omit, ...safeAdmin } = admin;
  return {
    token,
    user: {
      ...safeAdmin,
      accountType: 'admin',
    },
  };
}

async function updateUserProfile(userId, { fullName, phone, currentPassword, newPassword }) {
  const existing = await query('SELECT * FROM users WHERE id = $1', [userId]);
  if (existing.rows.length === 0) {
    throw new AppError('User not found', 404);
  }
  const user = existing.rows[0];

  let newHash = user.password_hash;
  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password', 400);
    }
    const matches = await verifyPassword(currentPassword, user.password_hash);
    if (!matches) {
      throw new AppError('Current password is incorrect', 400);
    }
    newHash = await hashPassword(newPassword);
  }

  const updated = await query(
    `UPDATE users
     SET full_name = $1, phone = $2, password_hash = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING id, full_name, email, phone, role, is_active, created_at, updated_at`,
    [fullName?.trim() || user.full_name, phone?.trim() || user.phone, newHash, userId]
  );

  return {
    ...updated.rows[0],
    accountType: 'user',
  };
}

module.exports = {
  registerUser,
  loginUser,
  loginAdmin,
  updateUserProfile,
};
