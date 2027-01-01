const express = require('express');
const scheduleService = require('../services/schedule.service');

const router = express.Router();

router.get('/search', async (req, res, next) => {
  try {
    const { source, destination, date, busType } = req.query;
    const schedules = await scheduleService.searchSchedules({ source, destination, date, busType });
    res.json({ schedules });
  } catch (err) {
    next(err);
  }
});

router.get('/featured', async (_req, res, next) => {
  try {
    const schedules = await scheduleService.searchSchedules({});
    res.json({ schedules: schedules.slice(0, 8) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const schedule = await scheduleService.getScheduleDetails(Number(req.params.id));
    res.json({ schedule });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/seats', async (req, res, next) => {
  try {
    const data = await scheduleService.getScheduleSeats(Number(req.params.id));
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
