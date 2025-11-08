const pg = require('pg');
require('dotenv').config();

const client = new pg.Client({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function setupDatabase() {
  try {
    await client.connect();
    console.log('Checking database...');
    
    await client.query(`CREATE DATABASE ${process.env.DB_NAME}`);
    console.log(`✓ Database '${process.env.DB_NAME}' created successfully`);
  } catch (err) {
    if (err.code === '42P04') {
      console.log(`✓ Database '${process.env.DB_NAME}' already exists`);
    } else {
      console.error('Error:', err.message);
      process.exit(1);
    }
  } finally {
    await client.end();
  }
}

setupDatabase();
