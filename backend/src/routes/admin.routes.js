const express = require('express');
const { z } = require('zod');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const adminService = require('../services/admin.service');
const scheduleService = require('../services/schedule.service');

const router = express.Router();

router.use(authenticate, requireAdmin);

const busSchema = z.object({
  busNumber: z.string().min(2).max(40),
  busName: z.string().min(2).max(120),
  busType: z.enum(['AC Sleeper', 'AC Seater', 'Executive Shuttle', 'Express Coach', 'Standard']),
  operatorName: z.string().min(2).max(120).optional(),
  totalSeats: z.coerce.number().int().min(8).max(60),
  cols: z.coerce.number().int().min(2).max(6).optional(),
  amenities: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const busUpdateSchema = busSchema.partial();

const routeSchema = z.object({
  source: z.string().min(2).max(100),
  destination: z.string().min(2).max(100),
  distanceKm: z.coerce.number().positive(),
  estimatedDurationMinutes: z.coerce.number().int().positive(),
  baseFare: z.coerce.number().nonnegative(),
  isActive: z.boolean().optional(),
});

const routeUpdateSchema = routeSchema.partial();

const scheduleSchema = z.object({
  busId: z.coerce.number().int().positive(),
  routeId: z.coerce.number().int().positive(),
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/),
  pricePerSeat: z.coerce.number().positive(),
});

const scheduleUpdateSchema = z.object({
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  pricePerSeat: z.coerce.number().positive().optional(),
  status: z.enum(['scheduled', 'departed', 'cancelled', 'completed']).optional(),
});

const seatStatusSchema = z.object({
  status: z.enum(['available', 'blocked']),
});

const userStatusSchema = z.object({
  isActive: z.boolean(),
});

router.get('/stats', async (_req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// Buses
router.get('/buses', async (_req, res, next) => {
  try {
    const buses = await adminService.listBuses();
    res.json({ buses });
  } catch (err) {
    next(err);
  }
});

router.post('/buses', validate(busSchema), async (req, res, next) => {
  try {
    const bus = await adminService.createBus(req.body);
    res.status(201).json({ bus });
  } catch (err) {
    next(err);
  }
});

router.put('/buses/:id', validate(busUpdateSchema), async (req, res, next) => {
  try {
    const bus = await adminService.updateBus(Number(req.params.id), req.body);
    res.json({ bus });
  } catch (err) {
    next(err);
  }
});

router.delete('/buses/:id', async (req, res, next) => {
  try {
    const result = await adminService.deleteBus(Number(req.params.id));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Routes
router.get('/routes', async (_req, res, next) => {
  try {
    const routes = await adminService.listRoutes();
    res.json({ routes });
  } catch (err) {
    next(err);
  }
});

router.post('/routes', validate(routeSchema), async (req, res, next) => {
  try {
    const route = await adminService.createRoute(req.body);
    res.status(201).json({ route });
  } catch (err) {
    next(err);
  }
});

router.put('/routes/:id', validate(routeUpdateSchema), async (req, res, next) => {
  try {
    const route = await adminService.updateRoute(Number(req.params.id), req.body);
    res.json({ route });
  } catch (err) {
    next(err);
  }
});

router.delete('/routes/:id', async (req, res, next) => {
  try {
    const result = await adminService.deleteRoute(Number(req.params.id));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Schedules & Seats
router.get('/schedules', async (_req, res, next) => {
  try {
    const schedules = await adminService.listSchedules();
    res.json({ schedules });
  } catch (err) {
    next(err);
  }
});

router.post('/schedules', validate(scheduleSchema), async (req, res, next) => {
  try {
    const schedule = await adminService.createSchedule(req.body);
    res.status(201).json({ schedule });
  } catch (err) {
    next(err);
  }
});

router.put('/schedules/:id', validate(scheduleUpdateSchema), async (req, res, next) => {
  try {
    const schedule = await adminService.updateSchedule(Number(req.params.id), req.body);
    res.json({ schedule });
  } catch (err) {
    next(err);
  }
});

router.delete('/schedules/:id', async (req, res, next) => {
  try {
    const result = await adminService.deleteSchedule(Number(req.params.id));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/schedules/:id/seats', async (req, res, next) => {
  try {
    const data = await scheduleService.getScheduleSeats(Number(req.params.id));
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/schedules/:id/seats/:seatNumber',
  validate(seatStatusSchema),
  async (req, res, next) => {
    try {
      const seat = await adminService.updateSeatAvailability(
        Number(req.params.id),
        req.params.seatNumber,
        req.body.status
      );
      res.json({ seat });
    } catch (err) {
      next(err);
    }
  }
);

// Bookings, Cancellations & Users
router.get('/bookings', async (_req, res, next) => {
  try {
    const bookings = await adminService.listAllBookings();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/cancellations', async (_req, res, next) => {
  try {
    const cancellations = await adminService.listCancellations();
    res.json({ cancellations });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await adminService.listUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', validate(userStatusSchema), async (req, res, next) => {
  try {
    const user = await adminService.toggleUserStatus(Number(req.params.id), req.body.isActive);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
