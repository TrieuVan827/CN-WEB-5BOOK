-- =============================================
-- CSDL Website Ban Sach Truc Tuyen 5BOOK (MySQL)
-- =============================================
CREATE DATABASE IF NOT EXISTS Web5BOOK
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE Web5BOOK;

-- 1. Bang NguoiDung
CREATE TABLE IF NOT EXISTS NguoiDung (
    MaNguoiDung INT AUTO_INCREMENT PRIMARY KEY,
    HoTen VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    MatKhau VARCHAR(255) NOT NULL,
    SoDienThoai VARCHAR(15) NULL,
    DiaChi VARCHAR(255) NULL,
    VaiTro VARCHAR(20) NOT NULL DEFAULT 'Customer' CHECK (VaiTro IN ('Customer', 'Admin')),
    TrangThai TINYINT(1) NOT NULL DEFAULT 1,
    NgayTao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bang TheLoai
CREATE TABLE IF NOT EXISTS TheLoai (
    MaTheLoai INT AUTO_INCREMENT PRIMARY KEY,
    TenTheLoai VARCHAR(100) NOT NULL UNIQUE,
    MoTa VARCHAR(255) NULL,
    TrangThai TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bang Sach
CREATE TABLE IF NOT EXISTS Sach (
    MaSach INT AUTO_INCREMENT PRIMARY KEY,
    MaTheLoai INT NOT NULL,
    TenSach VARCHAR(200) NOT NULL,
    TacGia VARCHAR(100) NOT NULL,
    NhaXuatBan VARCHAR(100) NULL,
    NamXuatBan INT NULL,
    GiaBan DECIMAL(12,0) NOT NULL CHECK (GiaBan > 0),
    SoLuongTon INT NOT NULL DEFAULT 0 CHECK (SoLuongTon >= 0),
    HinhAnh VARCHAR(500) NULL,
    MoTa LONGTEXT NULL,
    NoiDungDocThu LONGTEXT NULL,
    TrangThai TINYINT(1) NOT NULL DEFAULT 1,
    NgayTao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Sach_TheLoai FOREIGN KEY (MaTheLoai) REFERENCES TheLoai(MaTheLoai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bang GioHang
CREATE TABLE IF NOT EXISTS GioHang (
    MaGioHang INT AUTO_INCREMENT PRIMARY KEY,
    MaNguoiDung INT NOT NULL,
    MaSach INT NOT NULL,
    SoLuong INT NOT NULL CHECK (SoLuong > 0),
    NgayCapNhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT UQ_GioHang_User_Book UNIQUE (MaNguoiDung, MaSach),
    CONSTRAINT FK_GioHang_NguoiDung FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung),
    CONSTRAINT FK_GioHang_Sach FOREIGN KEY (MaSach) REFERENCES Sach(MaSach)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bang DonHang (Luu snapshot thong tin dat hang)
CREATE TABLE IF NOT EXISTS DonHang (
    MaDonHang INT AUTO_INCREMENT PRIMARY KEY,
    MaNguoiDung INT NOT NULL,
    NgayDat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    TongTienHang DECIMAL(12,0) NOT NULL,
    PhiVanChuyen DECIMAL(12,0) NOT NULL,
    TongThanhToan DECIMAL(12,0) NOT NULL,
    PhuongThucThanhToan VARCHAR(50) NOT NULL DEFAULT 'COD',
    TenNguoiNhan VARCHAR(100) NOT NULL,
    SDTNguoiNhan VARCHAR(15) NOT NULL,
    DiaChiGiaoHang VARCHAR(255) NOT NULL,
    TrangThai VARCHAR(30) NOT NULL DEFAULT 'Chờ xác nhận'
        CHECK (TrangThai IN ('Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy')),
    CONSTRAINT FK_DonHang_NguoiDung FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bang ChiTietDonHang (Luu DonGiaLucMua co dinh)
CREATE TABLE IF NOT EXISTS ChiTietDonHang (
    MaChiTiet INT AUTO_INCREMENT PRIMARY KEY,
    MaDonHang INT NOT NULL,
    MaSach INT NOT NULL,
    SoLuong INT NOT NULL CHECK (SoLuong > 0),
    DonGiaLucMua DECIMAL(12,0) NOT NULL,
    CONSTRAINT FK_ChiTietDonHang_DonHang FOREIGN KEY (MaDonHang) REFERENCES DonHang(MaDonHang),
    CONSTRAINT FK_ChiTietDonHang_Sach FOREIGN KEY (MaSach) REFERENCES Sach(MaSach)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Chỉ mục tối ưu hiệu năng truy vấn lọc & join
-- =============================================
CREATE INDEX IX_Sach_MaTheLoai_TrangThai ON Sach (MaTheLoai, TrangThai);
CREATE INDEX IX_DonHang_MaNguoiDung_TrangThai ON DonHang (MaNguoiDung, TrangThai, NgayDat DESC);
CREATE INDEX IX_ChiTietDonHang_MaDonHang ON ChiTietDonHang (MaDonHang);

-- =============================================
-- Du lieu mau co ban (TheLoai & Sach)
-- =============================================
INSERT IGNORE INTO TheLoai (MaTheLoai, TenTheLoai, MoTa) VALUES
(1, 'Công nghệ thông tin', 'Sách lập trình, kiến trúc phần mềm và khoa học máy tính'),
(2, 'Văn học', 'Tiểu thuyết, truyện ngắn trong nước và thế giới'),
(3, 'Kinh tế', 'Quản trị kinh doanh, tài chính và khởi nghiệp'),
(4, 'Kỹ năng sống', 'Phát triển bản thân và tư duy');

INSERT INTO Sach (MaTheLoai, TenSach, TacGia, NhaXuatBan, NamXuatBan, GiaBan, SoLuongTon, HinhAnh, MoTa, NoiDungDocThu)
VALUES
-- ==========================================
-- 1. CÔNG NGHỆ THÔNG TIN (MaTheLoai = 1) - 12 cuốn
-- ==========================================
(1, 'Clean Code - Mã Sạch Và Con Đường Trở Thành Lập Trình Viên Giỏi (Tái Bản 2023)', 'Robert C. Martin (dịch: Nguyễn Văn Trung)', 'Dân Trí', 2023, 270000, 35, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8936107813361.jpg', 'Cuốn sách kinh điển giúp lập trình viên viết mã nguồn dễ đọc, dễ bảo trì và chuẩn mực.', '<h3>Chương 1: Mã sạch</h3><p>Mã nguồn không chỉ dành cho máy tính thực thi mà còn là phương tiện giao tiếp giữa các lập trình viên với nhau...</p>'),
(1, 'Co-Intelligence - Trí Tuệ Đồng Hành - Kỷ Nguyên Sống Và Làm Việc Cùng AI', 'Ethan Mollick', 'Thế Giới', 2025, 124000, 40, 'https://cdn1.fahasa.com/media/catalog/product/t/r/tr_-tu_-_ng-h_nh---b_a-1.jpg', 'AI không còn là một công nghệ viễn tưởng – nó đã trở thành một phần của đời sống, công việc và cách chúng ta tư duy.', '<p>Thay vì xem AI đơn thuần là một công nghệ hỗ trợ, Mollick đặt ra một câu hỏi quan trọng: Điều gì sẽ xảy ra khi AI trở thành một thực thể mà chúng ta tương tác hàng ngày – như một đồng nghiệp, một người hướng dẫn, thậm chí là một người bạn?</p>'),
(1, 'Google AI Studio Toàn Tập - Bìa Cứng', 'Nguyễn Văn Lượng', 'Đồng Nai', 2026, 195000, 20, 'https://cdn1.fahasa.com/media/catalog/product/9/7/9786044267241.jpg', 'Google AI Studio Toàn Tập là cuốn sách dành cho những ai muốn hiểu và ứng dụng AI vào công việc theo cách bài bản hơn.', '<p>Công cụ AI có thể thay đổi theo thời gian, giao diện có thể được cập nhật và mô hình có thể ngày càng mạnh hơn, nhưng cách tư duy đúng khi sử dụng AI vẫn luôn quan trọng.</p>'),
(1, 'Kỹ Thuật AI - Xây Dựng Ứng Dụng Với Mô Hình Nền Tảng', 'Chip Huyen', 'Thế Giới', 2025, 361000, 25, 'https://cdn1.fahasa.com/media/catalog/product/z/7/z7331841143034_82f15b2774b7471db7b3f6bd9c75e521.jpg', 'Hướng dẫn toàn diện về kiến trúc LLM, RAG, tinh chỉnh mô hình và triển khai ứng dụng AI thực tế.', '<h3>Chương 1: Tổng quan mô hình nền tảng</h3><p>Sự chuyển dịch từ huấn luyện mô hình từ đầu sang khai thác các mô hình ngôn ngữ lớn đã thay đổi ngành phần mềm...</p>'),
(1, 'Giáo Trình Kỹ Thuật Lập Trình C Căn Bản & Nâng Cao', 'Phạm Văn Ất', 'Bách Khoa Hà Nội', 2023, 118000, 50, 'https://cdn1.fahasa.com/media/catalog/product/b/i/bia-ky-thuat-lap-trinh-c-14-03-fix-_1_-b1.jpg', 'Tài liệu học tập kinh điển về con trỏ, mảng, cấu trúc dữ liệu và quản lý bộ nhớ trong ngôn ngữ C.', '<h3>Chương 1: Các khái niệm cơ bản</h3><p>Ngôn ngữ lập trình C cung cấp khả năng truy xuất bộ nhớ ở mức thấp nhưng vẫn giữ được tính cấu trúc chặt chẽ...</p>'),
(1, 'MOS - Microsoft Powerpoint 2019/O365', 'IIG', 'Tổng Hợp Tp.Hcm', 2026, 78000, 45, 'https://cdn1.fahasa.com/media/catalog/product/9/7/9786326038415.jpg', 'Sách MOS PowerPoint 2019 là một tài liệu hướng dẫn toàn diện về cách sử dụng phần mềm Microsoft PowerPoint 2019.', '<p>Sách MOS PowerPoint 2019 là một tài liệu hữu ích, giúp người học có thể làm việc hiệu quả, chuyên nghiệp với Microsoft PowerPoint 2019 và có thể thi đạt chứng chỉ quốc tế MOS PowerPoint 2019.</p>'),
(1, 'Tái Cấu Trúc Số - Rewired - Bìa Cứng', 'Eric Lamarre, Kate Smaje, Rodney W. Zemmel', 'Công Thương', 2026, 295000, 18, 'https://cdn1.fahasa.com/media/catalog/product/u/n/untitled-1_4_135.jpg', 'Rewired là cuốn cẩm nang tham khảo về chuyển đổi số xuất sắc nhất tôi từng đọc, mang đến cái nhìn thực tiễn cùng lộ trình chi tiết để hiện thực hóa các mục tiêu chiến lược và đạt được kết quả đột phá.', '<p>Nhiều doanh nghiệp hiện nay đang rơi vào tình trạng "sa lầy" vào những dự án chuyển đổi số không mang lại thay đổi thực chất. Không có lối tắt nào cho việc này, nhưng chúng ta có một "kịch bản triển khai" bài bản.</p>'),
(1, 'AI For Life - Làm Chủ AI', 'Celia Quillian', 'Dân Trí', 2026, 115000, 30, 'https://cdn1.fahasa.com/media/catalog/product/l/a/lamchuai.jpg', 'Trong AI for Life, chuyên gia AI Celia Quillian – đồng thời là người sáng lập kênh TikTok và Instagram @SmartWorkAI – sẽ mang đến cho bạn hơn 100 ý tưởng và câu lệnh mẫu sẵn dùng, giúp ngay cả những người mới bắt đầu cũng có thể áp dụng AI để làm việc hiệu quả, tiết kiệm thời gian và tận hưởng cuộc sống.', '<p>Trước hết, bạn sẽ được giới thiệu một số kiến thức nền tảng về ưu điểm và hạn chế của AI, tổng quan về những công cụ miễn phí phổ biến cho người mới bắt đầu (bao gồm cả ChatGPT) và hướng dẫn cụ thể cách viết câu lệnh (prompt) sao cho AI có thể hỗ trợ bạn tốt nhất.</p>'),
(1, 'How Technology Works - DK Book', 'DK', 'DK', 2020, 650000, 22, 'https://salt.tikicdn.com/cache/750x750/ts/product/30/3f/19/29c431095ec2b22f01e208c1853e157b.png.webp', 'How Technology Works sẽ giải mã những cỗ máy vận hành thế giới hiện đại, từ những vật dụng đơn giản như khóa kéo và dụng cụ mở hộp cho đến những thiết bị mới nhất, tinh vi nhất của thời đại thông tin.', '<p>How Technology Works sẽ giải mã những cỗ máy vận hành thế giới hiện đại, từ những vật dụng đơn giản như khóa kéo và dụng cụ mở hộp cho đến những thiết bị mới nhất, tinh vi nhất của thời đại thông tin, bao gồm đồng hồ thông minh, trợ lý kỹ thuật số cá nhân và xe hơi không người lái.</p>'),
(1, 'AI 2041: Ten Visions For Our Future by Kai-Fu Lee', 'Kai-Fu Lee', 'Penguin Books', 2024, 380000, 28, 'https://salt.tikicdn.com/cache/750x750/ts/product/05/f5/7f/370264684e3a7bce6f540f641d79dbf1.png.webp', 'Trí tuệ nhân tạo sẽ thay đổi thế giới của chúng ta như thế nào trong vòng hai mươi năm tới?', '<p>Trí tuệ nhân tạo (AI) sẽ là bước phát triển mang tính quyết định của thế kỷ XXI. Trong vòng hai thập kỷ, nhiều khía cạnh trong cuộc sống thường nhật của con người sẽ trở nên không thể nhận ra. AI sẽ tạo ra sự giàu có chưa từng có, cách mạng hóa y học và giáo dục thông qua sự cộng sinh giữa con người và máy móc, và tạo ra những hình thức giao tiếp và giải trí hoàn toàn mới.</p>'),
(1, 'Phân Tích Dữ Liệu Tinh Gọn (Tái bản 2025)', 'Alistair Croll, Benjamin Yoskovitz', 'Công Thương', 2025, 217000, 35, 'https://cdn.hstatic.net/products/200001055148/phan-tich-du-lieu-tinh-gon-tb2025-893525142280-1_35353dffe069429cba4f235548fb13c1.png', '“Phân tích dữ liệu tinh gọn là mảnh ghép còn thiếu của Khởi nghiệp tinh gọn, với những nghiên cứu, lời khuyên, hướng dẫn chi tiết và thực tiễn có khả năng giúp bạn thành công nhanh hơn trong một công ty khởi nghiệp hoặc tổ chức lớn.”', '<p>Phần I tập trung vào các hiểu biết về Khởi nghiệp tinh gọn, phép phân tích cơ bản cũng như tư duy hướng tới thu nhận thông tin từ dữ liệu cần có để thành công. Chúng tôi điểm qua một số các khuôn khổ xây dựng công ty khởi nghiệp hiện tại và giới thiệu khuôn khổ riêng của mình có tập trung vào phân tích. Đây là bước hướng dẫn cơ bản để tiến vào thế giới Phân tích dữ liệu tinh gọn. Độc giả sẽ hiểu và nắm rõ được phép phân tích cơ bản khi đọc xong phần này.</p>'),
(1, 'Open Claw - Ứng Dụng AI Tự Động Hóa Trong Công Việc', 'Từ Nghiêu', 'Công Thương', 2026, 174000, 60, 'https://cdn1.fahasa.com/media/catalog/product/o/p/openclaw-bia-01.jpg', 'Sự phát triển vượt bậc của AI Agent đang mở ra một giai đoạn mới của chuyển đổi số. Trong bối cảnh đó, việc hiểu và ứng dụng OpenClaw không còn là câu chuyện dành riêng cho giới kỹ thuật mà đã trở thành nhu cầu thực tế của các doanh nghiệp, nhà quản lý và những người muốn nâng cao năng suất làm việc bằng AI.', '<p>“One-Person Company” - doanh nghiệp một người, là mô hình khởi nghiệp đang bùng nổ mạnh mẽ tại Trung Quốc. Với sự hỗ trợ của các nhân sự số hoạt động 24/7, một cá nhân hoặc doanh nghiệp nhỏ có thể thực hiện khối lượng công việc vốn trước đây cần đến cả một đội ngũ.</p>'),

-- ==========================================
-- 2. VĂN HỌC (MaTheLoai = 2) - 13 cuốn
-- ==========================================
(2, 'Tôi Ươm Ánh Mặt Trời', 'Lữ', 'Trẻ', 2023, 90000, 80, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8934974199182.jpg', 'Trong những tuyện ngắn hay tản văn, Lữ không thuyết giáo theo kiểu châm ngông sống, cũng không kể chuyện hạt giống tâm hồn. Lữ viết những câu chuyện nhỏ nhặt, những cảm xúc xảy ra trong đời sóng thực của một con người đứng giữa làn ranh văn hóa Đông- Tây.', '<p>Chân thành, nên sức quyến rũ của những câu chuyện thật đáng kể, như những câu Lữ viết như khi thương yêu, ta giúp người ta thương nở được một nụ cười. Lữ chiêm nghiệm giá trị của thời gian bởi điều kiện đầu tiên để cho ta tiếp xúc với hạnh phúc chính là thời gian. Có thời gian sự sống trở nên sâu sắc và ngọt ngào: Đừng bận rộn, hãy cho mình một ít thời gian để sống, để làm phép lạ...</p>'),
(2, 'Vụ Việc Dị Thường Về Bác Sĩ Jekyll Và Ông Hyde', 'Robert Louis Stevenson', 'NXB Kim Đồng', 2021, 48000, 75, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_232596.jpg', 'Vụ việc dị thường về bác sĩ Jekyll và ông Hyde là tác phẩm nổi tiếng của Robert Louis Stevenson, được sáng tác năm 1886, phân tích cái thiện, cái ác trong cùng một nhân cách và gợi ra những hiện tượng thầm kín của tiềm thức.', '<p>Cụm từ “Jekyll và Hyde” đi vào đời sống, trở thành phép diễn đạt cho sự đa nhân cách hoặc những hành động độc ác, biến chất của một người tưởng như rất đạo mạo, mẫu mực.</p>'),
(2, 'Ngày Trôi Về Phía Cũ - Ấn Bản Kỷ Niệm 12 Năm Phát Hành', 'Anh Khang', 'Thế Giới', 2024, 159000, 40, 'https://cdn1.fahasa.com/media/catalog/product/n/g/ngay_troi_ve_phia_cu-_2_.jpg', 'Ngày trôi về phía cũ... – tác phẩm đầu tay của tác giả Anh Khang – dễ làm người ta liên tưởng đến những điều đã qua với một chút hoặc rất nhiều tiếc nuối...', '<p>Chọn cách nhìn thẳng vào những nỗi đau, những ngày vất vả đi qua một cuộc tình cũ, Khang viết như một cách trải lòng và tìm sự thấu cảm từ những độc giả của mình.</p>'),
(2, 'Không Gia Đình', 'Hector Malot', 'Văn Học', 2026, 115000, 50, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8936230421877.jpg', 'Cuộc phiêu lưu đầy gian truân nhưng thấm đẫm tình người của cậu bé Rémi cùng gánh xiếc cụ Vitalis.', '<p>Tôi là một đứa trẻ bị bỏ rơi. Nhưng cho đến năm lên tám tuổi, tôi vẫn ngỡ mình cũng có một người mẹ như bao đứa trẻ khác...</p>'),
(2, 'Trường Ca Achilles', 'Madeline Miller', 'NXB Kim Đồng', 2020, 156000, 30, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_195509_1_41170.jpg', 'Tái hiện sử thi Iliad qua góc nhìn đầy cảm xúc về tình bạn và số phận của Patroclus và Achilles.', '<p>Cha tôi là một vị vua, và là con trai của một vị vua. Ông là một người đàn ông thấp bé, chắc nịch...</p>'),
(2, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ (Tái Bản 2023)', 'Nguyễn Nhật Ánh', 'Trẻ', 2023, 80000, 90, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8934974187639.jpg', 'Tấm vé đưa người đọc trở về những ngày tháng tuổi thơ hồn nhiên, tinh nghịch cùng nhóm bạn Mùi, Tủn, Hải cò.', '<p>Một hôm, tôi chợt nhận thấy cuộc sống thật là buồn chán và tẻ nhạt...</p>'),
(2, 'Mắt Biếc (Tái Bản 2022)', 'Nguyễn Nhật Ánh', 'Trẻ', 2022, 95000, 65, 'https://cdn1.fahasa.com/media/catalog/product/n/x/nxbtre_full_06402022_014041.jpg', 'Mối tình đơn phương trong trẻo nhưng day dứt của Ngạn dành cho cô bạn thuở nhỏ Hà Lan.', '<p>Tôi sinh ra và lớn lên ở làng Đo Đo. Nơi đó có những đồi sim tím ngắt mỗi độ hè về...</p>'),
(2, 'Số Đỏ', 'Vũ Trọng Phụng', 'NXB Văn Học', 2024, 87000, 55, 'https://cdn1.fahasa.com/media/catalog/product/9/7/9786043947540.jpg', 'Kiệt tác trào phúng của văn học Việt Nam xoay quanh cuộc đời kỳ lạ của Xuân Tóc Đỏ.', '<p>Những buổi trưa hè ở sân quần vợt, Xuân Tóc Đỏ vẫn lăng xăng nhặt bóng dưới cái nắng chói chang...</p>'),
(2, 'Hoàng Tử Bé', 'Antoine de Saint-Exupéry', 'Văn Học', 2025, 119000, 85, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8935280920781.jpg', 'Tác phẩm văn học kinh điển đầy chất thơ về tình bạn, tình yêu và ý nghĩa cuộc sống nhìn qua đôi mắt trẻ thơ.', '<p>Hồi lên sáu tuổi, có lần tôi thấy một bức tranh tuyệt đẹp trong cuốn sách viết về Rừng Hoang...</p>'),
(2, 'Rừng Na Uy (Tái Bản 2026)', 'Haruki Murakami', 'Hà Nội', 2026, 153000, 35, 'https://cdn1.fahasa.com/media/catalog/product/r/u/rung-nauy-_14x20.5cm_-01-_1_.jpg', 'Tiểu thuyết nổi tiếng của Haruki Murakami về tuổi trẻ, nỗi cô đơn và những mất mát trong tình yêu.', '<p>Tôi đã ba mươi bảy tuổi, ngồi trên chiếc Boeing 747 khổng lồ đang hạ cánh xuống sân bay Hamburg...</p>'),
(2, 'Tội Ác Và Hình Phạt (Tái Bản 2026)', 'Fyodor Dostoevsky', 'Văn Học', 2026, 370000, 20, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8935235230019_1.jpg', 'Kiệt tác tâm lý tội phạm kinh điển của văn học Nga phân tích sâu sắc giằng xé lương tâm con người.', '<p>Vào một buổi chiều vô cùng nóng nực đầu tháng Bảy, một chàng thanh niên bước ra khỏi căn buồng nhỏ...</p>'),
(2, 'Hai Số Phận - Kane và Abel (Tái Bản 2026)', 'Jeffrey Archer', 'Văn Học', 2026, 265000, 40, 'https://cdn1.fahasa.com/media/catalog/product/b/i/bia_1_-_hai_so_phan_bia_mem_-_tb_2026.jpg', 'Cuộc đối đầu kéo dài suốt sáu thập kỷ giữa hai người đàn ông sinh ra cùng ngày nhưng ở hai thế giới đối lập.', '<p>William Lowell Kane chào đời trong nhung lụa tại Boston, trong khi Abel Rosnovski sinh ra giữa rừng sâu Ba Lan...</p>'),
(2, 'Chí Phèo (2017)', 'Nam Cao', 'Văn Học', 2017, 48000, 70, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_193731.jpg', 'Tuyển tập truyện ngắn hiện thực xuất sắc nhất của nhà văn Nam Cao về bi kịch người nông dân trước năm 1945.', '<p>Hắn vừa đi vừa chửi. Bao giờ cũng thế, cứ rượu xong là hắn chửi. Bắt đầu hắn chửi trời...</p>'),

-- ==========================================
-- 3. KINH TẾ (MaTheLoai = 3) - 13 cuốn
-- ==========================================
(3, 'Tư Duy Nhanh Và Chậm (Thinking, Fast and Slow)', 'Daniel Kahneman', 'Thế Giới', 2025, 210000, 45, 'https://cdn1.fahasa.com/media/catalog/product/u/n/untitled-2_138.jpg', 'Khám phá hai hệ thống tư duy chi phối mọi quyết định kinh tế, đầu tư và cuộc sống của con người.', '<h3>Phần 1: Hai hệ thống</h3><p>Hệ thống 1 hoạt động tự động và nhanh chóng, hầu như không đòi hỏi nỗ lực...</p>'),
(3, 'Khởi Nghiệp Tinh Gọn (The Lean Startup)', 'Eric Ries', 'Random House USA Inc', 2017, 145000, 35, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_195509_1_3572.jpg', 'Phương pháp xây dựng sản phẩm khả dụng tối thiểu (MVP) và tối ưu hóa mô hình kinh doanh qua vòng lặp kiểm chứng.', '<h3>Chương 1: Khởi đầu</h3><p>Khởi nghiệp là một tổ chức được thiết kế để tạo ra sản phẩm mới trong điều kiện cực kỳ bất định...</p>'),
(3, 'Từ Tốt Đến Vĩ Đại (Good to Great)', 'Jim Collins', 'Trẻ', 2022, 168000, 30, 'https://cdn1.fahasa.com/media/catalog/product/n/x/nxbtre_full_09462021_024609.jpg', 'Nghiên cứu công phu về những yếu tố giúp các doanh nghiệp bình thường bứt phá trở thành tập đoàn vĩ đại.', '<h3>Chương 1: Tốt là kẻ thù của vĩ đại</h3><p>Phần lớn các công ty không bao giờ trở nên vĩ đại chính vì họ đã cảm thấy hài lòng với mức độ tốt...</p>'),
(3, 'Không Đến Một (Zero to One)', 'Peter Thiel, Blake Masters', 'Trẻ', 2020, 110000, 40, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_217498.jpg', 'Bí quyết xây dựng các công ty khởi nghiệp công nghệ đột phá tạo ra thị trường độc quyền mới thay vì cạnh tranh.', '<h3>Chương 1: Thách thức của tương lai</h3><p>Mỗi khi bạn tạo ra một thứ hoàn toàn mới, bạn đang đi từ số 0 đến số 1...</p>'),
(3, 'Lãnh Đạo Luôn Ăn Sau Cùng (Leaders Eat Last)', 'Simon Sinek', 'Thế Giới', 2023, 152000, 32, 'https://product.hstatic.net/200000900535/product/bia-lanh-dao-luon-an-sau-cung-2_5c076943e5af43ebb960ae50e8224f98_grande.jpg', 'Cách xây dựng văn hóa doanh nghiệp gắn kết và vòng tròn an toàn giúp nhân sự cống hiến hết mình.', '<h3>Chương 1: Sự bảo vệ từ bên trên</h3><p>Những nhà lãnh đạo thực thụ sẵn sàng hy sinh lợi ích cá nhân để bảo vệ đội ngũ của mình...</p>'),
(3, 'Chiến Lược Tốt Và Chiến Lược Tồi', 'Richard P. Rumelt', 'Thế Giới', 2024, 175000, 25, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8935251421491.jpg', 'Phân biệt giữa một chiến lược kinh doanh sắc bén với những bản khẩu hiệu sáo rỗng thiếu hành động thực tế.', '<h3>Chương 1: Chiến lược tốt đến từ đâu?</h3><p>Một chiến lược tốt không phải là danh sách các mục tiêu mong muốn, mà là cách giải quyết nút thắt cốt lõi...</p>'),
(3, 'Giải Mã Tâm Lý Hành Vi Về Tiền (The Art of Spending Money)', 'Morgan Housel', 'Dân Trí', 2025, 139000, 70, 'https://cdn1.fahasa.com/media/catalog/product/g/i/giai-ma-tam-ly-hanh-vi-ve-tien-01.jpg', '19 câu chuyện ngắn gọn chỉ ra rằng thành công tài chính phụ thuộc vào hành vi hơn là trí thông minh.', '<h3>Chương 1: Không ai điên cả</h3><p>Trải nghiệm cá nhân của mỗi người với tiền bạc chỉ chiếm một phần nhỏ trong lịch sử thế giới...</p>'),
(3, '48 Nguyên Tắc Chủ Chốt Của Quyền Lực (Tái Bản)', 'Robert Greene', 'Trẻ', 2020, 144000, 85, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_195509_1_32101.jpg', 'Phân tích 48 quy luật tâm lý, chiến lược và ứng xử xã hội đúc kết từ lịch sử nhân loại giúp người đọc nhận diện và làm chủ quyền lực.', '<h3>Nguyên tắc 1: Đừng bao giờ tỏa sáng hơn cấp trên</h3><p>Luôn khiến người ở vị thế cao hơn cảm thấy thoải mái về sự vượt trội của họ; muốn chinh phục quyền lực, hãy biết cách tôn vinh đúng lúc...</p>'),
(3, 'Kinh Tế Dưới Góc Nhìn Quản Trị', 'Peter F. Drucker', 'Trẻ', 2023, 148000, 28, 'https://cdn1.fahasa.com/media/catalog/product/k/i/kinh-te-duoi-goc-nhin-quan-tri-01.jpg', 'Tuyển tập các tiểu luận kinh điển về tư duy quản trị hiện đại và đổi mới sáng tạo trong doanh nghiệp.', '<h3>Chương 1: Bản chất của quản trị</h3><p>Mục tiêu duy nhất của một doanh nghiệp là tạo ra và giữ chân khách hàng...</p>'),
(3, 'Nhà Đầu Tư Thông Minh (The Intelligent Investor)', 'Benjamin Graham', 'Thế Giới', 2022, 235000, 22, 'https://cdn1.fahasa.com/media/catalog/product/n/h/nha-dau-thu-thong-minh-tb.jpg', 'Kinh thánh của trường phái đầu tư giá trị và nguyên tắc biên an toàn trên thị trường chứng khoán.', '<h3>Chương 1: Đầu tư và đầu cơ</h3><p>Một hoạt động đầu tư là hoạt động dựa trên sự phân tích kỹ lưỡng, hứa hẹn an toàn vốn và lợi nhuận thỏa đáng...</p>'),
(3, 'Dịch Vụ Vượt Mong Đợi - Unreasonable Hospitality', 'Will Guidara', 'Công Thương', 2025, 179000, 20, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8935325028731.jpg', 'Cuốn sách dành cho tất cả những người đang làm trong ngành dịch vụ, nhà hàng. Thông qua hành trình vươn lên trở thành nhà hàng số 1 thế giới của Eleven Madison Park, tác giả giới thiệu và phân tích khái niệm “lòng hiếu khách vượt mong đợi”', '<p>Tác giả chỉ ra một trong những bài học quan trọng nhất trong việc cải thiện dịch vụ và trải nghiệm khách hàng: trải nghiệm khách hàng tuyệt vời phải đến từ trải nghiệm nhân viên tuyệt vời, chỉ có những nhân viên yêu công việc họ làm, yêu công ty họ gắn bó mới có thể đưa ra những trải nghiệm tốt nhất cho khách hàng....</p>'),
(3, 'Phân Tích Kỹ Thuật Trong Thị Trường Tài Chính', 'John J Murphy', 'Tài Chính', 2021, 138000, 45, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_225971.jpg', 'Phân tích thị trường tài chính.', '<p>Mối liên hệ giữa thị trường chứng khoán và thị trường hợp đồng tương lai: Phân tích liên thị trường...</p>'),
(3, 'Tóm Lược Chuyển Đổi Số - Chiến Lược Và Lộ Trình', 'David L. Rogers', 'Thông Tin Và Truyền Thông', 2024, 155000, 26, 'https://cdn1.fahasa.com/media/catalog/product/t/o/tomluoccdschienluocvalotrinh_bia1.jpg', 'Cẩm nang thực tiễn giúp doanh nghiệp tái cấu trúc mô hình kinh doanh trong kỷ nguyên công nghệ số.', '<h3>Chương 1: Chuyển đổi số không chỉ là công nghệ</h3><p>Chuyển đổi số đòi hỏi sự thay đổi tư duy từ khách hàng, cạnh tranh, dữ liệu cho đến đổi mới...</p>'),

-- ==========================================
-- 4. KỸ NĂNG SỐNG (MaTheLoai = 4) - 12 cuốn
-- ==========================================
(4, 'Đắc Nhân Tâm', 'Dale Carnegie', 'Văn Học', 2023, 86000, 100, 'https://cdn1.fahasa.com/media/catalog/product/9/7/9786043949247.jpg', 'Nghệ thuật thu phục lòng người, giao tiếp khéo léo và tạo dựng mối quan hệ bền vững trong cuộc sống.', '<h3>Phần 1: Nghệ thuật ứng xử cơ bản</h3><p>Muốn lấy mật thì đừng phá tổ ong. Đừng bao giờ chỉ trích, oán trách hay than phiền...</p>'),
(4, '7 Thói Quen Hiệu Quả (The 7 Habits of Highly Effective People)', 'Stephen R. Covey', 'Tổng Hợp TP.HCM', 2023, 155000, 50, 'https://cdn1.fahasa.com/media/catalog/product/7/h/7h_700x650_bia1.jpg', '7 nguyên tắc nền tảng giúp phát triển bản thân từ bên trong và nâng cao hiệu suất làm việc.', '<h3>Thói quen 1: Sống chủ động</h3><p>Giữa tác nhân kích thích và phản ứng của con người luôn tồn tại một khoảng trống tự do lựa chọn...</p>'),
(4, 'Thay Đổi Tí Hon Hiệu Quả Bất Ngờ (Atomic Habits)', 'James Clear', 'Thế Giới', 2024, 149000, 80, 'https://cdn1.fahasa.com/media/catalog/product/u/n/untitled-1_4_160.jpg', 'Phương pháp xây dựng thói quen tốt và loại bỏ thói quen xấu thông qua những cải thiện 1% mỗi ngày.', '<h3>Chương 1: Sức mạnh đáng kinh ngạc của thói quen nguyên tử</h3><p>Nếu mỗi ngày bạn tốt hơn 1%, sau một năm bạn sẽ tiến bộ gấp 37 lần...</p>'),
(4, 'Tuổi Trẻ Đáng Giá Bao Nhiêu (Tái Bản 2026)', 'Rosie Nguyễn', 'Hội Nhà Văn', 2026, 133000, 75, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_239651_1_1.jpg', 'Cuốn sách truyền cảm hứng học tập, trải nghiệm và khám phá bản thân dành cho người trẻ Việt Nam.', '<h3>Phần 1: Tôi đã học như thế nào</h3><p>Sự học không dừng lại khi bạn rời khỏi ghế giảng đường đại học...</p>'),
(4, 'Cà Phê Cùng Tony (Tái Bản 2022)', 'Tony Buổi Sáng', 'Trẻ', 2022, 76000, 65, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8934974180548.jpg', 'Những mẩu chuyện hóm hỉnh, thực tế về thái độ sống, tác phong làm việc chuyên nghiệp và hội nhập.', '<p>Chuyện kể rằng ở một vùng quê nọ, có cậu thanh niên luôn than thở rằng đời bất công...</p>'),
(4, 'Quẳng Gánh Lo Đi Và Vui Sống', 'Dale Carnegie', 'Dân Trí', 2025, 112000, 70, 'https://cdn1.fahasa.com/media/catalog/product/b/_/b_a-1---qu_ng-g_nh-lo-_i-v_-vui-s_ng.jpg', 'Những phương pháp thực tế giúp giải tỏa căng thẳng, vượt qua lo âu và tận hưởng cuộc sống hiện tại.', '<h3>Phần 1: Những điều cơ bản cần biết về lo âu</h3><p>Hãy sống trong những ngăn kín của ngày hôm nay, đừng gánh thêm nỗi lo của ngày mai...</p>'),
(4, 'Hiểu Về Trái Tim (Tái bản 2023)', 'Minh Niệm', 'Tổng Hợp TP.HCM', 2023, 138000, 60, 'https://cdn1.fahasa.com/media/catalog/product/z/4/z4118763446785_cf4bc22d353b065bbb37e686de1f9207.jpg', 'Lắng nghe và thấu hiểu các cung bậc cảm xúc của tâm hồn để tìm thấy sự bình an nội tại.', '<h3>Chương 1: Khổ đau</h3><p>Không có khổ đau thì làm sao ta biết thế nào là hạnh phúc chân thật...</p>'),
(4, 'Đời Ngắn Đừng Ngủ Dài (Tái Bản 2023)', 'Robin Sharma', 'NXB Trẻ', 2023, 75000, 65, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8934974190608.jpg', 'Những bài học súc tích truyền động lực sống hết mình, dám ước mơ và hành động ngay hôm nay.', '<p>Mỗi buổi sáng thức dậy là một cơ hội mới để bạn viết tiếp câu chuyện cuộc đời mình...</p>'),
(4, 'Khéo Ăn Nói Sẽ Có Được Thiên Hạ (Tái Bản 2026)', 'Trác Nhã', 'Văn Học', 2026, 105000, 55, 'https://cdn1.fahasa.com/media/catalog/product/8/9/8936067605693_2.jpg', 'Kỹ năng giao tiếp ứng xử tinh tế trong công việc, đàm phán và các mối quan hệ xã hội.', '<h3>Chương 1: Dám mở lời là thành công một nửa</h3><p>Lời nói không mất tiền mua, nhưng biết cách nói đúng lúc đúng chỗ sẽ mở ra nhiều cánh cửa...</p>'),
(4, 'Làm Ra Làm, Chơi Ra Chơi (Deep Work)', 'Cal Newport', 'Công Thương', 2023, 132000, 40, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_234642.jpg', 'Bí quyết rèn luyện sự tập trung sâu độ cao để làm chủ những kỹ năng phức tạp trong thế giới đầy xao nhãng.', '<h3>Chương 1: Làm việc sâu là kỹ năng giá trị</h3><p>Khả năng tập trung không xao nhãng vào một nhiệm vụ nhận thức khó khăn đang ngày càng trở nên hiếm hoi...</p>'),
(4, 'Nghệ Thuật Tư Duy Phản Biện', 'Albert Rutherford', 'NXB Lao Động', 2021, 83000, 48, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_220921.jpg', 'Cách đặt câu hỏi đúng, phân tích lập luận logic và tránh rơi vào các bẫy ngụy biện thông tin.', '<h3>Chương 1: Tư duy phản biện là gì?</h3><p>Tư duy phản biện không phải là chỉ trích người khác, mà là khả năng đánh giá thông tin một cách khách quan...</p>'),
(4, 'Đi Tìm Lẽ Sống (Man''s Search for Meaning)', 'Viktor E. Frankl', 'Tổng Hợp TP.HCM', 2008, 322000, 52, 'https://cdn1.fahasa.com/media/catalog/product/i/m/image_195509_1_33154.jpg', 'Hồi ký tâm lý học sâu sắc về nghị lực sống phi thường và cách con người tìm thấy ý nghĩa ngay trong nghịch cảnh.', '<p>Người ta có thể tước đoạt mọi thứ của một con người, ngoại trừ sự tự do cuối cùng: lựa chọn thái độ sống...</p>');

-- Hướng dẫn tạo tài khoản Admin an toàn (không lưu mật khẩu thuần trong script SQL):
-- 1. Đăng ký tài khoản bình thường qua trang /register (mật khẩu sẽ được băm bằng bcrypt).
-- 2. Chạy câu lệnh bên dưới để nâng quyền:
UPDATE NguoiDung SET VaiTro = 'Admin' WHERE Email = 'trieuvan@gmail.com';