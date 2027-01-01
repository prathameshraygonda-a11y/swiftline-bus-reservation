const express = require('express');
const scheduleService = require('../services/schedule.service');

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await scheduleService.getActiveRoutes();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
