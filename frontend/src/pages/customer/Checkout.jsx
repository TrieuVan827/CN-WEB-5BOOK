import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/format';

export default function Checkout() {
  const { refreshCartCount } = useAuth();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ tongTienHang: 0, phiVanChuyen: 0, tongThanhToan: 0 });
  const [form, setForm] = useState({
    tenNguoiNhan: '',
    sdtNguoiNhan: '',
    diaChiGiaoHang: '',
    phuongThucThanhToan: 'COD'
  });
  const [onlineConfirmed, setOnlineConfirmed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    const loadCheckoutData = async () => {
      setLoading(true);
      try {
        const [cartData, profileData] = await Promise.all([
          axiosClient.get('/cart'),
          axiosClient.get('/auth/me')
        ]);
        setItems(cartData.items || []);
        setSummary(cartData.summary || { tongTienHang: 0, phiVanChuyen: 0, tongThanhToan: 0 });

        const u = profileData.user;
        if (u) {
          setForm((prev) => ({
            ...prev,
            tenNguoiNhan: u.HoTen || '',
            sdtNguoiNhan: u.SoDienThoai || '',
            diaChiGiaoHang: u.DiaChi || ''
          }));
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Không thể tải thông tin thanh toán.');
      } finally {
        setLoading(false);
      }
    };

    loadCheckoutData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.phuongThucThanhToan === 'Thanh toán trực tuyến (Mô phỏng)' && !onlineConfirmed) {
      setError('Vui lòng xác nhận hoàn tất bước thanh toán trực tuyến mô phỏng trước khi đặt hàng.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await axiosClient.post('/orders', form);
      await refreshCartCount();
      setCreatedOrder(data.order);
    } catch (err) {
      setError(err.response?.data?.message || 'Đặt hàng thất bại. Vui lòng kiểm tra lại tồn kho.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="subpage-container">
        <div className="card">Đang chuẩn bị thông tin đặt hàng...</div>
      </div>
    );
  }

  if (createdOrder) {
    return (
      <div className="subpage-container">
        <div className="card" style={{ maxWidth: 620, margin: '16px auto', textAlign: 'center', padding: 32 }}>
          <span className="status-badge status-delivered" style={{ marginBottom: 12 }}>
            Đặt hàng thành công
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>
            Mã đơn hàng: #{createdOrder.maDonHang}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            Trạng thái hiện tại: <strong>{createdOrder.trangThai}</strong>
          </p>

          <div
            style={{
              textAlign: 'left',
              backgroundColor: 'var(--canvas-bg)',
              padding: 16,
              borderRadius: 8,
              marginBottom: 24,
              display: 'grid',
              gap: 8,
              fontSize: 14
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tiền hàng:</span>
              <strong>{formatCurrency(createdOrder.tongTienHang)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{Number(createdOrder.phiVanChuyen) === 0 ? 'Phí vận chuyển (Miễn phí):' : 'Phí vận chuyển:'}</span>
              <strong>{formatCurrency(createdOrder.phiVanChuyen)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
              <strong>Tổng thanh toán:</strong>
              <strong style={{ color: 'var(--accent)' }}>{formatCurrency(createdOrder.tongThanhToan)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Phương thức thanh toán:</span>
              <strong>{createdOrder.phuongThucThanhToan}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/orders" className="btn btn-primary">
              Theo dõi đơn hàng
            </Link>
            <Link to="/" className="btn btn-outline">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="subpage-container">
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Không có sản phẩm nào trong giỏ hàng để thanh toán.
          </p>
          <Link to="/" className="btn btn-primary">
            Quay lại danh sách sách
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="subpage-container">
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>Đặt hàng &amp; Xác nhận thanh toán</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="two-col-layout">
        <div className="card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Thông tin địa chỉ nhận hàng</h2>

          <div className="form-group">
            <label htmlFor="tenNguoiNhan">Họ tên người nhận *</label>
            <input
              id="tenNguoiNhan"
              type="text"
              className="form-control"
              value={form.tenNguoiNhan}
              onChange={(e) => setForm((prev) => ({ ...prev, tenNguoiNhan: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="sdtNguoiNhan">Số điện thoại nhận hàng *</label>
            <input
              id="sdtNguoiNhan"
              type="text"
              className="form-control"
              value={form.sdtNguoiNhan}
              onChange={(e) => setForm((prev) => ({ ...prev, sdtNguoiNhan: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="diaChiGiaoHang">Địa chỉ giao hàng chi tiết *</label>
            <textarea
              id="diaChiGiaoHang"
              rows={3}
              className="form-control"
              value={form.diaChiGiaoHang}
              onChange={(e) => setForm((prev) => ({ ...prev, diaChiGiaoHang: e.target.value }))}
              required
            />
          </div>

          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '20px 0 12px' }}>Phương thức thanh toán</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="radio"
                name="payment"
                value="COD"
                checked={form.phuongThucThanhToan === 'COD'}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, phuongThucThanhToan: e.target.value }));
                  setOnlineConfirmed(false);
                }}
              />
              <span>Thanh toán khi nhận hàng (COD - Mặc định)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="radio"
                name="payment"
                value="Thanh toán trực tuyến (Mô phỏng)"
                checked={form.phuongThucThanhToan === 'Thanh toán trực tuyến (Mô phỏng)'}
                onChange={(e) => setForm((prev) => ({ ...prev, phuongThucThanhToan: e.target.value }))}
              />
              <span>Thanh toán trực tuyến (Mô phỏng cổng TT)</span>
            </label>

            {form.phuongThucThanhToan === 'Thanh toán trực tuyến (Mô phỏng)' && (
              <div className="alert" style={{ backgroundColor: '#eef4e5', border: '1px solid #c5d4ae', marginTop: 4 }}>
                <p style={{ marginBottom: 8, fontSize: 13 }}>
                  <strong>Cổng thanh toán mô phỏng:</strong> Không phát sinh giao dịch tiền thật.
                </p>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={onlineConfirmed}
                    onChange={(e) => setOnlineConfirmed(e.target.checked)}
                  />
                  Xác nhận đã hoàn tất thanh toán mô phỏng ({formatCurrency(summary.tongThanhToan)})
                </label>
              </div>
            )}
          </div>
        </div>

        <aside className="card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Tóm tắt đơn hàng</h2>

          <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
            {items.map((item) => (
              <div
                key={item.MaSach}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 14,
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: 8
                }}
              >
                <span>
                  {item.TenSach} <strong>x{item.SoLuong}</strong>
                </span>
                <span>{formatCurrency(item.ThanhTien)}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 8, fontSize: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tạm tính tiền hàng:</span>
              <strong>{formatCurrency(summary.tongTienHang)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Phí vận chuyển:</span>
              <strong>{summary.phiVanChuyen === 0 ? '0 đ (Miễn phí)' : formatCurrency(summary.phiVanChuyen)}</strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '1px solid var(--border-light)',
                paddingTop: 10,
                fontSize: 17
              }}
            >
              <strong>Tổng thanh toán:</strong>
              <strong style={{ color: 'var(--accent)' }}>{formatCurrency(summary.tongThanhToan)}</strong>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Đang xử lý giao dịch...' : 'Xác nhận đặt hàng →'}
          </button>
        </aside>
      </form>

      <Footer />
    </div>
  );
}
