const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+()\-\s]{9,15}$/;

const signToken = (user) =>
  jwt.sign(
    {
      maNguoiDung: user.MaNguoiDung,
      email: user.Email,
      hoTen: user.HoTen,
      vaiTro: user.VaiTro
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { hoTen, email, matKhau, soDienThoai, diaChi } = req.body;
    if (!hoTen || !email || !matKhau) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'Định dạng email không hợp lệ.' });
    }
    if (typeof matKhau !== 'string' || matKhau.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    const cleanPhone = soDienThoai ? soDienThoai.trim() : null;
    if (cleanPhone && (!PHONE_REGEX.test(cleanPhone) || cleanPhone.length > 15)) {
      return res.status(400).json({ message: 'Số điện thoại không hợp lệ (9–15 ký tự).' });
    }

    const pool = await getPool();
    const cleanEmail = email.trim().toLowerCase();
    const [existingUsers] = await pool.query(
      'SELECT MaNguoiDung FROM NguoiDung WHERE Email = ?',
      [cleanEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: 'Email đã được sử dụng.' });
    }

    const hashedPassword = await bcrypt.hash(matKhau, 10);
    const [insertResult] = await pool.query(
      `INSERT INTO NguoiDung (HoTen, Email, MatKhau, SoDienThoai, DiaChi, VaiTro, TrangThai)
       VALUES (?, ?, ?, ?, ?, 'Customer', 1)`,
      [
        hoTen.trim(),
        cleanEmail,
        hashedPassword,
        cleanPhone,
        diaChi ? diaChi.trim() : null
      ]
    );

    const [rows] = await pool.query(
      `SELECT MaNguoiDung, HoTen, Email, SoDienThoai, DiaChi, VaiTro
       FROM NguoiDung
       WHERE MaNguoiDung = ?`,
      [insertResult.insertId]
    );

    const user = rows[0];
    const token = signToken(user);

    return res.status(201).json({
      message: 'Đăng ký tài khoản thành công.',
      token,
      user: {
        maNguoiDung: user.MaNguoiDung,
        hoTen: user.HoTen,
        email: user.Email,
        soDienThoai: user.SoDienThoai,
        diaChi: user.DiaChi,
        vaiTro: user.VaiTro
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi đăng ký tài khoản.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, matKhau } = req.body;
    if (!email || !matKhau) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
    }

    const pool = await getPool();
    const [rows] = await pool.query(
      `SELECT MaNguoiDung, HoTen, Email, MatKhau, SoDienThoai, DiaChi, VaiTro, TrangThai
       FROM NguoiDung
       WHERE Email = ?`,
      [email.trim().toLowerCase()]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }
    if (!user.TrangThai) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    const isMatch = await bcrypt.compare(matKhau, user.MatKhau);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Đăng nhập thành công.',
      token,
      user: {
        maNguoiDung: user.MaNguoiDung,
        hoTen: user.HoTen,
        email: user.Email,
        soDienThoai: user.SoDienThoai,
        diaChi: user.DiaChi,
        vaiTro: user.VaiTro
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi đăng nhập.' });
  }
};

// GET /api/auth/me
const getProfile = async (req, res) => {
  try {
    const pool = await getPool();
    const [rows] = await pool.query(
      `SELECT MaNguoiDung, HoTen, Email, SoDienThoai, DiaChi, VaiTro, NgayTao
       FROM NguoiDung
       WHERE MaNguoiDung = ?`,
      [req.user.maNguoiDung]
    );

    const user = rows[0];
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
    }
    return res.json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải thông tin cá nhân.' });
  }
};

// PUT /api/auth/me
const updateProfile = async (req, res) => {
  try {
    const { hoTen, soDienThoai, diaChi } = req.body;
    if (!hoTen || !hoTen.trim()) {
      return res.status(400).json({ message: 'Họ tên không được để trống.' });
    }
    const cleanPhone = soDienThoai ? soDienThoai.trim() : null;
    if (cleanPhone && (!PHONE_REGEX.test(cleanPhone) || cleanPhone.length > 15)) {
      return res.status(400).json({ message: 'Số điện thoại không hợp lệ (9–15 ký tự).' });
    }

    const pool = await getPool();
    await pool.query(
      `UPDATE NguoiDung
       SET HoTen = ?, SoDienThoai = ?, DiaChi = ?
       WHERE MaNguoiDung = ?`,
      [
        hoTen.trim(),
        cleanPhone,
        diaChi ? diaChi.trim() : null,
        req.user.maNguoiDung
      ]
    );

    const [rows] = await pool.query(
      `SELECT MaNguoiDung, HoTen, Email, SoDienThoai, DiaChi, VaiTro
       FROM NguoiDung
       WHERE MaNguoiDung = ?`,
      [req.user.maNguoiDung]
    );

    return res.json({
      message: 'Cập nhật thông tin cá nhân thành công.',
      user: rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật thông tin.' });
  }
};

module.exports = { register, login, getProfile, updateProfile };