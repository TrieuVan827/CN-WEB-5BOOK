const FREE_SHIP_THRESHOLD = 300000;
const DEFAULT_SHIPPING_FEE = 30000;

/**
 * Tinh phi van chuyen theo nguong 300.000d (BR-05).
 */
const calculateShippingFee = (subtotal) => {
  if (!subtotal || subtotal <= 0) return 0;
  return subtotal >= FREE_SHIP_THRESHOLD ? 0 : DEFAULT_SHIPPING_FEE;
};

/**
 * Hoan lai SoLuongTon cho cac sach thuoc don hang trong Transaction (BR-12).
 */
const restoreOrderStock = async (conn, maDonHang) => {
  const [details] = await conn.query(
    `SELECT MaSach, SoLuong
     FROM ChiTietDonHang
     WHERE MaDonHang = ?`,
    [maDonHang]
  );

  for (const item of details) {
    await conn.query(
      `UPDATE Sach
       SET SoLuongTon = SoLuongTon + ?
       WHERE MaSach = ?`,
      [item.SoLuong, item.MaSach]
    );
  }
};

module.exports = {
  FREE_SHIP_THRESHOLD,
  DEFAULT_SHIPPING_FEE,
  calculateShippingFee,
  restoreOrderStock
};