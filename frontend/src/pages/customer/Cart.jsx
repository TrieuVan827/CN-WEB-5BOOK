import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, FREE_SHIP_THRESHOLD, PLACEHOLDER_COVER } from '../../utils/format';

export default function Cart() {
  const navigate = useNavigate();
  const { refreshCartCount } = useAuth();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ tongSoLuong: 0, tongTienHang: 0, phiVanChuyen: 0, tongThanhToan: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await axiosClient.get('/cart');
      setItems(data.items || []);
      setSummary(data.summary || { tongSoLuong: 0, tongTienHang: 0, phiVanChuyen: 0, tongThanhToan: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải giỏ hàng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleUpdateQty = async (maSach, newQty) => {
    if (newQty < 1) return;
    setError('');
    try {
      await axiosClient.put(`/cart/${maSach}`, { soLuong: newQty });
      await Promise.all([fetchCart(), refreshCartCount()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật số lượng.');
    }
  };

  const handleRemove = async (maSach) => {
    setError('');
    try {
      await axiosClient.delete(`/cart/${maSach}`);
      await Promise.all([fetchCart(), refreshCartCount()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể xóa sách khỏi giỏ hàng.');
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa toàn bộ giỏ hàng?')) return;
    setError('');
    try {
      await axiosClient.delete('/cart');
      await Promise.all([fetchCart(), refreshCartCount()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể làm trống giỏ hàng.');
    }
  };

  if (loading) {
    return (
      <div className="subpage-container">
        <div className="card">Đang tải giỏ hàng...</div>
      </div>
    );
  }

  const remainingForFreeShip = Math.max(0, FREE_SHIP_THRESHOLD - summary.tongTienHang);
  const freeShipPercent = Math.min(100, Math.round((summary.tongTienHang / FREE_SHIP_THRESHOLD) * 100));

  return (
    <div className="subpage-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Giỏ hàng của bạn</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Tự động kiểm tra tồn kho (SoLuong &lt;= SoLuongTon) trước khi đặt hàng
          </p>
        </div>
        {items.length > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleClearCart}>
            Xóa tất cả
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Giỏ hàng của bạn đang trống.
          </p>
          <Link to="/" className="btn btn-primary">
            Quay lại danh sách sách
          </Link>
        </div>
      ) : (
        <div className="two-col-layout">
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Đơn giá</th>
                  <th>Số lượng</th>
                  <th>Thành tiền</th>
                  <th>Xóa</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.MaSach}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img
                          src={item.HinhAnh || PLACEHOLDER_COVER}
                          alt={item.TenSach}
                          style={{ width: 48, height: 64, objectFit: 'cover', borderRadius: 6 }}
                          onError={(e) => {
                            e.currentTarget.src = PLACEHOLDER_COVER;
                          }}
                        />
                        <div>
                          <Link to={`/books/${item.MaSach}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                            {item.TenSach}
                          </Link>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Tồn kho hiện có: {item.SoLuongTon} cuốn
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{formatCurrency(item.GiaBan)}</td>
                    <td>
                      <div className="qty-control">
                        <button
                          type="button"
                          disabled={item.SoLuong <= 1}
                          onClick={() => handleUpdateQty(item.MaSach, item.SoLuong - 1)}
                        >
                          -
                        </button>
                        <span>{item.SoLuong}</span>
                        <button
                          type="button"
                          disabled={item.SoLuong >= item.SoLuongTon}
                          onClick={() => handleUpdateQty(item.MaSach, item.SoLuong + 1)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(item.ThanhTien)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => handleRemove(item.MaSach)}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className="card">
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Tóm tắt giỏ hàng</h2>
            <div style={{ display: 'grid', gap: 10, fontSize: 14, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Số lượng sách:</span>
                <strong>{summary.tongSoLuong} cuốn</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tạm tính tiền hàng:</span>
                <strong>{formatCurrency(summary.tongTienHang)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Phí vận chuyển dự kiến:</span>
                <strong>{summary.phiVanChuyen === 0 ? 'Miễn phí (0 đ)' : formatCurrency(summary.phiVanChuyen)}</strong>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ height: 8, backgroundColor: '#dce4d0', borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
                <div
                  style={{
                    width: `${freeShipPercent}%`,
                    height: '100%',
                    backgroundColor: remainingForFreeShip === 0 ? 'var(--success)' : 'var(--primary)',
                    transition: 'width 0.25s'
                  }}
                />
              </div>
              {remainingForFreeShip > 0 ? (
                <div className="alert" style={{ backgroundColor: '#eef4e5', color: 'var(--primary)', marginBottom: 0 }}>
                  Mua thêm <strong>{formatCurrency(remainingForFreeShip)}</strong> để được miễn phí vận chuyển!
                </div>
              ) : (
                <div className="alert alert-success" style={{ marginBottom: 0 }}>
                  Đơn hàng đã đủ điều kiện miễn phí vận chuyển (0 đ).
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '1px solid var(--border-light)',
                paddingTop: 12,
                marginBottom: 16,
                fontSize: 16
              }}
            >
              <strong>Tổng tạm tính:</strong>
              <strong style={{ color: 'var(--accent)' }}>{formatCurrency(summary.tongThanhToan)}</strong>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate('/checkout')}
            >
              Tiến hành đặt hàng →
            </button>
          </aside>
        </div>
      )}

      <Footer />
    </div>
  );
}
