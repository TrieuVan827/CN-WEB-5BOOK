const { getPool } = require('../config/db');

// GET /api/books/categories
const getCategories = async (req, res) => {
  try {
    const pool = await getPool();
    const [categories] = await pool.query(`
      SELECT MaTheLoai, TenTheLoai, MoTa
      FROM TheLoai
      WHERE TrangThai = 1
      ORDER BY TenTheLoai ASC
    `);
    return res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải danh sách thể loại.' });
  }
};

// GET /api/books
const getBooks = async (req, res) => {
  try {
    const {
      keyword = '',
      categoryId,
      minPrice,
      maxPrice,
      inStock,
      sort = 'newest',
      page = 1,
      limit = 12
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 100);
    const offset = (currentPage - 1) * pageSize;

    const pool = await getPool();
    const conditions = ['s.TrangThai = 1', 'tl.TrangThai = 1'];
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
    if (minPrice !== undefined && minPrice !== '') {
      const minNum = Number(minPrice);
      if (!Number.isFinite(minNum) || minNum < 0) {
        return res.status(400).json({ message: 'Giá tối thiểu không hợp lệ.' });
      }
      conditions.push('s.GiaBan >= ?');
      params.push(minNum);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const maxNum = Number(maxPrice);
      if (!Number.isFinite(maxNum) || maxNum < 0) {
        return res.status(400).json({ message: 'Giá tối đa không hợp lệ.' });
      }
      conditions.push('s.GiaBan <= ?');
      params.push(maxNum);
    }
    if (inStock === 'true') {
      conditions.push('s.SoLuongTon > 0');
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const sortMap = {
      newest: 's.NgayTao DESC, s.MaSach DESC',
      price_asc: 's.GiaBan ASC',
      price_desc: 's.GiaBan DESC'
    };
    const orderBy = sortMap[sort] || sortMap.newest;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS Total
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       ${whereClause}`,
      params
    );
    const total = countRows[0].Total;

    const [books] = await pool.query(
      `SELECT s.MaSach, s.MaTheLoai, tl.TenTheLoai, s.TenSach, s.TacGia,
              s.NhaXuatBan, s.NamXuatBan, s.GiaBan, s.SoLuongTon, s.HinhAnh, s.NgayTao
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return res.json({
      books,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('Get books error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải danh sách sách.' });
  }
};

// GET /api/books/:id
const getBookById = async (req, res) => {
  try {
    const maSach = Number(req.params.id);
    if (!Number.isInteger(maSach) || maSach <= 0) {
      return res.status(400).json({ message: 'Mã sách không hợp lệ.' });
    }

    const pool = await getPool();
    const [rows] = await pool.query(
      `SELECT s.MaSach, s.MaTheLoai, tl.TenTheLoai, s.TenSach, s.TacGia,
              s.NhaXuatBan, s.NamXuatBan, s.GiaBan, s.SoLuongTon, s.HinhAnh,
              s.MoTa, s.NoiDungDocThu, s.TrangThai, s.NgayTao
       FROM Sach s
       INNER JOIN TheLoai tl ON s.MaTheLoai = tl.MaTheLoai
       WHERE s.MaSach = ? AND s.TrangThai = 1 AND tl.TrangThai = 1`,
      [maSach]
    );

    const book = rows[0];
    if (!book) {
      return res.status(404).json({ message: 'Không tìm thấy sách.' });
    }

    return res.json({ book });
  } catch (error) {
    console.error('Get book detail error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ khi tải chi tiết sách.' });
  }
};

module.exports = { getCategories, getBooks, getBookById };