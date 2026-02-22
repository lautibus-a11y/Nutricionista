import { query } from './src/lib/db.ts';

async function checkDatabase() {
    try {
        const res = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
        console.log('Tables found:', res.rows.map(r => r.table_name));
    } catch (err) {
        console.error('Database connection failed:', err);
    } finally {
        process.exit();
    }
}

checkDatabase();
