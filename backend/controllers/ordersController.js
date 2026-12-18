const { getPool } = require('../config/db');
const { calculateShippingFee, restoreOrderStock } = require('../utils/orderHelpers');

const ALLOWED_PAYMENT_METHODS = ['COD', 'Thanh toán trực tuyến (Mô phỏng)'];
const PHONE_REGEX = /^[0-9+()\-\s]{9,15}$/;

// POST /api/orders
const createOrder = async (req, res) => {
  const {
    tenNguoiNhan,
    sdtNguoiNhan,
    diaChiGiaoHang,
    phuongThucThanhToan = 'COD',
    items: bodyItems
  } = req.body;

  if (!tenNguoiNhan?.trim() || !sdtNguoiNhan?.trim() || !diaChiGiaoHang?.trim()) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin người nhận hàng.' });
  }
  const cleanPhone = sdtNguoiNhan.trim();
  if (!PHONE_REGEX.test(cleanPhone) || cleanPhone.length > 15) {
    return res.status(400).json({ message: 'Số điện thoại người nhận không hợp lệ (9–15 ký tự).' });
  }

  const normalizedPayment = ALLOWED_PAYMENT_METHODS.includes(phuongThucThanhToan)
    ? phuongThucThanhToan
    : 'COD';

  let conn = null;
  let isTxActive = false;

  try {
    const pool = await getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    isTxActive = true;

    const isFromCart = !(Array.isArray(bodyItems) && bodyItems.length > 0);
    let rawOrderItems = [];
    if (!isFromCart) {
      rawOrderItems = bodyItems.map((item) => ({
        maSach: Number(item.maSach),
        soLuong: Number(item.soLuong)
      }));
    } else {
      const [cartRows] = await conn.query(
        `SELECT MaSach AS maSach, SoLuong AS soLuong
         FROM GioHang
         WHERE MaNguoiDung = ?`,
        [req.user.maNguoiDung]
      );
      rawOrderItems = cartRows;
    }

    // Gop so luong neu co maSach trung lap
    const mergedMap = new Map();
    for (const item of rawOrderItems) {
      if (!Number.isInteger(item.maSach) || item.maSach <= 0 || !Number.isInteger(item.soLuong) || item.soLuong <= 0) {
        await conn.rollback();
        isTxActive = false;
        return res.status(400).json({ message: 'Dữ liệu sản phẩm đặt hàng không hợp lệ.' });
      }
      mergedMap.set(item.maSach, (mergedMap.get(item.maSach) || 0) + item.soLuong);
    }
    const orderItems = Array.from(mergedMap.entries()).map(([maSach, soLuong]) => ({ maSach, soLuong }));

    if (orderItems.length === 0) {
      await conn.rollback();
      isTxActive = false;
      return res.status(400).json({ message: 'Giỏ hàng trống, không thể đặt hàng.' });
    }

    // Kiem tra ton kho va chot gia tu CSDL (FOR UPDATE tranh race condition)
    const verifiedItems = [];
    let tongTienHang = 0;

    for (const item of orderItems) {
      const [bookRows] = await conn.query(
        `SELECT MaSach, TenSach, GiaBan, SoLuongTon, TrangThai
         FROM Sach
         WHERE MaSach = ?
         FOR UPDATE`,
        [item.maSach]
      );

      const book = bookRows[0];
      if (!book || !book.TrangThai) {
        await conn.rollback();
        isTxActive = false;
        return res.status(400).json({ message: 'Có sách không tồn tại hoặc đã ngừng kinh doanh.' });
      }

      if (book.SoLuongTon < item.soLuong) {
        await conn.rollback();
        isTxActive = false;
        return res.status(400).json({
          message: `Sách "${book.TenSach}" không đủ tồn kho (chỉ còn ${book.SoLuongTon} cuốn).`
        });
      }

      const giaBan = Number(book.GiaBan);
      tongTienHang += giaBan * item.soLuong;
      verifiedItems.push({
        maSach: book.MaSach,
        soLuong: item.soLuong,
        donGiaLucMua: giaBan
      });
    }

    const phiVanChuyen = calculateShippingFee(tongTienHang);
    const tongThanhToan = tongTienHang + phiVanChuyen;

    // Tao DonHang (luu snapshot co dinh)
    const [insertOrderRes] = await conn.query(
      `INSERT INTO DonHang (
         MaNguoiDung, TongTienHang, PhiVanChuyen, TongThanhToan,
         PhuongThucThanhToan, TenNguoiNhan, SDTNguoiNhan, DiaChiGiaoHang, TrangThai
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Chờ xác nhận')`,
      [
        req.user.maNguoiDung,
        tongTienHang,
        phiVanChuyen,
        tongThanhToan,
        normalizedPayment,
        tenNguoiNhan.trim(),
        cleanPhone,
        diaChiGiaoHang.trim()
      ]
    );

    const maDonHang = insertOrderRes.insertId;
    const [orderRows] = await conn.query(
      'SELECT MaDonHang, NgayDat, TrangThai FROM DonHang WHERE MaDonHang = ?',
      [maDonHang]
    );
    const createdOrder = orderRows[0];

    // Tao ChiTietDonHang va tru truc tiep SoLuongTon
    for (const item of verifiedItems) {
      await conn.query(
        `INSERT INTO ChiTietDonHang (MaDonHang, MaSach, SoLuong, DonGiaLucMua)
         VALUES (?, ?, ?, ?)`,
        [maDonHang, item.maSach, item.soLuong, item.donGiaLucMua]
      );

      const [stockUpdate] = await conn.query(
        `UPDATE Sach
         SET SoLuongTon = SoLuongTon - ?
         WHERE MaSach = ? AND SoLuongTon >= ?`,
        [item.soLuong, item.maSach, item.soLuong]
      );

      if (stockUpdate.affectedRows === 0) {
        await conn.rollback();
        isTxActive = false;
        return res.status(400).json({ message: 'Số lượng tồn kho không đủ để hoàn tất đơn hàng.' });
      }
    }

    // Chi xoa gio hang khi don duoc dat tu gio hang (khong xoa nham khi mua truc tiep)
    if (isFromCart) {
      await conn.query('DELETE FROM GioHang WHERE MaNguoiDung = ?', [req.user.maNguoiDung]);
    }

    await conn.commit();
    isTxActive = false;

    return res.status(201).json({
      message: 'Đặt hàng thành công.',
      order: {
        maDonHang: createdOrder.MaDonHang,
        ngayDat: createdOrder.NgayDat,
        trangThai: createdOrder.TrangThai,
        tongTienHang,
        phiVanChuyen,
        tongThanhToan,
        phuongThucThanhToan: normalizedPayment
      }
    });
  } catch (error) {
    if (isTxActive && conn) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error('Rollback error:', rollbackErr);
      }
    }
    console.error('Create order error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi xử lý đặt hàng.' });
  } finally {
    if (conn) conn.release();
  }
};

