const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');

/**
 * Xac thuc JWT tu header Authorization: Bearer <token>
 * va kiem tra trang thai tai khoan trong CSDL de viec khoa tai khoan co hieu luc tuc thi.
 */
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
  }

  const token = authHeader.slice(7).trim();
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Máy chủ chưa cấu hình khóa xác thực.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const pool = await getPool();
    const [rows] = await pool.query(
      'SELECT MaNguoiDung, Email, HoTen, VaiTro, TrangThai FROM NguoiDung WHERE MaNguoiDung = ?',
      [decoded.maNguoiDung]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Tài khoản không tồn tại.' });
    }
    if (!user.TrangThai) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    req.user = {
      maNguoiDung: user.MaNguoiDung,
      email: user.Email,
      hoTen: user.HoTen,
      vaiTro: user.VaiTro
    };
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
};

/**
 * Kiem tra quyen truy cap theo vai tro (Customer / Admin).
 */
const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.vaiTro)) {
    return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
  }
  return next();
};

const requireAdmin = requireRole('Admin');

module.exports = { verifyToken, requireRole, requireAdmin };