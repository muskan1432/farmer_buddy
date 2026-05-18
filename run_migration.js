const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

async function runMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'smart_agro_db',
    multipleStatements: true
  });

  try {
    const migrationPath = path.join(__dirname, '../database/migration.sql');
    let sql = fs.readFileSync(migrationPath, 'utf8');
    
    // Basic cleanup: remove comments and the USE statement
    sql = sql.replace(/--.*$/gm, '');
    sql = sql.replace(/USE\s+smart_agro_db;/gi, '');

    console.log('Running migration...');
    await connection.query(sql);
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

runMigration();
