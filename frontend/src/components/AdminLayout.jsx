import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      {/* Sidebar trái cố định 240px nền Slate đậm #0F172A */}
      <aside className="admin-sidebar-dark">
        <div className="admin-brand">
          <span className="brand-icon admin-brand-icon">5B</span>
          <div>
            <strong>ADMIN 5BOOK</strong>
            <span>Hệ thống quản trị</span>
          </div>
        </div>

        <div className="admin-nav-label">QUẢN LÝ HỆ THỐNG</div>
        <nav className="admin-nav-list">
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) =>
              `admin-nav-item ${isActive || location.pathname === '/admin' ? 'active' : ''}`
            }
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Dashboard tổng quan</span>
          </NavLink>

          <NavLink
            to="/admin/books"
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span>QL Danh mục &amp; Sách</span>
          </NavLink>

          <NavLink
            to="/admin/orders"
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>Quản lý đơn hàng</span>
          </NavLink>
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-switch-btn">
            ← Xem Storefront
          </Link>
          <button type="button" onClick={handleLogout} className="admin-logout-btn">
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Khung bên phải: Top Header + Vùng nội dung chính */}
      <div className="admin-main-area">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">5BOOK Admin Portal</span>
            <h1 className="admin-page-title">{title}</h1>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-greeting">
              Xin chào, <strong>{user?.hoTen || 'Quản trị viên'}</strong>
            </span>
            <Link to="/" className="btn btn-outline btn-sm">
              Cửa hàng
            </Link>
          </div>
        </header>

        <main className="admin-workspace">{children}</main>
      </div>
    </div>
  );
}
