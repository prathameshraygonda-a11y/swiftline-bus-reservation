const express = require('express');
const { z } = require('zod');
const { authenticate, requireUser } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const bookingService = require('../services/booking.service');

const router = express.Router();

const createBookingSchema = z.object({
  scheduleId: z.coerce.number().int().positive(),
  seatNumbers: z.array(z.string().min(1).max(10)).min(1).max(10),
  passengerName: z.string().min(2).max(120),
  passengerEmail: z.string().email().max(160),
  passengerPhone: z.string().min(6).max(30),
  paymentMethod: z.enum(['card', 'upi', 'netbanking', 'wallet']).default('card'),
});

const cancelBookingSchema = z.object({
  reason: z.string().max(300).optional(),
});

router.post('/', authenticate, requireUser, validate(createBookingSchema), async (req, res, next) => {
  try {
    const booking = await bookingService.createBooking({
      userId: req.user.id,
      ...req.body,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

router.get('/my', authenticate, requireUser, async (req, res, next) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(Number(req.params.id), req.user);
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', authenticate, validate(cancelBookingSchema), async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(
      Number(req.params.id),
      req.user,
      req.body.reason
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
