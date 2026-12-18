import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from
    ? `${location.state.from.pathname || '/'}${location.state.from.search || ''}`
    : '/';

  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, matKhau);
      if (user.vaiTro === 'Admin' && from === '/') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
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
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)' }}>Đăng nhập hệ thống</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
          Đăng nhập để mua sách, quản lý giỏ hàng và theo dõi đơn hàng
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            className="form-control"
            placeholder="example@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="matKhau">Mật khẩu</label>
          <input
            id="matKhau"
            type="password"
            className="form-control"
            placeholder="Nhập mật khẩu"
            value={matKhau}
            onChange={(e) => setMatKhau(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Đang xử lý...' : 'Đăng nhập'}
        </button>
      </form>

      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 14, display: 'grid', gap: 8 }}>
        <p>
          Chưa có tài khoản?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Đăng ký ngay
          </Link>
        </p>
        <Link to="/" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          ← Quay về Trang chủ khám phá
        </Link>
      </div>
    </div>
  );
}
