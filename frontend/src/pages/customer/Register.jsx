import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    hoTen: '',
    email: '',
    soDienThoai: '',
    diaChi: '',
    matKhau: '',
    xacNhanMatKhau: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.matKhau.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (form.matKhau !== form.xacNhanMatKhau) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      await register({
        hoTen: form.hoTen,
        email: form.email,
        soDienThoai: form.soDienThoai,
        diaChi: form.diaChi,
        matKhau: form.matKhau
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card auth-card">
      <div className="auth-card-header">
        <Link to="/" className="brand-logo" style={{ justifyContent: 'center', marginBottom: 14 }}>
          <span className="brand-icon">5B</span>
          <div className="brand-text" style={{ textAlign: 'left' }}>
            <strong>5BOOK</strong>
            <span>Nhà Sách Trực Tuyến</span>
          </div>
        </Link>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)' }}>Đăng ký tài khoản</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
          Tạo tài khoản khách hàng mới tại nhà sách trực tuyến 5BOOK
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="hoTen">Họ và tên *</label>
          <input
            id="hoTen"
            name="hoTen"
            type="text"
            className="form-control"
            value={form.hoTen}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email *</label>
          <input
            id="email"
            name="email"
            type="email"
            className="form-control"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label htmlFor="soDienThoai">Số điện thoại</label>
            <input
              id="soDienThoai"
              name="soDienThoai"
              type="text"
              className="form-control"
              value={form.soDienThoai}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="diaChi">Địa chỉ mặc định</label>
            <input
              id="diaChi"
              name="diaChi"
              type="text"
              className="form-control"
              value={form.diaChi}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="matKhau">Mật khẩu * (tối thiểu 6 ký tự)</label>
          <input
            id="matKhau"
            name="matKhau"
            type="password"
            className="form-control"
            value={form.matKhau}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="xacNhanMatKhau">Xác nhận mật khẩu *</label>
          <input
            id="xacNhanMatKhau"
            name="xacNhanMatKhau"
            type="password"
            className="form-control"
            value={form.xacNhanMatKhau}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
      </form>

      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 14, display: 'grid', gap: 8 }}>
        <p>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Đăng nhập
          </Link>
        </p>
        <Link to="/" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          ← Quay về Trang chủ khám phá
        </Link>
      </div>
    </div>
  );
}
