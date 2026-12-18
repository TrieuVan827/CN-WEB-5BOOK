# Website Bán Sách Trực Tuyến 5BOOK

Dự án môn **Công nghệ Web** (Trường Đại học Thăng Long) xây dựng theo kiến trúc tách biệt **Frontend (ReactJS + Vite)** và **Backend (Node.js + Express + MySQL)**.

## 1. Cấu trúc thư mục
- `/database/5BOOK.sql`: Script khởi tạo 6 bảng MySQL (`NguoiDung`, `TheLoai`, `Sach`, `GioHang`, `DonHang`, `ChiTietDonHang`) với bảng mã `utf8mb4` và dữ liệu mẫu.
- `/backend`: RESTful API sử dụng `express`, `mysql2`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`.
- `/frontend`: Giao diện ReactJS sử dụng `vite`, `react-router-dom`, `axios` và CSS thuần.

## 2. Hướng dẫn chạy trên Localhost

### Bước 1: Khởi tạo CSDL MySQL
1. Mở MySQL Workbench, phpMyAdmin (XAMPP/Laragon) hoặc terminal MySQL và chạy tệp `database/5BOOK.sql` để tạo cơ sở dữ liệu `Web5BOOK` cùng toàn bộ bảng và dữ liệu mẫu.
2. *(Tùy chọn)* Nếu không dùng tài khoản `root`, tạo và cấp quyền cho user riêng:
   ```sql
   CREATE USER 'ten_user'@'localhost' IDENTIFIED BY 'mat_khau_manh';
   GRANT SELECT, INSERT, UPDATE, DELETE ON Web5BOOK.* TO 'ten_user'@'localhost';
   FLUSH PRIVILEGES;

### Bước 2: Khởi chạy Backend (Cổng 5000)
```bash
cd backend
npm install
npm start
```

### Bước 3: Khởi chạy Frontend (Cổng 3000)
```bash
cd frontend
npm install
npm run dev
```

Truy cập `http://localhost:3000` trên trình duyệt. Để tạo tài khoản Admin, đăng ký tài khoản mới trên web hoặc cập nhật cột `VaiTro = 'Admin'` trong bảng `NguoiDung`.

# CN-Web-5BOOK
