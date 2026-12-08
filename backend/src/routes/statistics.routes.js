const express = require('express');
const statisticsController = require('../controllers/statistics.controller');
const { verifyToken } = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(verifyToken, authorize('ADMIN'));

router.get('/', statisticsController.getStatistics);
router.get('/export/excel', statisticsController.exportExcel);
router.get('/export/pdf', statisticsController.exportPdf);

module.exports = router;
