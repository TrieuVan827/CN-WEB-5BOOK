const express = require('express');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder
} = require('../controllers/ordersController');
const { verifyToken } = require('../middlewares/auth');

const router = express.Router();

router.use(verifyToken);

router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelMyOrder);

module.exports = router;

