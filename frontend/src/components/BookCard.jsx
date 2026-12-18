import { Link } from 'react-router-dom';
import { formatCompactCurrency, getBookRatingMeta, PLACEHOLDER_COVER } from '../utils/format';

export default function BookCard({
  book,
  isSelected = false,
  onSelect,
  onAddToCart
}) {
  const isOutOfStock = Number(book.SoLuongTon) <= 0;
  const { rating } = getBookRatingMeta(book);

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onSelect) {
      onSelect(book);
    }
  };

  return (
    <article className={`book-card ${isSelected ? 'selected' : ''}`}>
      <Link to={`/books/${book.MaSach}`} className="book-cover-wrap">
        <img
          src={book.HinhAnh || PLACEHOLDER_COVER}
          alt={book.TenSach}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = PLACEHOLDER_COVER;
          }}
        />
        <span className="book-rating-badge">★ {rating}</span>
        {isOutOfStock && <span className="book-stock-tag">Hết hàng</span>}

        {onSelect && (
          <button
            type="button"
            className="book-quickview-fab"
            onClick={handleQuickView}
            title="Xem nhanh & đọc thử"
            aria-label={`Xem nhanh ${book.TenSach}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Xem nhanh</span>
          </button>
        )}
      </Link>

      <div className="book-card-body">
        <span className="book-category-label">{book.TenTheLoai}</span>
        <Link to={`/books/${book.MaSach}`} className="book-title">
          {book.TenSach}
        </Link>
        <p className="book-author">{book.TacGia}</p>

        <div className="book-price-row">
          <span className="book-price">{formatCompactCurrency(book.GiaBan)}</span>
          <span className={`book-stock-mini ${isOutOfStock ? 'out' : 'in'}`}>
            {isOutOfStock ? 'Hết' : `Còn ${book.SoLuongTon}`}
          </span>
        </div>

        <div className="book-card-actions">
          {onAddToCart && (
            <button
              type="button"
              className="btn btn-primary btn-xs book-add-btn"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(book.MaSach, book.TenSach)}
            >
              {isOutOfStock ? 'Tạm hết hàng' : '+ Thêm vào giỏ'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
