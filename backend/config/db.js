const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || process.env.DB_SERVER || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'Web5BOOK',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
};

let pool = null;

/**
 * Tra ve ConnectionPool dung chung cho toan bo ung dung.
 */
const getPool = async () => {
  if (!pool) {
    try {
      pool = mysql.createPool(dbConfig);
      // Kiem tra ket noi ngay khi khoi tao
      const conn = await pool.getConnection();
      conn.release();
      console.log('Da ket noi MySQL thanh cong.');
    } catch (err) {
      pool = null;
      throw err;
    }
  }
  return pool;
};

module.exports = { getPool };