// GET /api/orders
const getMyOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const pool = await getPool();
    const params = [req.user.maNguoiDung];

    let statusFilter = '';
    if (status && status.trim()) {
      statusFilter = 'AND dh.TrangThai = ?';
      params.push(status.trim());
    }

    const [orders] = await pool.query(
      `SELECT dh.MaDonHang, dh.NgayDat, dh.TongTienHang, dh.PhiVanChuyen,
              dh.TongThanhToan, dh.PhuongThucThanhToan, dh.TenNguoiNhan,
              dh.SDTNguoiNhan, dh.DiaChiGiaoHang, dh.TrangThai,
              IFNULL(SUM(ct.SoLuong), 0) AS TongSoLuongSach
       FROM DonHang dh
       LEFT JOIN ChiTietDonHang ct ON dh.MaDonHang = ct.MaDonHang
       WHERE dh.MaNguoiDung = ? ${statusFilter}
       GROUP BY dh.MaDonHang, dh.NgayDat, dh.TongTienHang, dh.PhiVanChuyen,
                dh.TongThanhToan, dh.PhuongThucThanhToan, dh.TenNguoiNhan,
                dh.SDTNguoiNhan, dh.DiaChiGiaoHang, dh.TrangThai
       ORDER BY dh.NgayDat DESC, dh.MaDonHang DESC`,
      params
    );

    return res.json({ orders });
  } catch (error) {
    console.error('Get my orders error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải lịch sử đơn hàng.' });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const maDonHang = Number(req.params.id);
    if (!Number.isInteger(maDonHang) || maDonHang <= 0) {
      return res.status(400).json({ message: 'Mã đơn hàng không hợp lệ.' });
    }

    const pool = await getPool();
    const [orderRows] = await pool.query(
      `SELECT MaDonHang, MaNguoiDung, NgayDat, TongTienHang, PhiVanChuyen,
              TongThanhToan, PhuongThucThanhToan, TenNguoiNhan, SDTNguoiNhan,
              DiaChiGiaoHang, TrangThai
       FROM DonHang
       WHERE MaDonHang = ?`,
      [maDonHang]
    );

    const order = orderRows[0];
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }
    if (order.MaNguoiDung !== req.user.maNguoiDung && req.user.vaiTro !== 'Admin') {
      return res.status(403).json({ message: 'Bạn không có quyền xem đơn hàng này.' });
    }

    const [items] = await pool.query(
      `SELECT ct.MaChiTiet, ct.MaSach, ct.SoLuong, ct.DonGiaLucMua,
              (ct.SoLuong * ct.DonGiaLucMua) AS ThanhTien,
              s.TenSach, s.TacGia, s.HinhAnh
       FROM ChiTietDonHang ct
       INNER JOIN Sach s ON ct.MaSach = s.MaSach
       WHERE ct.MaDonHang = ?`,
      [maDonHang]
    );

    return res.json({ order, items });
  } catch (error) {
    console.error('Get order detail error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải chi tiết đơn hàng.' });
  }
};

// PUT /api/orders/:id/cancel
const cancelMyOrder = async (req, res) => {
  const maDonHang = Number(req.params.id);
  if (!Number.isInteger(maDonHang) || maDonHang <= 0) {
    return res.status(400).json({ message: 'Mã đơn hàng không hợp lệ.' });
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
       WHERE MaDonHang = ? AND MaNguoiDung = ?
       FOR UPDATE`,
      [maDonHang, req.user.maNguoiDung]
    );

    const order = orderRows[0];
    if (!order) {
      await conn.rollback();
      isTxActive = false;
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }

    if (order.TrangThai !== 'Chờ xác nhận') {
      await conn.rollback();
      isTxActive = false;
      return res.status(400).json({
        message: 'Chỉ được hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.'
      });
    }

    await conn.query(
      `UPDATE DonHang
       SET TrangThai = 'Đã hủy'
       WHERE MaDonHang = ?`,
      [maDonHang]
    );

    await restoreOrderStock(conn, maDonHang);

    await conn.commit();
    isTxActive = false;

    return res.json({ message: 'Đã hủy đơn hàng và hoàn lại số lượng tồn kho.' });
  } catch (error) {
    if (isTxActive && conn) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error('Rollback cancel order error:', rollbackErr);
      }
    }
    console.error('Cancel order error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi hủy đơn hàng.' });
  } finally {
    if (conn) conn.release();
  }
};

module.exports = { createOrder, getMyOrders, getOrderById, cancelMyOrder };