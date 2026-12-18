const express = require('express');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
} = require('../controllers/cartController');
const { verifyToken } = require('../middlewares/auth');

const router = express.Router();

router.use(verifyToken);

router.get('/', getCart);
router.post('/', addToCart);
router.put('/:maSach', updateCartItem);
router.delete('/:maSach', removeFromCart);
router.delete('/', clearCart);

module.exports = router;

