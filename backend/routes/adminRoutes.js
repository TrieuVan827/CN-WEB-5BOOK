const express = require('express');
const {
  getDashboard,
  getAllCategories,
  createCategory,
  updateCategory,
  getAllBooks,
  createBook,
  updateBook,
  deleteBook,
  getAllOrders,
  updateOrderStatus,
  getAllCustomers,
  toggleCustomerStatus
} = require('../controllers/adminController');
const { getOrderById } = require('../controllers/ordersController');
const { verifyToken, requireAdmin } = require('../middlewares/auth');

const router = express.Router();

router.use(verifyToken, requireAdmin);

router.get('/dashboard', getDashboard);

router.get('/categories', getAllCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);

router.get('/books', getAllBooks);
router.post('/books', createBook);
router.put('/books/:id', updateBook);
router.delete('/books/:id', deleteBook);

router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrderById);
router.put('/orders/:id/status', updateOrderStatus);

router.get('/customers', getAllCustomers);
router.put('/customers/:id/status', toggleCustomerStatus);

module.exports = router;

