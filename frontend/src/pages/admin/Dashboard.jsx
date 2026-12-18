import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import AdminLayout from '../../components/AdminLayout';
import { formatCurrency } from '../../utils/format';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = () => {
    setLoading(true);
    setError('');
    axiosClient
      .get('/admin/dashboard')
      .then((res) => setData(res))
      .catch((err) => setError(err.response?.data?.message || 'Không thể tải dữ liệu Dashboard.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <AdminLayout title="Dashboard tổng quan">
        <div className="card">Đang tải dữ liệu thống kê...</div>
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout title="Dashboard tổng quan">
        <div className="alert alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <span>{error || 'Không có dữ liệu.'}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadDashboard}>Thử lại</button>
        </div>
      </AdminLayout>
    );
  }

  const { kpi, doanhThuTheoNgay = [], topSachBanChay = [], sachSapHetHang = [] } = data;
  const maxRevenue = Math.max(...doanhThuTheoNgay.map((d) => Number(d.DoanhThu || 0)), 1);

  return (
    <AdminLayout title="Dashboard tổng quan">
      {/* 4 Thẻ chỉ số KPI */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-card-accent">
          <div className="kpi-label">TỔNG DOANH THU</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {formatCurrency(kpi.TongDoanhThu)}
          </div>
          <div className="kpi-sub">Tính trên các đơn Đã giao</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">TỔNG ĐƠN HÀNG</div>
          <div className="kpi-value">{kpi.TongDonHang} đơn</div>
          <div className="kpi-sub" style={{ color: 'var(--warning)' }}>
            {kpi.DonChoXacNhan} đơn Chờ xác nhận
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">TỔNG ĐẦU SÁCH</div>
          <div className="kpi-value">{kpi.TongSach} đầu sách</div>
          <div className="kpi-sub" style={{ color: sachSapHetHang.length > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {sachSapHetHang.length} đầu sách sắp hết kho
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">KHÁCH HÀNG</div>
          <div className="kpi-value">{kpi.TongKhachHang} tài khoản</div>
          <div className="kpi-sub" style={{ color: 'var(--success)' }}>
            Đang hoạt động
          </div>
        </div>
      </div>

      {/* Biểu đồ doanh thu theo ngày */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-serif)' }}>
            Doanh thu &amp; đơn hàng (7 ngày gần nhất)
          </h2>
          <Link to="/admin/orders" className="btn btn-outline btn-xs">
            Xem tất cả đơn →
          </Link>
        </div>

        {doanhThuTheoNgay.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chưa phát sinh doanh thu hoàn tất.</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {doanhThuTheoNgay.map((row) => {
              const widthPct = Math.max(4, Math.round((Number(row.DoanhThu) / maxRevenue) * 100));
              return (
                <div
                  key={row.Ngay}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '100px 1fr 175px',
                    gap: 12,
                    alignItems: 'center',
                    fontSize: 13
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{row.Ngay}</span>
                  <div style={{ backgroundColor: '#F1F5F9', borderRadius: 999, height: 12, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${widthPct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, var(--primary) 0%, #c02652 100%)',
                        borderRadius: 999,
                        transition: 'width 0.35s ease'
                      }}
                    />
                  </div>
                  <strong style={{ textAlign: 'right', color: 'var(--text-main)' }}>
                    {formatCurrency(row.DoanhThu)} ({row.SoDon} đơn)
                  </strong>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bảng Top sách bán chạy & Cảnh báo tồn kho thấp */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="card table-wrap">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, fontFamily: 'var(--font-serif)' }}>
            Top 5 sách bán chạy
          </h2>
          {topSachBanChay.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chưa có dữ liệu bán hàng.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Tên sách</th>
                  <th>Đã bán</th>
                  <th>Tồn kho</th>
                </tr>
              </thead>
              <tbody>
                {topSachBanChay.map((book) => (
                  <tr key={book.MaSach}>
                    <td>
                      <strong>{book.TenSach}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{book.TacGia}</div>
                    </td>
                    <td><strong>{book.TongDaBan} cuốn</strong></td>
                    <td>{book.SoLuongTon}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card table-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-serif)' }}>
              Cảnh báo tồn kho thấp (&lt; 10)
            </h2>
            <Link to="/admin/books" className="btn btn-primary btn-xs">
              Quản lý kho
            </Link>
          </div>
          {sachSapHetHang.length === 0 ? (
            <p style={{ color: 'var(--success)', fontSize: 14 }}>Tất cả đầu sách đều đủ tồn kho.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Tên sách</th>
                  <th>Tồn kho</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {sachSapHetHang.map((book) => (
                  <tr key={book.MaSach}>
                    <td>
                      <strong>{book.TenSach}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{book.TenTheLoai}</div>
                    </td>
                    <td>
                      <span className="status-badge status-cancelled">Còn {book.SoLuongTon}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to="/admin/books" className="btn btn-outline btn-xs">
                        Cập nhật kho
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
