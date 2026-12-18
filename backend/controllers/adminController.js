const { getPool } = require('../config/db');
const { restoreOrderStock } = require('../utils/orderHelpers');

// Chuyen trang thai tuan tu dung theo quy trinh
const ALLOWED_STATUS_TRANSITIONS = {
  'Chờ xác nhận': ['Đã xác nhận', 'Đã hủy'],
  'Đã xác nhận': ['Đang giao', 'Đã hủy'],
  'Đang giao': ['Đã giao'],
  'Đã giao': [],
  'Đã hủy': []
};

// GET /api/admin/dashboard
const getDashboard = async (req, res) => {
  try {
    const pool = await getPool();

    const [kpiRows] = await pool.query(`
      SELECT
        (SELECT IFNULL(SUM(TongThanhToan), 0) FROM DonHang WHERE TrangThai = 'Đã giao') AS TongDoanhThu,
        (SELECT COUNT(*) FROM DonHang) AS TongDonHang,
        (SELECT COUNT(*) FROM DonHang WHERE TrangThai = 'Chờ xác nhận') AS DonChoXacNhan,
        (SELECT COUNT(*) FROM Sach WHERE TrangThai = 1) AS TongSach,
        (SELECT COUNT(*) FROM NguoiDung WHERE VaiTro = 'Customer') AS TongKhachHang
    `);

    const [revenueRows] = await pool.query(`
      SELECT
        DATE_FORMAT(NgayDat, '%Y-%m-%d') AS Ngay,
        SUM(TongThanhToan) AS DoanhThu,
        COUNT(*) AS SoDon
      FROM DonHang
      WHERE TrangThai = 'Đã giao'
        AND DATE(NgayDat) >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE_FORMAT(NgayDat, '%Y-%m-%d')
      ORDER BY Ngay ASC
    `);

    const revenueMap = new Map(
      revenueRows.map((r) => [r.Ngay, { Ngay: r.Ngay, DoanhThu: Number(r.DoanhThu), SoDon: r.SoDon }])
    );
    const last7Days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      last7Days.push(revenueMap.get(key) || { Ngay: key, DoanhThu: 0, SoDon: 0 });
    }

    const [topBooks] = await pool.query(`
      SELECT
        s.MaSach, s.TenSach, s.TacGia, s.GiaBan, s.SoLuongTon,
        SUM(ct.SoLuong) AS TongDaBan
      FROM ChiTietDonHang ct
      INNER JOIN DonHang dh ON ct.MaDonHang = dh.MaDonHang
      INNER JOIN Sach s ON ct.MaSach = s.MaSach
      WHERE dh.TrangThai <> 'Đã hủy'
      GROUP BY s.MaSach, s.TenSach, s.TacGia, s.GiaBan, s.SoLuongTon
      ORDER BY TongDaBan DESC
      LIMIT 5
    `);

    const [lowStock] = await pool.query(`
      SELECT s.MaSach, s.TenSach, s.TacGia, s.GiaBan, s.SoLuongTon, tl.TenTheLoai
      FROM Sach s
      INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
      WHERE s.TrangThai = 1 AND s.SoLuongTon < 10
      ORDER BY s.SoLuongTon ASC
    `);

    return res.json({
      kpi: kpiRows[0],
      doanhThuTheoNgay: last7Days,
      topSachBanChay: topBooks,
      sachSapHetHang: lowStock
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải dữ liệu Dashboard.' });
  }
};

// --- QUAN LY THE LOAI ---
const getAllCategories = async (req, res) => {
  try {
    const pool = await getPool();
    const [categories] = await pool.query('SELECT * FROM TheLoai ORDER BY MaTheLoai DESC');
    return res.json({ categories });
  } catch (error) {
    console.error('Admin get categories error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải thể loại.' });
  }
};

