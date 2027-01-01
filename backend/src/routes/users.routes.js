const express = require('express');
const { z } = require('zod');
const { authenticate, requireUser } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const authService = require('../services/auth.service');

const router = express.Router();

const updateProfileSchema = z
  .object({
    fullName: z.string().min(2).max(120).optional(),
    phone: z.string().min(6).max(30).optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(6).max(100).optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: 'Current password is required when changing password',
    path: ['currentPassword'],
  });

router.get('/profile', authenticate, requireUser, (req, res) => {
  res.json({ profile: req.user });
});

router.put('/profile', authenticate, requireUser, validate(updateProfileSchema), async (req, res, next) => {
  try {
    const updated = await authService.updateUserProfile(req.user.id, req.body);
    res.json({ profile: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
