import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import AdminLayout from '../../components/AdminLayout';
import { formatCurrency, formatDateTime, ORDER_STATUS_CLASS } from '../../utils/format';

const STATUS_TABS = ['', 'Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy'];

const NEXT_STATUS_OPTIONS = {
  'Chờ xác nhận': ['Đã xác nhận', 'Đang giao', 'Đã hủy'],
  'Đã xác nhận': ['Đang giao', 'Đã giao', 'Đã hủy'],
  'Đang giao': ['Đã giao', 'Đã hủy'],
  'Đã giao': [],
  'Đã hủy': []
};

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (keyword.trim()) params.keyword = keyword.trim();

      const data = await axiosClient.get('/admin/orders', { params });
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, keyword]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (maDonHang, nextStatus) => {
    if (!nextStatus) return;

    const confirmMsg =
      nextStatus === 'Đã hủy'
        ? `Xác nhận HỦY đơn #${maDonHang}? Hệ thống sẽ tự động hoàn lại số lượng tồn kho.`
        : `Cập nhật trạng thái đơn #${maDonHang} sang "${nextStatus}"?`;

    if (!window.confirm(confirmMsg)) return;

    setError('');
    setFeedback('');
    try {
      const res = await axiosClient.put(`/admin/orders/${maDonHang}/status`, { trangThai: nextStatus });
      setFeedback(res.message || 'Cập nhật trạng thái đơn hàng thành công.');
      if (selectedOrder?.order?.MaDonHang === maDonHang) {
        setSelectedOrder(null);
      }
      await fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái đơn hàng.');
    }
  };

  const handleViewDetail = async (maDonHang) => {
    setError('');
    try {
      const data = await axiosClient.get(`/admin/orders/${maDonHang}`);
      setSelectedOrder({ order: data.order, items: data.items || [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải chi tiết đơn hàng.');
    }
  };

  return (
    <AdminLayout title="Quản lý đơn hàng">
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
        <input
          type="text"
          className="form-control"
          style={{ maxWidth: 360 }}
          placeholder="Tìm theo mã đơn, tên người nhận hoặc SĐT..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Lưu ý: Chuyển đơn sang <strong>Đã hủy</strong> sẽ kích hoạt Transaction tự động hoàn trả tồn kho.
        </span>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card table-wrap">
        {loading ? (
          <p>Đang tải danh sách đơn hàng...</p>
        ) : orders.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>Không có đơn hàng nào phù hợp.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Ngày đặt</th>
                <th>Khách hàng / Người nhận</th>
                <th>Tổng tiền</th>
                <th>PTTT</th>
                <th>Trạng thái</th>
                <th>Cập nhật tuần tự</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => {
                const nextOptions = NEXT_STATUS_OPTIONS[ord.TrangThai] || [];
                return (
                  <tr key={ord.MaDonHang}>
                    <td><strong>#{ord.MaDonHang}</strong></td>
                    <td>{formatDateTime(ord.NgayDat)}</td>
                    <td>
                      <strong>{ord.TenNguoiNhan}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {ord.SDTNguoiNhan} • {ord.Email}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {formatCurrency(ord.TongThanhToan)}
                    </td>
                    <td style={{ fontSize: 13 }}>{ord.PhuongThucThanhToan}</td>
                    <td>
                      <span className={`status-badge ${ORDER_STATUS_CLASS[ord.TrangThai] || ''}`}>
                        {ord.TrangThai}
                      </span>
                    </td>
                    <td>
                      {nextOptions.length > 0 ? (
                        <select
                          className="form-control"
                          style={{ height: 34, minWidth: 155, fontSize: 13 }}
                          value=""
                          onChange={(e) => handleStatusChange(ord.MaDonHang, e.target.value)}
                        >
                          <option value="">-- Chuyển trạng thái --</option>
                          {nextOptions.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Đã khóa trạng thái</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => handleViewDetail(ord.MaDonHang)}
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Chi tiết đơn hàng #{selectedOrder.order.MaDonHang}</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedOrder(null)}>
                ✕ Đóng
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gap: 6, fontSize: 14, marginBottom: 16 }}>
                <p>
                  Trạng thái:{' '}
                  <span className={`status-badge ${ORDER_STATUS_CLASS[selectedOrder.order.TrangThai] || ''}`}>
                    {selectedOrder.order.TrangThai}
                  </span>
                </p>
                <p>Ngày đặt: <strong>{formatDateTime(selectedOrder.order.NgayDat)}</strong></p>
                <p>Người nhận: <strong>{selectedOrder.order.TenNguoiNhan}</strong> ({selectedOrder.order.SDTNguoiNhan})</p>
                <p>Địa chỉ giao: <strong>{selectedOrder.order.DiaChiGiaoHang}</strong></p>
                <p>Phương thức TT: <strong>{selectedOrder.order.PhuongThucThanhToan}</strong></p>
              </div>

              <div className="table-wrap" style={{ marginBottom: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Tên sách</th>
                      <th>Đơn giá lúc mua</th>
                      <th>SL</th>
                      <th>Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item) => (
                      <tr key={item.MaChiTiet}>
                        <td>{item.TenSach}</td>
                        <td>{formatCurrency(item.DonGiaLucMua)}</td>
                        <td>{item.SoLuong}</td>
                        <td>{formatCurrency(item.ThanhTien)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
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
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
