require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { getPool } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const booksRoutes = require('./routes/booksRoutes');
const cartRoutes = require('./routes/cartRoutes');
const ordersRoutes = require('./routes/ordersRoutes');
const adminRoutes = require('./routes/adminRoutes');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
  console.error('Lỗi cấu hình: JWT_SECRET chưa được thiết lập hoặc quá ngắn (tối thiểu 16 ký tự).');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers (khong phu thuoc package ngoai)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
});

// Gioi han CORS theo danh sach origin hop le
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin không được phép bởi chính sách CORS.'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '1mb' }));

// Rate limiter don gian trong bo nho cho auth endpoints (chong brute-force/spam)
const authHits = new Map();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_REQUESTS = 30;

const authRateLimiter = (req, res, next) => {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const entry = authHits.get(key);
  if (!entry || now > entry.resetAt) {
    authHits.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return next();
  }
  if (entry.count >= AUTH_MAX_REQUESTS) {
    return res.status(429).json({
      message: 'Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau 15 phút.'
    });
  }
  entry.count += 1;
  return next();
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', service: '5BOOK API' });
});

app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Không tìm thấy đường dẫn API.' });
});

app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({ message: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Đã xảy ra lỗi không mong muốn trên máy chủ.' });
});

const startServer = () => {
  app.listen(PORT, () => {
    console.log(`5BOOK Backend đang chạy tại http://localhost:${PORT}`);
  });

  getPool().catch((error) => {
    console.warn('Cảnh báo: Chưa kết nối được SQL Server khi khởi động:', error.message);
  });
};

startServer();