const createCategory = async (req, res) => {
  try {
    const { tenTheLoai, moTa } = req.body;
    if (!tenTheLoai?.trim()) {
      return res.status(400).json({ message: 'Tên thể loại không được để trống.' });
    }

    const pool = await getPool();
    const [insertRes] = await pool.query(
      'INSERT INTO TheLoai (TenTheLoai, MoTa, TrangThai) VALUES (?, ?, 1)',
      [tenTheLoai.trim(), moTa ? moTa.trim() : null]
    );
    const [rows] = await pool.query('SELECT * FROM TheLoai WHERE MaTheLoai = ?', [insertRes.insertId]);

    return res.status(201).json({ message: 'Thêm thể loại thành công.', category: rows[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên thể loại đã tồn tại.' });
    }
    console.error('Create category error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi thêm thể loại.' });
  }
};

const updateCategory = async (req, res) => {
  try {
    const maTheLoai = Number(req.params.id);
    const { tenTheLoai, moTa, trangThai } = req.body;
    if (!Number.isInteger(maTheLoai) || maTheLoai <= 0 || !tenTheLoai?.trim()) {
      return res.status(400).json({ message: 'Dữ liệu thể loại không hợp lệ.' });
    }

    const pool = await getPool();
    const [updateRes] = await pool.query(
      'UPDATE TheLoai SET TenTheLoai = ?, MoTa = ?, TrangThai = ? WHERE MaTheLoai = ?',
      [tenTheLoai.trim(), moTa ? moTa.trim() : null, trangThai === undefined ? 1 : (trangThai ? 1 : 0), maTheLoai]
    );

    if (updateRes.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy thể loại.' });
    }
    const [rows] = await pool.query('SELECT * FROM TheLoai WHERE MaTheLoai = ?', [maTheLoai]);
    return res.json({ message: 'Cập nhật thể loại thành công.', category: rows[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên thể loại đã tồn tại.' });
    }
    console.error('Update category error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật thể loại.' });
  }
};

// --- QUAN LY SACH ---
const getAllBooks = async (req, res) => {
  try {
    const { keyword = '', categoryId } = req.query;
    const pool = await getPool();
    const conditions = [];
    const params = [];

    if (keyword.trim()) {
      const kw = `%${keyword.trim()}%`;
      conditions.push('(s.TenSach LIKE ? OR s.TacGia LIKE ?)');
      params.push(kw, kw);
    }
    if (categoryId !== undefined && categoryId !== '') {
      const catIdNum = Number(categoryId);
      if (!Number.isInteger(catIdNum) || catIdNum <= 0) {
        return res.status(400).json({ message: 'Mã thể loại không hợp lệ.' });
      }
      conditions.push('s.MaTheLoai = ?');
      params.push(catIdNum);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [books] = await pool.query(
      `SELECT s.*, tl.TenTheLoai
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       ${whereClause}
       ORDER BY s.MaSach DESC`,
      params
    );

    return res.json({ books });
  } catch (error) {
    console.error('Admin get books error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải danh sách sách.' });
  }
};

const createBook = async (req, res) => {
  try {
    const {
      maTheLoai,
      tenSach,
      tacGia,
      nhaXuatBan,
      namXuatBan,
      giaBan,
      soLuongTon,
      hinhAnh,
      moTa,
      noiDungDocThu
    } = req.body;

    if (!tenSach?.trim() || !tacGia?.trim() || !maTheLoai) {
      return res.status(400).json({ message: 'Vui lòng nhập tên sách, tác giả và thể loại.' });
    }
    const parsedCat = Number(maTheLoai);
    const parsedPrice = Number(giaBan);
    const parsedStock = Number(soLuongTon ?? 0);
    const parsedYear = namXuatBan ? Number(namXuatBan) : null;
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(parsedCat) || parsedCat <= 0) {
      return res.status(400).json({ message: 'Mã thể loại không hợp lệ.' });
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || !Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Giá bán phải > 0 và số lượng tồn phải là số nguyên >= 0.' });
    }
    if (parsedYear !== null && (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > maxYear)) {
      return res.status(400).json({ message: `Năm xuất bản phải nằm trong khoảng 1900–${maxYear}.` });
    }

    const pool = await getPool();
    const [catCheck] = await pool.query('SELECT MaTheLoai FROM TheLoai WHERE MaTheLoai = ?', [parsedCat]);
    if (catCheck.length === 0) {
      return res.status(400).json({ message: 'Thể loại không tồn tại.' });
    }

    const [insertRes] = await pool.query(
      `INSERT INTO Sach (
         MaTheLoai, TenSach, TacGia, NhaXuatBan, NamXuatBan,
         GiaBan, SoLuongTon, HinhAnh, MoTa, NoiDungDocThu, TrangThai
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        parsedCat,
        tenSach.trim(),
        tacGia.trim(),
        nhaXuatBan ? nhaXuatBan.trim() : null,
        parsedYear,
        parsedPrice,
        parsedStock,
        hinhAnh ? hinhAnh.trim() : null,
        moTa || null,
        noiDungDocThu || null
      ]
    );
    const [rows] = await pool.query('SELECT * FROM Sach WHERE MaSach = ?', [insertRes.insertId]);

    return res.status(201).json({ message: 'Thêm sách mới thành công.', book: rows[0] });
  } catch (error) {
    console.error('Create book error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi thêm sách.' });
  }
};

const updateBook = async (req, res) => {
  try {
    const maSach = Number(req.params.id);
    const {
      maTheLoai,
      tenSach,
      tacGia,
      nhaXuatBan,
      namXuatBan,
      giaBan,
      soLuongTon,
      hinhAnh,
      moTa,
      noiDungDocThu,
      trangThai
    } = req.body;

    if (!Number.isInteger(maSach) || maSach <= 0) {
      return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    }
    if (!tenSach?.trim() || !tacGia?.trim() || !maTheLoai) {
      return res.status(400).json({ message: 'Tên sách, tác giả và thể loại không được để trống.' });
    }
    const parsedCat = Number(maTheLoai);
    const parsedPrice = Number(giaBan);
    const parsedStock = Number(soLuongTon);
    const parsedYear = namXuatBan ? Number(namXuatBan) : null;
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(parsedCat) || parsedCat <= 0) {
      return res.status(400).json({ message: 'Mã thể loại không hợp lệ.' });
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || !Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Giá bán phải > 0 và số lượng tồn phải là số nguyên >= 0.' });
    }
    if (parsedYear !== null && (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > maxYear)) {
      return res.status(400).json({ message: `Năm xuất bản phải nằm trong khoảng 1900–${maxYear}.` });
    }

    const pool = await getPool();
    const [catCheck] = await pool.query('SELECT MaTheLoai FROM TheLoai WHERE MaTheLoai = ?', [parsedCat]);
    if (catCheck.length === 0) {
      return res.status(400).json({ message: 'Thể loại không tồn tại.' });
    }

    const [updateRes] = await pool.query(
      `UPDATE Sach
       SET MaTheLoai = ?,
           TenSach = ?,
           TacGia = ?,
           NhaXuatBan = ?,
           NamXuatBan = ?,
           GiaBan = ?,
           SoLuongTon = ?,
           HinhAnh = ?,
           MoTa = ?,
           NoiDungDocThu = ?,
           TrangThai = ?
       WHERE MaSach = ?`,
      [
        parsedCat,
        tenSach.trim(),
        tacGia.trim(),
        nhaXuatBan ? nhaXuatBan.trim() : null,
        parsedYear,
        parsedPrice,
        parsedStock,
        hinhAnh ? hinhAnh.trim() : null,
        moTa || null,
        noiDungDocThu || null,
        trangThai === undefined ? 1 : (trangThai ? 1 : 0),
        maSach
      ]
    );

    if (updateRes.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sách cần cập nhật.' });
    }
    const [rows] = await pool.query('SELECT * FROM Sach WHERE MaSach = ?', [maSach]);

    return res.json({ message: 'Cập nhật thông tin sách thành công.', book: rows[0] });
  } catch (error) {
    console.error('Update book error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật sách.' });
  }
};

const deleteBook = async (req, res) => {
  try {
    const maSach = Number(req.params.id);
    if (!Number.isInteger(maSach) || maSach <= 0) {
      return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    }

    const pool = await getPool();
    const [orderRefRows] = await pool.query(
      'SELECT MaChiTiet FROM ChiTietDonHang WHERE MaSach = ? LIMIT 1',
      [maSach]
    );

    if (orderRefRows.length > 0) {
      // Sach da co trong lich su don hang -> an mem de bao toan lich su
      await pool.query('UPDATE Sach SET TrangThai = 0 WHERE MaSach = ?', [maSach]);
      return res.json({
        message: 'Sách đã phát sinh đơn hàng nên được chuyển sang trạng thái ngừng bán.'
      });
    }

    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      await conn.query('DELETE FROM GioHang WHERE MaSach = ?', [maSach]);
      const [delRes] = await conn.query('DELETE FROM Sach WHERE MaSach = ?', [maSach]);

      if (delRes.affectedRows === 0) {
        await conn.rollback();
        return res.status(404).json({ message: 'Không tìm thấy sách.' });
      }
      await conn.commit();
      return res.json({ message: 'Đã xóa sách thành công.' });
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('Delete book error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi xóa sách.' });
  }
};

// --- QUAN LY DON HANG ---
const getAllOrders = async (req, res) => {
  try {
    const { status, keyword = '' } = req.query;
    const pool = await getPool();
    const conditions = [];
    const params = [];

    if (status && status.trim()) {
      conditions.push('dh.TrangThai = ?');
      params.push(status.trim());
    }
    if (keyword.trim()) {
      const kw = `%${keyword.trim()}%`;
      conditions.push('(CAST(dh.MaDonHang AS CHAR) LIKE ? OR dh.TenNguoiNhan LIKE ? OR dh.SDTNguoiNhan LIKE ?)');
      params.push(kw, kw, kw);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [orders] = await pool.query(
      `SELECT dh.*, nd.HoTen AS TenTaiKhoan, nd.Email,
              IFNULL(SUM(ct.SoLuong), 0) AS TongSoLuongSach
       FROM DonHang dh
       INNER JOIN NguoiDung nd ON dh.MaNguoiDung = nd.MaNguoiDung
       LEFT JOIN ChiTietDonHang ct ON dh.MaDonHang = ct.MaDonHang
       ${whereClause}
       GROUP BY dh.MaDonHang, dh.MaNguoiDung, dh.NgayDat, dh.TongTienHang, dh.PhiVanChuyen,
                dh.TongThanhToan, dh.PhuongThucThanhToan, dh.TenNguoiNhan, dh.SDTNguoiNhan,
                dh.DiaChiGiaoHang, dh.TrangThai, nd.HoTen, nd.Email
       ORDER BY dh.NgayDat DESC, dh.MaDonHang DESC`,
      params
    );

    return res.json({ orders });
  } catch (error) {
    console.error('Admin get orders error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải danh sách đơn hàng.' });
  }
};

const updateOrderStatus = async (req, res) => {
  const maDonHang = Number(req.params.id);
  const { trangThai } = req.body;

  if (!Number.isInteger(maDonHang) || maDonHang <= 0 || !trangThai) {
    return res.status(400).json({ message: 'Mã đơn hàng hoặc trạng thái mới không hợp lệ.' });
  }

  let conn = null;
  let isTxActive = false;

  try {
    const pool = await getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    isTxActive = true;

    const [orderRows] = await conn.query(
      `SELECT MaDonHang, TrangThai
       FROM DonHang
       WHERE MaDonHang = ?
       FOR UPDATE`,
      [maDonHang]
    );

    const order = orderRows[0];
    if (!order) {
      await conn.rollback();
      isTxActive = false;
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[order.TrangThai] || [];
    if (!allowedNext.includes(trangThai)) {
      await conn.rollback();
      isTxActive = false;
      return res.status(400).json({
        message: `Không thể chuyển trạng thái từ "${order.TrangThai}" sang "${trangThai}".`
      });
    }

    await conn.query(
      'UPDATE DonHang SET TrangThai = ? WHERE MaDonHang = ?',
      [trangThai, maDonHang]
    );

    if (trangThai === 'Đã hủy') {
      await restoreOrderStock(conn, maDonHang);
    }

    await conn.commit();
    isTxActive = false;

    return res.json({
      message: trangThai === 'Đã hủy'
        ? 'Đã hủy đơn hàng và hoàn lại số lượng tồn kho.'
        : `Đã cập nhật trạng thái đơn hàng thành "${trangThai}".`
    });
  } catch (error) {
    if (isTxActive && conn) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error('Rollback admin order error:', rollbackErr);
      }
    }
    console.error('Update order status error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật trạng thái đơn hàng.' });
  } finally {
    if (conn) conn.release();
  }
};

// --- QUAN LY KHACH HANG ---
const getAllCustomers = async (req, res) => {
  try {
    const pool = await getPool();
    const [customers] = await pool.query(`
      SELECT nd.MaNguoiDung, nd.HoTen, nd.Email, nd.SoDienThoai, nd.DiaChi,
             nd.TrangThai, nd.NgayTao, COUNT(dh.MaDonHang) AS TongDonHang
      FROM NguoiDung nd
      LEFT JOIN DonHang dh ON nd.MaNguoiDung = dh.MaNguoiDung
      WHERE nd.VaiTro = 'Customer'
      GROUP BY nd.MaNguoiDung, nd.HoTen, nd.Email, nd.SoDienThoai, nd.DiaChi, nd.TrangThai, nd.NgayTao
      ORDER BY nd.NgayTao DESC
    `);

    return res.json({ customers });
  } catch (error) {
    console.error('Get customers error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải danh sách khách hàng.' });
  }
};

const toggleCustomerStatus = async (req, res) => {
  try {
    const maNguoiDung = Number(req.params.id);
    if (!Number.isInteger(maNguoiDung) || maNguoiDung <= 0) {
      return res.status(400).json({ message: 'Mã khách hàng không hợp lệ.' });
    }

    const pool = await getPool();
    const [updateRes] = await pool.query(
      `UPDATE NguoiDung
       SET TrangThai = CASE WHEN TrangThai = 1 THEN 0 ELSE 1 END
       WHERE MaNguoiDung = ? AND VaiTro = 'Customer'`,
      [maNguoiDung]
    );

    if (updateRes.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy khách hàng.' });
    }
    const [rows] = await pool.query(
      'SELECT MaNguoiDung, TrangThai FROM NguoiDung WHERE MaNguoiDung = ?',
      [maNguoiDung]
    );

    return res.json({
      message: rows[0].TrangThai ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.',
      customer: rows[0]
    });
  } catch (error) {
    console.error('Toggle customer status error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi cập nhật trạng thái khách hàng.' });
  }
};

module.exports = {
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
};