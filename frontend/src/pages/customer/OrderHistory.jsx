import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateTime, ORDER_STATUS_CLASS, PLACEHOLDER_COVER } from '../../utils/format';

const STATUS_TABS = ['', 'Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy'];
const TRACKING_STEPS = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao'];

export default function OrderHistory() {
  const navigate = useNavigate();
  const { refreshCartCount } = useAuth();

  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const data = await axiosClient.get('/orders', { params });
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải lịch sử đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewDetail = async (maDonHang) => {
    setError('');
    try {
      const data = await axiosClient.get(`/orders/${maDonHang}`);
      setSelectedOrder({ order: data.order, items: data.items || [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải chi tiết đơn hàng.');
    }
  };

  const handleCancelOrder = async (maDonHang) => {
    if (!window.confirm(`Bạn chắc chắn muốn hủy đơn hàng #${maDonHang}?`)) return;
    setError('');
    setFeedback('');
    try {
      const data = await axiosClient.put(`/orders/${maDonHang}/cancel`);
      setFeedback(data.message || 'Đã hủy đơn hàng và hoàn lại số lượng tồn kho.');
      setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể hủy đơn hàng.');
    }
  };

  const handleReorder = async (orderItems) => {
    setError('');
    const succeeded = [];
    const failed = [];
    for (const item of orderItems) {
      try {
        await axiosClient.post('/cart', { maSach: item.MaSach, soLuong: item.SoLuong });
        succeeded.push(item.TenSach || `#${item.MaSach}`);
      } catch (err) {
        failed.push(`${item.TenSach || `#${item.MaSach}`} (${err.response?.data?.message || 'không đủ tồn kho'})`);
      }
    }
    await refreshCartCount();
    if (failed.length === 0) {
      navigate('/cart');
    } else {
      setError(
        `Đã thêm ${succeeded.length}/${orderItems.length} sách vào giỏ. Không thể thêm: ${failed.join('; ')}.`
      );
    }
  };

  const activeStepIndex = selectedOrder
    ? TRACKING_STEPS.indexOf(selectedOrder.order.TrangThai)
    : -1;

  return (
    <div className="subpage-container">
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Lịch sử mua hàng &amp; Theo dõi đơn</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Theo dõi trạng thái xử lý đơn hàng và chi tiết Snapshot đơn giá tại thời điểm mua
        </p>
      </div>

      <div className="tabs-bar">
        {STATUS_TABS.map((status) => (
          <button
            key={status || 'all'}
            type="button"
            className={`tab-btn ${statusFilter === status ? 'active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status || 'Tất cả'}
          </button>
        ))}
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Đang tải đơn hàng...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>Bạn chưa có đơn hàng nào.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Ngày đặt</th>
                <th>Người nhận</th>
                <th>Số lượng</th>
                <th>Tổng tiền</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.MaDonHang}>
                  <td><strong>#{ord.MaDonHang}</strong></td>
                  <td>{formatDateTime(ord.NgayDat)}</td>
                  <td>{ord.TenNguoiNhan}</td>
                  <td>{ord.TongSoLuongSach} cuốn</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {formatCurrency(ord.TongThanhToan)}
                  </td>
                  <td>
                    <span className={`status-badge ${ORDER_STATUS_CLASS[ord.TrangThai] || ''}`}>
                      {ord.TrangThai}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleViewDetail(ord.MaDonHang)}
                      >
                        Xem chi tiết
                      </button>
                      {ord.TrangThai === 'Chờ xác nhận' && (
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => handleCancelOrder(ord.MaDonHang)}
                        >
                          Hủy đơn
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Chi tiết &amp; Theo dõi đơn hàng #{selectedOrder.order.MaDonHang}</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedOrder(null)}>
                ✕ Đóng
              </button>
            </div>
            <div className="modal-body">
              {/* Thanh tiến trình theo dõi đơn hàng */}
              {selectedOrder.order.TrangThai === 'Đã hủy' ? (
                <div className="alert alert-error" style={{ textAlign: 'center', fontWeight: 600 }}>
                  Đơn hàng này đã bị hủy (Số lượng tồn kho đã được hoàn trả).
                </div>
              ) : (
                <div className="order-stepper">
                  {TRACKING_STEPS.map((step, idx) => (
                    <div
                      key={step}
                      className={`order-step-item ${idx <= activeStepIndex ? 'completed' : ''}`}
                    >
                      <div className="order-step-dot">{idx + 1}</div>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'grid', gap: 6, fontSize: 14, marginBottom: 16 }}>
                <p>Ngày đặt: <strong>{formatDateTime(selectedOrder.order.NgayDat)}</strong></p>
                <p>Người nhận: <strong>{selectedOrder.order.TenNguoiNhan}</strong> ({selectedOrder.order.SDTNguoiNhan})</p>
                <p>Địa chỉ giao: <strong>{selectedOrder.order.DiaChiGiaoHang}</strong></p>
                <p>Phương thức TT: <strong>{selectedOrder.order.PhuongThucThanhToan}</strong></p>
              </div>

              <div className="table-wrap" style={{ marginBottom: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Sách</th>
                      <th>Đơn giá lúc mua</th>
                      <th>SL</th>
                      <th>Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item) => (
                      <tr key={item.MaChiTiet}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <img
                              src={item.HinhAnh || PLACEHOLDER_COVER}
                              alt={item.TenSach}
                              style={{ width: 36, height: 48, objectFit: 'cover', borderRadius: 4 }}
                              onError={(e) => {
                                e.currentTarget.src = PLACEHOLDER_COVER;
                              }}
                            />
                            <span>{item.TenSach}</span>
                          </div>
                        </td>
                        <td>{formatCurrency(item.DonGiaLucMua)}</td>
                        <td>{item.SoLuong}</td>
                        <td>{formatCurrency(item.ThanhTien)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'grid', gap: 6, fontSize: 14, marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tiền hàng:</span>
                  <strong>{formatCurrency(selectedOrder.order.TongTienHang)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Phí vận chuyển:</span>
                  <strong>{formatCurrency(selectedOrder.order.PhiVanChuyen)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
                  <strong>Tổng thanh toán:</strong>
                  <strong style={{ color: 'var(--accent)' }}>
                    {formatCurrency(selectedOrder.order.TongThanhToan)}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {selectedOrder.order.TrangThai === 'Chờ xác nhận' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleCancelOrder(selectedOrder.order.MaDonHang)}
                  >
                    Hủy đơn hàng
                  </button>
                )}
                {selectedOrder.order.TrangThai === 'Đã giao' && selectedOrder.items[0] && (
                  <Link
                    to={`/books/${selectedOrder.items[0].MaSach}`}
                    className="btn btn-outline btn-sm"
                  >
                    Đánh giá sách
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleReorder(selectedOrder.items)}
                >
                  Mua lại đơn này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
