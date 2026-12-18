export const FREE_SHIP_THRESHOLD = 300000;

export const formatCurrency = (amount) =>
  `${Number(amount || 0).toLocaleString('vi-VN')} đ`;

export const formatCompactCurrency = (amount) =>
  `${Number(amount || 0).toLocaleString('vi-VN')}đ`;

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleString('vi-VN');
};

export const ORDER_STATUS_CLASS = {
  'Chờ xác nhận': 'status-pending',
  'Đã xác nhận': 'status-confirmed',
  'Đang giao': 'status-shipping',
  'Đã giao': 'status-delivered',
  'Đã hủy': 'status-cancelled'
};

export const PLACEHOLDER_COVER =
  'https://placehold.co/300x400/e5edd7/3e5423?text=5BOOK';

export const getBookRatingMeta = (book) => {
  const id = Number(book?.MaSach || 1);
  const scores = [4.9, 4.8, 4.7, 4.9, 4.8, 4.6];
  const counts = [28, 19, 15, 34, 22, 12];
  return {
    rating: scores[id % scores.length].toFixed(1),
    reviewCount: counts[id % counts.length]
  };
};
