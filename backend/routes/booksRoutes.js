const express = require('express');
const { getCategories, getBooks, getBookById } = require('../controllers/booksController');

const router = express.Router();

router.get('/categories', getCategories);
router.get('/', getBooks);
router.get('/:id', getBookById);

module.exports = router;

