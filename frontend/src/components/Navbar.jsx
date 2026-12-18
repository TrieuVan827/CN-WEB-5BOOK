import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ children }) {
  const { user, isAuthenticated, isAdmin, cartCount, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const [profileForm, setProfileForm] = useState({
    hoTen: '',
    soDienThoai: '',
    diaChi: ''
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setKeyword(searchParams.get('keyword') || '');
  }, [searchParams]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/?keyword=${encodeURIComponent(q)}` : '/');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openProfileModal = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setProfileMsg('');
    setProfileErr('');
    setShowProfileModal(true);
    try {
      const res = await axiosClient.get('/auth/me');
      if (res.user) {
        setProfileForm({
          hoTen: res.user.HoTen || '',
          soDienThoai: res.user.SoDienThoai || '',
          diaChi: res.user.DiaChi || ''
        });
      }
    } catch {
      setProfileForm({
        hoTen: user?.hoTen || '',
        soDienThoai: user?.soDienThoai || '',
        diaChi: user?.diaChi || ''
      });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await axiosClient.put('/auth/me', profileForm);
      if (res.user) {
        updateUser({
          hoTen: res.user.HoTen,
          soDienThoai: res.user.SoDienThoai,
          diaChi: res.user.DiaChi
        });
      }
      setProfileMsg(res.message || 'Cập nhật hồ sơ & địa chỉ mặc định thành công.');
    } catch (err) {
      setProfileErr(err.response?.data?.message || 'Không thể cập nhật thông tin cá nhân.');
    } finally {
      setSavingProfile(false);
    }
  };

  const scrollToCategories = () => {
    setMobileMenuOpen(false);
    setTimeout(() => {
      document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const userInitial = user?.hoTen ? user.hoTen.trim().charAt(0).toUpperCase() : 'K';

  return (
    <div className="storefront-shell-top">
      {/* Thanh thông báo trên cùng nhỏ gọn */}
      <div className="editorial-announcement">
        Miễn phí vận chuyển cho đơn hàng từ <strong>300.000đ</strong> · Đọc thử trích đoạn trước khi mua
      </div>

      {/* Top Navigation Bar nền trắng phong cách Editorial */}
      <header className="editorial-navbar">
        <div className="editorial-navbar-inner">
          <div className="editorial-nav-left">
            <button
              type="button"
              className="mobile-menu-trigger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu điều hướng"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <Link to="/" className="brand-logo">
              <span className="brand-icon">5B</span>
              <div className="brand-text">
                <strong>5BOOK</strong>
                <span>Tiệm sách chọn lọc</span>
              </div>
            </Link>

            <nav className="editorial-nav-links" aria-label="Điều hướng chính">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `editorial-nav-link ${isActive && !location.hash ? 'active' : ''}`
                }
              >
                Khám phá
              </NavLink>
              <Link
                to="/#categories-section"
                className={`editorial-nav-link ${location.hash === '#categories-section' ? 'active' : ''}`}
                onClick={scrollToCategories}
              >
                Danh mục
              </Link>
              <NavLink
                to="/orders"
                className={({ isActive }) => `editorial-nav-link ${isActive ? 'active' : ''}`}
              >
                Đơn hàng
              </NavLink>
              <button
                type="button"
                className="editorial-nav-link editorial-nav-btn"
                onClick={() => setShowSupportModal(true)}
              >
                Hỗ trợ
              </button>
              {isAdmin && (
                <Link to="/admin/dashboard" className="editorial-nav-link editorial-nav-admin">
                  Quản trị
                </Link>
              )}
            </nav>
          </div>

          <form className="top-search-pill" onSubmit={handleSearch}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Tìm tên sách, tác giả..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            {keyword && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setKeyword('');
                  navigate('/');
                }}
                aria-label="Xóa từ khóa"
              >
                ✕
              </button>
            )}
            <button type="submit" className="search-submit-pill">
              Tìm
            </button>
          </form>

          <div className="editorial-nav-right">
            <Link to="/cart" className="header-cart-btn" aria-label="Giỏ hàng">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="cart-label-text">Giỏ hàng</span>
              <span className="header-cart-count">{isAuthenticated ? cartCount : 0}</span>
            </Link>

            {isAuthenticated ? (
              <div className="header-user-actions">
                <button type="button" className="header-user-chip" onClick={openProfileModal}>
                  <span className="user-avatar-circle">{userInitial}</span>
                  <span className="user-chip-name">{user.hoTen}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-icon-logout"
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="header-auth-btns">
                <Link to="/login" className="btn btn-outline btn-sm">
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`mobile-nav-drawer ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="mobile-drawer-header">
          <Link to="/" className="brand-logo" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-icon">5B</span>
            <div className="brand-text">
              <strong>5BOOK</strong>
              <span>Tiệm sách chọn lọc</span>
            </div>
          </Link>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu"
          >
            ✕
          </button>
        </div>

        <form className="top-search-pill mobile-search-form" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Tìm tên sách, tác giả..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="submit" className="search-submit-pill">
            Tìm
          </button>
        </form>

        <nav className="mobile-drawer-links">
          <NavLink to="/" end className="mobile-drawer-link">
            Khám phá trang chủ
          </NavLink>
          <Link to="/#categories-section" className="mobile-drawer-link" onClick={scrollToCategories}>
            Danh mục sách
          </Link>
          <NavLink to="/cart" className="mobile-drawer-link">
            Giỏ hàng {isAuthenticated && cartCount > 0 ? `(${cartCount})` : ''}
          </NavLink>
          <NavLink to="/orders" className="mobile-drawer-link">
            Đơn hàng của tôi
          </NavLink>
          <button type="button" className="mobile-drawer-link" onClick={openProfileModal}>
            Tài khoản &amp; Địa chỉ
          </button>
          <button
            type="button"
            className="mobile-drawer-link"
            onClick={() => {
              setMobileMenuOpen(false);
              setShowSupportModal(true);
            }}
          >
            Hỗ trợ khách hàng
          </button>
          {isAdmin && (
            <Link to="/admin/dashboard" className="mobile-drawer-link admin-link">
              Trang Quản trị Admin
            </Link>
          )}
        </nav>

        <div className="mobile-drawer-footer">
          {isAuthenticated ? (
            <button type="button" onClick={handleLogout} className="btn btn-outline" style={{ width: '100%' }}>
              Đăng xuất
            </button>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
                Đăng nhập
              </Link>
              <Link to="/register" className="btn btn-outline" style={{ width: '100%' }}>
                Đăng ký tài khoản
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Nội dung các trang Storefront */}
      <main className="storefront-body">{children}</main>

      {/* Modal Tài khoản & Sổ địa chỉ (UC07) */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong className="modal-title-serif">Tài khoản &amp; Địa chỉ mặc định</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowProfileModal(false)}>
                Đóng
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="modal-body">
              {profileMsg && <div className="alert alert-success">{profileMsg}</div>}
              {profileErr && <div className="alert alert-error">{profileErr}</div>}

              <div className="form-group">
                <label>Email đăng nhập</label>
                <input type="text" className="form-control" value={user?.email || ''} disabled />
              </div>

              <div className="form-group">
                <label>Họ và tên *</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.hoTen}
                  onChange={(e) => setProfileForm((p) => ({ ...p, hoTen: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Số điện thoại nhận hàng</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.soDienThoai}
                  onChange={(e) => setProfileForm((p) => ({ ...p, soDienThoai: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Địa chỉ nhận hàng mặc định</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={profileForm.diaChi}
                  onChange={(e) => setProfileForm((p) => ({ ...p, diaChi: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowProfileModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hỗ trợ khách hàng */}
      {showSupportModal && (
        <div className="modal-overlay" onClick={() => setShowSupportModal(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong className="modal-title-serif">Trung tâm hỗ trợ 5BOOK</strong>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowSupportModal(false)}>
                Đóng
              </button>
            </div>
            <div className="modal-body" style={{ display: 'grid', gap: 12, fontSize: 14 }}>
              <div className="alert" style={{ backgroundColor: '#FDF2F5', color: '#881337', border: '1px solid #FBCFE8', marginBottom: 0 }}>
                <strong>Chính sách giao hàng:</strong> Miễn phí vận chuyển cho đơn từ <strong>300.000đ</strong> trở lên (30.000đ cho đơn dưới 300.000đ).
              </div>
              <p><strong>Hotline CSKH:</strong> 1900 5555 (08:00 – 21:00 hàng ngày)</p>
              <p><strong>Email hỗ trợ:</strong> support@5book.vn</p>
              <p><strong>Quy tắc hủy đơn:</strong> Khách hàng có thể hủy đơn trực tuyến khi đơn đang ở trạng thái <em>Chờ xác nhận</em>; hệ thống tự động hoàn trả tồn kho ngay lập tức.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
