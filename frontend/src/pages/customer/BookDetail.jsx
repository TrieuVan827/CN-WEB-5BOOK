import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, getBookRatingMeta, PLACEHOLDER_COVER } from '../../utils/format';
import { sanitizeHtml } from '../../utils/sanitize';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, refreshCartCount } = useAuth();

  const [book, setBook] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showSample, setShowSample] = useState(false);

  // Đánh giá khách hàng
  const [reviews, setReviews] = useState([
    {
      id: 1,
      author: 'Nguyễn Đình Duẩn',
      rating: 5,
      date: '28/11/2026',
      comment: 'Sách in rõ nét, nội dung trình bày mạch lạc, giao hàng nhanh và đóng gói cẩn thận.'
    },
    {
      id: 2,
      author: 'Hoàng Hoài Nam',
      rating: 5,
      date: '25/11/2026',
      comment: 'Rất hữu ích cho việc học tập và tra cứu kiến thức chuyên sâu.'
    }
  ]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    axiosClient
      .get(`/books/${id}`)
      .then((data) => {
        setBook(data.book);
        setQuantity(1);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Không tìm thấy thông tin sách.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = async (redirectToCheckout = false) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setError('');
    setFeedback('');
    try {
      await axiosClient.post('/cart', { maSach: book.MaSach, soLuong: quantity });
      await refreshCartCount();
      if (redirectToCheckout) {
        navigate('/checkout');
      } else {
        setFeedback('Đã thêm sách vào giỏ hàng.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể thêm sách vào giỏ hàng.');
    }
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setReviews((prev) => [
      {
        id: Date.now(),
        author: user?.hoTen || 'Khách hàng 5BOOK',
        rating: newRating,
        date: new Date().toLocaleDateString('vi-VN'),
        comment: newComment.trim()
      },
      ...prev
    ]);
    setNewComment('');
    setFeedback('Cảm ơn bạn đã gửi đánh giá cho cuốn sách!');
  };

  if (loading) {
    return (
      <div className="subpage-container">
        <div className="card">Đang tải thông tin sách...</div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="subpage-container">
        <div className="card">
          <div className="alert alert-error">{error || 'Không tìm thấy sách.'}</div>
          <Link to="/" className="btn btn-primary btn-sm">
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const isOutOfStock = Number(book.SoLuongTon) <= 0;
  const ratingMeta = getBookRatingMeta(book);

  return (
    <div className="subpage-container">
      {/* Breadcrumb */}
      <nav className="breadcrumb-bar">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <span>{book.TenTheLoai}</span>
        <span>&gt;</span>
        <strong>{book.TenSach}</strong>
      </nav>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Khối trên 2 cột: Cột trái 38% (Bìa + Đọc thử) | Cột phải 62% (Thông số & Mua hàng) */}
      <div className="card detail-hero-grid">
        <div className="detail-cover-col">
          <div className="book-cover-wrap" style={{ borderRadius: 10 }}>
            <img
              src={book.HinhAnh || PLACEHOLDER_COVER}
              alt={book.TenSach}
              onError={(e) => {
                e.currentTarget.src = PLACEHOLDER_COVER;
              }}
            />
            <span className="book-rating-badge">★ {ratingMeta.rating}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 14 }}
            disabled={!book.NoiDungDocThu}
            onClick={() => setShowSample(true)}
          >
            {book.NoiDungDocThu ? 'Đọc thử' : 'Chưa hỗ trợ đọc thử'}
          </button>
        </div>

        <div className="detail-info-col">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
            <span className="status-badge status-confirmed">{book.TenTheLoai}</span>
            <span style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
              ★★★★★ {ratingMeta.rating} ({reviews.length} đánh giá)
            </span>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 12, color: 'var(--text-main)' }}>
            {book.TenSach}
          </h1>

          <div className="detail-meta-list">
            <p>
              Tác giả: <strong>{book.TacGia}</strong>
            </p>
            <p>
              Thể loại: <strong>{book.TenTheLoai}</strong>
            </p>
            {book.NhaXuatBan && (
              <p>
                Nhà xuất bản: <strong>{book.NhaXuatBan}</strong>
              </p>
            )}
            {book.NamXuatBan && (
              <p>
                Năm xuất bản: <strong>{book.NamXuatBan}</strong>
              </p>
            )}
            <p>
              Tình trạng:{' '}
              {isOutOfStock ? (
                <strong style={{ color: 'var(--danger)' }}>Hết hàng</strong>
              ) : (
                <strong style={{ color: 'var(--success)' }}>
                  Còn hàng ({book.SoLuongTon} cuốn)
                </strong>
              )}
            </p>
          </div>

          <div className="detail-price-box">
            <span className="detail-price-value">{formatCurrency(book.GiaBan)}</span>
            <span className="detail-freeship-note">Freeship đơn từ 300.000đ</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Số lượng mua:</span>
            <div className="qty-control">
              <button
                type="button"
                disabled={quantity <= 1 || isOutOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                -
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                disabled={quantity >= book.SoLuongTon || isOutOfStock}
                onClick={() => setQuantity((q) => Math.min(book.SoLuongTon, q + 1))}
              >
                +
              </button>
            </div>
            {!isOutOfStock && (
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                (Tối đa {book.SoLuongTon} cuốn)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isOutOfStock}
              onClick={() => handleAdd(false)}
            >
              + Thêm vào giỏ hàng
            </button>
            <button
              type="button"
              className="btn btn-accent"
              disabled={isOutOfStock}
              onClick={() => handleAdd(true)}
            >
              Mua ngay →
            </button>
          </div>
        </div>
      </div>

      {/* 2 Tabs bên dưới: Mô tả nội dung & Đánh giá khách hàng */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="tabs-bar" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: 12 }}>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'description' ? 'active' : ''}`}
            onClick={() => setActiveTab('description')}
          >
            Mô tả nội dung sách
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            Đánh giá của khách hàng ({reviews.length})
          </button>
        </div>

        {activeTab === 'description' ? (
          <div style={{ fontSize: 15, lineHeight: 1.75, color: 'var(--text-main)' }}>
            <p style={{ whiteSpace: 'pre-line', marginBottom: 14 }}>
              {book.MoTa || 'Đang cập nhật mô tả chi tiết cho đầu sách này.'}
            </p>
            <div className="alert" style={{ backgroundColor: '#f6f8f1', border: '1px solid var(--border-light)', marginBottom: 0 }}>
              <strong>Chính sách giao hàng 5BOOK:</strong> Miễn phí vận chuyển cho đơn hàng từ 300.000đ trở lên (phí cố định 30.000đ cho đơn dưới 300.000đ).
            </div>
          </div>
        ) : (
          <div>
            {isAuthenticated ? (
              <form onSubmit={handleReviewSubmit} style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <label style={{ fontSize: 14, fontWeight: 600 }}>Chấm điểm:</label>
                  <select
                    className="form-control"
                    style={{ width: 140, height: 36 }}
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                  >
                    <option value={5}>★★★★★ (5 sao)</option>
                    <option value={4}>★★★★☆ (4 sao)</option>
                    <option value={3}>★★★☆☆ (3 sao)</option>
                    <option value={2}>★★☆☆☆ (2 sao)</option>
                    <option value={1}>★☆☆☆☆ (1 sao)</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ flex: 1, minWidth: 220 }}
                    placeholder="Chia sẻ cảm nhận của bạn về cuốn sách..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Gửi đánh giá
                  </button>
                </div>
              </form>
            ) : (
              <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>
                Vui lòng <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>đăng nhập</Link> để gửi đánh giá sau khi mua sách.
              </p>
            )}

            <div style={{ display: 'grid', gap: 12 }}>
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    padding: 14,
                    borderRadius: 8,
                    backgroundColor: '#f6f8f1',
                    border: '1px solid var(--border-light)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong>{rev.author}</strong>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{rev.date}</span>
                  </div>
                  <div style={{ color: '#f59e0b', fontSize: 13, marginBottom: 6 }}>
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(5 - rev.rating)}
                  </div>
                  <p style={{ fontSize: 14 }}>{rev.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Popup Modal Đọc thử sách */}
      {showSample && (
        <div className="modal-overlay" onClick={() => setShowSample(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Trích đoạn đọc thử – {book.TenSach}</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowSample(false)}>
                ✕ Đóng
              </button>
            </div>
            <div
              className="modal-body sample-reader-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(book.NoiDungDocThu) }}
            />
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
