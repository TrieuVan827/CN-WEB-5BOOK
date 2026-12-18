import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import BookCard from '../../components/BookCard';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { formatCompactCurrency, getBookRatingMeta, PLACEHOLDER_COVER } from '../../utils/format';
import { sanitizeHtml } from '../../utils/sanitize';

function renderStars(score) {
  const num = Number(score) || 0;
  const full = Math.round(num);
  return '★'.repeat(Math.max(0, Math.min(5, full))) + '☆'.repeat(Math.max(0, 5 - full));
}

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, refreshCartCount } = useAuth();

  const keyword = searchParams.get('keyword') || '';
  const [categories, setCategories] = useState([]);
  const [recommendedBooks, setRecommendedBooks] = useState([]);
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [categoryId, setCategoryId] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [selectedBook, setSelectedBook] = useState(null);
  const [previewDetail, setPreviewDetail] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewDrawerOpen, setPreviewDrawerOpen] = useState(false);
  const [showSampleModal, setShowSampleModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    axiosClient
      .get('/books/categories')
      .then((data) => setCategories(data.categories || []))
      .catch(() => {});

    axiosClient
      .get('/books', { params: { page: 1, limit: 4, sort: 'newest' } })
      .then((data) => {
        setRecommendedBooks(data.books || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [keyword, categoryId, inStock, sort]);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 8, sort };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (categoryId) params.categoryId = categoryId;
      if (inStock) params.inStock = 'true';

      const data = await axiosClient.get('/books', { params });
      setBooks(data.books || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải danh sách sách.');
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId, inStock, sort, page]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  // Lấy chi tiết đầy đủ (MoTa, NoiDungDocThu) cho Drawer xem nhanh
  useEffect(() => {
    if (!selectedBook?.MaSach) {
      setPreviewDetail(null);
      return;
    }
    let active = true;
    setLoadingPreview(true);
    axiosClient
      .get(`/books/${selectedBook.MaSach}`)
      .then((data) => {
        if (active) setPreviewDetail(data.book || selectedBook);
      })
      .catch(() => {
        if (active) setPreviewDetail(selectedBook);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBook]);

  const handleSelectBook = (book) => {
    setSelectedBook(book);
    setPreviewDrawerOpen(true);
  };

  const handleAddToCart = async (maSach, tenSach) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    try {
      const data = await axiosClient.post('/cart', { maSach, soLuong: 1 });
      await refreshCartCount();
      showToast(
        tenSach
          ? `Đã thêm "${tenSach}" vào giỏ hàng.`
          : data.message || 'Đã thêm sách vào giỏ hàng.',
        'success'
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể thêm vào giỏ hàng.', 'error');
    }
  };

  const resetFilters = () => {
    setCategoryId('');
    setInStock(false);
    setSort('newest');
    setSearchParams({});
  };

  const heroBook = recommendedBooks[0] || null;
  const activePreview = previewDetail || selectedBook;
  const previewRating = getBookRatingMeta(activePreview);
  const previewOutOfStock = Number(activePreview?.SoLuongTon || 0) <= 0;

  return (
    <div className="editorial-home-container">
      {error && (
        <div
          className="alert alert-error"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
        >
          <span>{error}</span>
          <button type="button" className="btn btn-outline btn-xs" onClick={fetchBooks}>
            Thử lại
          </button>
        </div>
      )}

      {keyword && (
        <div className="search-result-banner">
          <span>
            Kết quả tìm kiếm cho <strong>"{keyword}"</strong> — {pagination.total} đầu sách
          </span>
          <button type="button" className="btn btn-outline btn-xs" onClick={resetFilters}>
            Xóa tìm kiếm
          </button>
        </div>
      )}

      {/* Editorial Hero Banner */}
      {!keyword && heroBook && (
        <section className="editorial-hero">
          <div className="editorial-hero-content">
            <span className="editorial-eyebrow">TUYỂN CHỌN THÁNG NÀY</span>
            <h1 className="editorial-hero-title">
              Những trang sách đáng đọc, chọn lọc cho tủ sách của bạn.
            </h1>
            <p className="editorial-hero-subtitle">
              Khám phá đầu sách mới, xem nhanh tóm tắt và đọc thử trích đoạn miễn phí ngay trên 5BOOK.
            </p>
            <div className="editorial-hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                Khám phá danh mục
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleSelectBook(heroBook)}
              >
                Xem nhanh sách nổi bật
              </button>
            </div>
          </div>

          <button
            type="button"
            className="editorial-hero-spotlight"
            onClick={() => handleSelectBook(heroBook)}
            aria-label={`Xem nhanh ${heroBook.TenSach}`}
          >
            <div className="hero-book-frame">
              <img
                src={heroBook.HinhAnh || PLACEHOLDER_COVER}
                alt={heroBook.TenSach}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER_COVER;
                }}
              />
            </div>
            <div className="hero-book-meta">
              <span className="hero-book-badge">Mới cập nhật</span>
              <strong>{heroBook.TenSach}</strong>
              <span>{heroBook.TacGia}</span>
              <span className="hero-book-price">{formatCompactCurrency(heroBook.GiaBan)}</span>
            </div>
          </button>
        </section>
      )}

      {/* Khối 1: Sách Đề Xuất / Mới Cập Nhật */}
      {!keyword && recommendedBooks.length > 0 && (
        <section className="discovery-section">
          <div className="section-header-row">
            <div>
              <h2 className="section-title">Mới cập nhật &amp; Đề xuất</h2>
              <p className="section-subtitle">
                Rê chuột lên bìa sách chọn <strong>Xem nhanh</strong> để đọc tóm tắt &amp; trích đoạn
              </p>
            </div>
            <button
              type="button"
              className="section-link-btn"
              onClick={() => {
                resetFilters();
                document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Xem tất cả →
            </button>
          </div>

          <div className="book-grid">
            {recommendedBooks.map((book) => (
              <BookCard
                key={`rec-${book.MaSach}`}
                book={book}
                isSelected={previewDrawerOpen && activePreview?.MaSach === book.MaSach}
                onSelect={handleSelectBook}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        </section>
      )}

      {/* Khối 2: Danh Mục Sách & Lọc theo Thể loại */}
      <section id="categories-section" className="discovery-section">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">Danh mục sách</h2>
            <p className="section-subtitle">
              Hiển thị <strong>{pagination.total}</strong> đầu sách chọn lọc
            </p>
          </div>

          <div className="discovery-toolbar-controls">
            <label className="stock-checkbox-pill">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
              />
              <span>Chỉ còn hàng</span>
            </label>

            <select
              aria-label="Sắp xếp sách"
              className="sort-select-pill"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
          </div>
        </div>

        {/* Thanh lọc Thể loại dạng pill ngang */}
        <div className="category-pills-row">
          <button
            type="button"
            className={`category-pill ${categoryId === '' ? 'active' : ''}`}
            onClick={() => setCategoryId('')}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.MaTheLoai}
              type="button"
              className={`category-pill ${String(categoryId) === String(cat.MaTheLoai) ? 'active' : ''}`}
              onClick={() => setCategoryId(String(cat.MaTheLoai))}
            >
              {cat.TenTheLoai}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="book-grid" aria-busy="true" aria-label="Đang tải danh sách sách">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={`skeleton-${idx}`} className="book-card-skeleton">
                <div className="skeleton-cover" />
                <div className="skeleton-body">
                  <div className="skeleton-line short" />
                  <div className="skeleton-line" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-btn" />
                </div>
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ marginBottom: 14, color: 'var(--text-muted)', fontSize: 15 }}>
              Không tìm thấy cuốn sách nào phù hợp với bộ lọc hiện tại.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
              Xem tất cả sách
            </button>
          </div>
        ) : (
          <>
            <div className="book-grid">
              {books.map((book) => (
                <BookCard
                  key={book.MaSach}
                  book={book}
                  isSelected={previewDrawerOpen && activePreview?.MaSach === book.MaSach}
                  onSelect={handleSelectBook}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Trước
                </button>
                <span className="pagination-info">
                  Trang <strong>{pagination.page}</strong> / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau →
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <Footer />

      {/* Backdrop & Slide-over Quick Preview Drawer */}
      {previewDrawerOpen && (
        <div
          className="preview-drawer-backdrop"
          onClick={() => setPreviewDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`preview-drawer-panel ${previewDrawerOpen ? 'drawer-open' : ''}`}
        aria-label="Bảng xem nhanh sách"
      >
        <div className="preview-panel-top">
          <span className="preview-panel-badge">XEM NHANH SÁCH</span>
          <button
            type="button"
            className="preview-close-btn"
            onClick={() => setPreviewDrawerOpen(false)}
            aria-label="Đóng xem nhanh"
          >
            ✕
          </button>
        </div>

        {activePreview ? (
          <div className="preview-panel-content">
            <div className="preview-cover-box">
              <img
                src={activePreview.HinhAnh || PLACEHOLDER_COVER}
                alt={activePreview.TenSach}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER_COVER;
                }}
              />
            </div>

            <h3 className="preview-book-title">{activePreview.TenSach}</h3>
            <p className="preview-book-author">{activePreview.TacGia}</p>

            <div className="preview-stars-row">
              <span className="stars-gold">{renderStars(previewRating.rating)}</span>
              <span className="rating-text">{previewRating.rating} / 5.0</span>
            </div>

            <div className="preview-stats-card">
              <div className="preview-stat-item">
                <strong>{previewOutOfStock ? 'Hết hàng' : `${activePreview.SoLuongTon} cuốn`}</strong>
                <span>Tồn kho</span>
              </div>
              <div className="preview-stat-divider" />
              <div className="preview-stat-item">
                <strong>{previewRating.reviewCount} lượt</strong>
                <span>Đánh giá</span>
              </div>
              <div className="preview-stat-divider" />
              <div className="preview-stat-item">
                <strong className="preview-price-accent">
                  {formatCompactCurrency(activePreview.GiaBan)}
                </strong>
                <span>Giá bán</span>
              </div>
            </div>

            <div className="preview-summary-box">
              <div className="preview-summary-label">Tóm tắt nội dung</div>
              <p className="preview-summary-text">
                {loadingPreview
                  ? 'Đang tải thông tin tóm tắt...'
                  : activePreview.MoTa ||
                    'Nhấn "Chi tiết" hoặc "Đọc thử miễn phí" để khám phá nội dung cuốn sách này.'}
              </p>
            </div>

            <div className="preview-actions-stack">
              <button
                type="button"
                className="btn preview-read-btn"
                disabled={!activePreview.NoiDungDocThu}
                onClick={() => setShowSampleModal(true)}
              >
                {activePreview.NoiDungDocThu ? 'Đọc thử miễn phí' : 'Chưa có bản đọc thử'}
              </button>

              <div className="preview-secondary-row">
                <button
                  type="button"
                  className="btn preview-cart-btn"
                  disabled={previewOutOfStock}
                  onClick={() => handleAddToCart(activePreview.MaSach, activePreview.TenSach)}
                >
                  + Thêm vào giỏ
                </button>
                <Link to={`/books/${activePreview.MaSach}`} className="btn preview-detail-btn">
                  Chi tiết →
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </aside>

      {/* Popup Modal Đọc thử sách (UC04) */}
      {showSampleModal && activePreview && (
        <div className="modal-overlay" onClick={() => setShowSampleModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <strong className="modal-title-serif">
                  Trích đoạn đọc thử – {activePreview.TenSach}
                </strong>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Tác giả: {activePreview.TacGia}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowSampleModal(false)}
              >
                ✕ Đóng
              </button>
            </div>
            <div
              className="modal-body sample-reader-content"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(
                  activePreview.NoiDungDocThu ||
                    '<p>Chưa có nội dung đọc thử cho đầu sách này.</p>'
                )
              }}
            />
          </div>
        </div>
      )}

      {/* Toast Notification góc dưới phải */}
      {toast && (
        <div className={`toast-notification toast-${toast.type}`} role="status" aria-live="polite">
          <span>{toast.message}</span>
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => setToast(null)}
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
