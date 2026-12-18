const { getPool } = require('../config/db');
const { calculateShippingFee } = require('../utils/orderHelpers');

// GET /api/cart
const getCart = async (req, res) => {
  try {
    const pool = await getPool();
    const [items] = await pool.query(
      `SELECT g.MaGioHang, g.MaSach, g.SoLuong, s.TenSach, s.TacGia,
              s.GiaBan, s.SoLuongTon, s.HinhAnh, s.TrangThai,
              (g.SoLuong * s.GiaBan) AS ThanhTien
       FROM GioHang g
       INNER JOIN Sach s ON g.MaSach = s.MaSach
       WHERE g.MaNguoiDung = ?
       ORDER BY g.NgayCapNhat DESC`,
      [req.user.maNguoiDung]
    );

    const tongTienHang = items.reduce((sum, item) => sum + Number(item.ThanhTien), 0);
    const phiVanChuyen = calculateShippingFee(tongTienHang);
    const tongThanhToan = tongTienHang + phiVanChuyen;
    const tongSoLuong = items.reduce((sum, item) => sum + item.SoLuong, 0);

    return res.json({
      items,
      summary: {
        tongSoLuong,
        tongTienHang,
        phiVanChuyen,
        tongThanhToan
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải giỏ hàng.' });
  }
};

// POST /api/cart
const addToCart = async (req, res) => {
  try {
    const maSach = Number(req.body.maSach);
    const soLuong = Number(req.body.soLuong ?? 1);

    if (!Number.isInteger(maSach) || maSach <= 0 || !Number.isInteger(soLuong) || soLuong <= 0) {
      return res.status(400).json({ message: 'Mã sách hoặc số lượng không hợp lệ.' });
    }

    const pool = await getPool();
    const [bookRows] = await pool.query(
      `SELECT s.MaSach, s.TenSach, s.SoLuongTon, s.TrangThai, tl.TrangThai AS TheLoaiTrangThai
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       WHERE s.MaSach = ?`,
      [maSach]
    );

    const book = bookRows[0];
    if (!book || !book.TrangThai || !book.TheLoaiTrangThai) {
      return res.status(404).json({ message: 'Sách không tồn tại hoặc đã ngừng kinh doanh.' });
    }
    if (book.SoLuongTon <= 0) {
      return res.status(400).json({ message: `Sách "${book.TenSach}" hiện đã hết hàng.` });
    }

    const [existingRows] = await pool.query(
      'SELECT MaGioHang, SoLuong FROM GioHang WHERE MaNguoiDung = ? AND MaSach = ?',
      [req.user.maNguoiDung, maSach]
    );

    const existing = existingRows[0];
    const newQuantity = (existing ? existing.SoLuong : 0) + soLuong;

    if (newQuantity > book.SoLuongTon) {
      return res.status(400).json({
        message: `Số lượng vượt quá tồn kho hiện có (${book.SoLuongTon} cuốn).`
      });
    }

    if (existing) {
      await pool.query(
        'UPDATE GioHang SET SoLuong = ?, NgayCapNhat = NOW() WHERE MaGioHang = ?',
        [newQuantity, existing.MaGioHang]
      );
    } else {
      await pool.query(
        'INSERT INTO GioHang (MaNguoiDung, MaSach, SoLuong) VALUES (?, ?, ?)',
        [req.user.maNguoiDung, maSach, newQuantity]
      );
    }

    return res.status(200).json({ message: 'Đã thêm sách vào giỏ hàng.' });
  } catch (error) {
    console.error('Add to cart error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi thêm vào giỏ hàng.' });
  }
};

// PUT /api/cart/:maSach
const updateCartItem = async (req, res) => {
  try {
    const maSach = Number(req.params.maSach);
    const soLuong = Number(req.body.soLuong);

    if (!Number.isInteger(maSach) || maSach <= 0 || !Number.isInteger(soLuong) || soLuong <= 0) {
      return res.status(400).json({ message: 'Số lượng phải là số nguyên dương.' });
    }

    const pool = await getPool();
    const [bookRows] = await pool.query(
      `SELECT s.TenSach, s.SoLuongTon, s.TrangThai, tl.TrangThai AS TheLoaiTrangThai
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       WHERE s.MaSach = ?`,
      [maSach]
    );

    const book = bookRows[0];
    if (!book || !book.TrangThai || !book.TheLoaiTrangThai) {
      return res.status(404).json({ message: 'Sách không tồn tại hoặc đã ngừng kinh doanh.' });
    }
    if (soLuong > book.SoLuongTon) {
      return res.status(400).json({
        message: `Sách "${book.TenSach}" chỉ còn ${book.SoLuongTon} cuốn trong kho.`
      });
    }

    const [updateResult] = await pool.query(
      `UPDATE GioHang
       SET SoLuong = ?, NgayCapNhat = NOW()
       WHERE MaNguoiDung = ? AND MaSach = ?`,
      [soLuong, req.user.maNguoiDung, maSach]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm trong giỏ hàng.' });
    }

    return res.json({ message: 'Cập nhật số lượng giỏ hàng thành công.' });
  } catch (error) {
    console.error('Update cart error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật giỏ hàng.' });
  }
};

// DELETE /api/cart/:maSach
const removeFromCart = async (req, res) => {
  try {
    const maSach = Number(req.params.maSach);
    if (!Number.isInteger(maSach) || maSach <= 0) {
      return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    }

    const pool = await getPool();
    const [result] = await pool.query(
      'DELETE FROM GioHang WHERE MaNguoiDung = ? AND MaSach = ?',
      [req.user.maNguoiDung, maSach]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Sản phẩm không có trong giỏ hàng.' });
    }

    return res.json({ message: 'Đã xóa sách khỏi giỏ hàng.' });
  } catch (error) {
    console.error('Remove cart item error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi xóa sản phẩm khỏi giỏ hàng.' });
  }
};

// DELETE /api/cart
const clearCart = async (req, res) => {
  try {
    const pool = await getPool();
    await pool.query(
      'DELETE FROM GioHang WHERE MaNguoiDung = ?',
      [req.user.maNguoiDung]
    );

    return res.json({ message: 'Đã làm trống giỏ hàng.' });
  } catch (error) {
    console.error('Clear cart error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi xóa giỏ hàng.' });
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };