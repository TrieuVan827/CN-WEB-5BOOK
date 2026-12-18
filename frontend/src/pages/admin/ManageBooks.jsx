import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import AdminLayout from '../../components/AdminLayout';
import { formatCurrency, PLACEHOLDER_COVER } from '../../utils/format';

const EMPTY_BOOK = {
  maTheLoai: '',
  tenSach: '',
  tacGia: '',
  nhaXuatBan: '',
  namXuatBan: '',
  giaBan: '',
  soLuongTon: 0,
  hinhAnh: '',
  moTa: '',
  noiDungDocThu: '',
  trangThai: true
};

export default function ManageBooks() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK);
  const [showBookModal, setShowBookModal] = useState(false);

  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ tenTheLoai: '', moTa: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (categoryFilter) params.categoryId = categoryFilter;

      const [booksRes, catsRes] = await Promise.all([
        axiosClient.get('/admin/books', { params }),
        axiosClient.get('/admin/categories')
      ]);
      setBooks(booksRes.books || []);
      setCategories(catsRes.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải danh sách sách.');
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingBook(null);
    setBookForm({
      ...EMPTY_BOOK,
      maTheLoai: categories[0]?.MaTheLoai ? String(categories[0].MaTheLoai) : ''
    });
    setShowBookModal(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setBookForm({
      maTheLoai: String(book.MaTheLoai),
      tenSach: book.TenSach || '',
      tacGia: book.TacGia || '',
      nhaXuatBan: book.NhaXuatBan || '',
      namXuatBan: book.NamXuatBan || '',
      giaBan: book.GiaBan || '',
      soLuongTon: book.SoLuongTon ?? 0,
      hinhAnh: book.HinhAnh || '',
      moTa: book.MoTa || '',
      noiDungDocThu: book.NoiDungDocThu || '',
      trangThai: Boolean(book.TrangThai)
    });
    setShowBookModal(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (Number(bookForm.giaBan) <= 0 || Number(bookForm.soLuongTon) < 0) {
      setError('Giá bán phải > 0 và số lượng tồn kho phải >= 0.');
      return;
    }

    try {
      const payload = {
        ...bookForm,
        maTheLoai: Number(bookForm.maTheLoai),
        giaBan: Number(bookForm.giaBan),
        soLuongTon: Number(bookForm.soLuongTon),
        namXuatBan: bookForm.namXuatBan ? Number(bookForm.namXuatBan) : null
      };

      if (editingBook) {
        const res = await axiosClient.put(`/admin/books/${editingBook.MaSach}`, payload);
        setFeedback(res.message || 'Cập nhật sách thành công.');
      } else {
        const res = await axiosClient.post('/admin/books', payload);
        setFeedback(res.message || 'Thêm sách mới thành công.');
      }

      setShowBookModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu thông tin sách.');
    }
  };

  const handleDeleteBook = async (book) => {
    if (!window.confirm(`Xác nhận xóa sách "${book.TenSach}"?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await axiosClient.delete(`/admin/books/${book.MaSach}`);
      setFeedback(res.message || 'Đã xóa sách.');
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể xóa sách.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await axiosClient.post('/admin/categories', catForm);
      setFeedback(res.message || 'Đã thêm thể loại mới.');
      setCatForm({ tenTheLoai: '', moTa: '' });
      setShowCatModal(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể thêm thể loại.');
    }
  };

  return (
    <AdminLayout title="Quản lý danh mục & Sách">
      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div
        className="card"
        style={{
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 280 }}
            placeholder="Tìm tên sách hoặc tác giả..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            className="form-control"
            style={{ maxWidth: 210 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Tất cả thể loại</option>
            {categories.map((cat) => (
              <option key={cat.MaTheLoai} value={cat.MaTheLoai}>
                {cat.TenTheLoai}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCatModal(true)}>
            + Thêm thể loại
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            + Thêm sách mới
          </button>
        </div>
      </div>

      <div className="card table-wrap">
        {loading ? (
          <p>Đang tải danh sách sách...</p>
        ) : books.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>Chưa có đầu sách nào.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Sách</th>
                <th>Danh mục</th>
                <th>Giá bán</th>
                <th>Tồn kho</th>
                <th>Đọc thử</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.MaSach}>
                  <td><strong>#{book.MaSach}</strong></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={book.HinhAnh || PLACEHOLDER_COVER}
                        alt={book.TenSach}
                        style={{ width: 40, height: 54, objectFit: 'cover', borderRadius: 4 }}
                        onError={(e) => {
                          e.currentTarget.src = PLACEHOLDER_COVER;
                        }}
                      />
                      <div>
                        <strong>{book.TenSach}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{book.TacGia}</div>
                      </div>
                    </div>
                  </td>
                  <td>{book.TenTheLoai}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(book.GiaBan)}</td>
                  <td>
                    <span className={`status-badge ${book.SoLuongTon < 10 ? 'status-cancelled' : 'status-delivered'}`}>
                      {book.SoLuongTon}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${book.NoiDungDocThu ? 'status-shipping' : 'status-pending'}`}>
                      {book.NoiDungDocThu ? 'Có' : 'Chưa có'}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${book.TrangThai ? 'status-confirmed' : 'status-cancelled'}`}>
                      {book.TrangThai ? 'Đang bán' : 'Ngừng bán'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-outline btn-xs" onClick={() => openEditModal(book)}>
                        Sửa
                      </button>
                      <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteBook(book)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showBookModal && (
        <div className="modal-overlay" onClick={() => setShowBookModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>{editingBook ? `Cập nhật sách #${editingBook.MaSach}` : 'Thêm sách mới'}</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowBookModal(false)}>
                ✕ Đóng
              </button>
            </div>
            <form onSubmit={handleSaveBook} className="modal-body">
              <div className="form-group">
                <label>Thể loại *</label>
                <select
                  className="form-control"
                  value={bookForm.maTheLoai}
                  onChange={(e) => setBookForm((p) => ({ ...p, maTheLoai: e.target.value }))}
                  required
                >
                  <option value="">-- Chọn thể loại --</option>
                  {categories.map((cat) => (
                    <option key={cat.MaTheLoai} value={cat.MaTheLoai}>
                      {cat.TenTheLoai}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Tên sách *</label>
                <input
                  type="text"
                  className="form-control"
                  value={bookForm.tenSach}
                  onChange={(e) => setBookForm((p) => ({ ...p, tenSach: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Tác giả *</label>
                <input
                  type="text"
                  className="form-control"
                  value={bookForm.tacGia}
                  onChange={(e) => setBookForm((p) => ({ ...p, tacGia: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Giá bán (VNĐ) *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={bookForm.giaBan}
                    onChange={(e) => setBookForm((p) => ({ ...p, giaBan: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Số lượng tồn (&gt;= 0) *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={bookForm.soLuongTon}
                    onChange={(e) => setBookForm((p) => ({ ...p, soLuongTon: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Nhà xuất bản</label>
                  <input
                    type="text"
                    className="form-control"
                    value={bookForm.nhaXuatBan}
                    onChange={(e) => setBookForm((p) => ({ ...p, nhaXuatBan: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Năm xuất bản</label>
                  <input
                    type="number"
                    className="form-control"
                    value={bookForm.namXuatBan}
                    onChange={(e) => setBookForm((p) => ({ ...p, namXuatBan: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>URL Ảnh bìa</label>
                <input
                  type="text"
                  className="form-control"
                  value={bookForm.hinhAnh}
                  onChange={(e) => setBookForm((p) => ({ ...p, hinhAnh: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Mô tả tóm tắt sách</label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={bookForm.moTa}
                  onChange={(e) => setBookForm((p) => ({ ...p, moTa: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Nội dung đọc thử</label>
                <textarea
                  rows={4}
                  className="form-control"
                  placeholder="<h3>Chương 1</h3><p>Nội dung trích đoạn...</p>"
                  value={bookForm.noiDungDocThu}
                  onChange={(e) => setBookForm((p) => ({ ...p, noiDungDocThu: e.target.value }))}
                />
              </div>

              {editingBook && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={bookForm.trangThai}
                    onChange={(e) => setBookForm((p) => ({ ...p, trangThai: e.target.checked }))}
                  />
                  Đang mở bán trên cửa hàng
                </label>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowBookModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingBook ? 'Lưu thay đổi' : 'Thêm sách'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCatModal && (
        <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
          <div className="modal-box" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Thêm thể loại sách</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCatModal(false)}>
                ✕ Đóng
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="modal-body">
              <div className="form-group">
                <label>Tên thể loại *</label>
                <input
                  type="text"
                  className="form-control"
                  value={catForm.tenTheLoai}
                  onChange={(e) => setCatForm((p) => ({ ...p, tenTheLoai: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={catForm.moTa}
                  onChange={(e) => setCatForm((p) => ({ ...p, moTa: e.target.value }))}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCatModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Thêm thể loại
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
