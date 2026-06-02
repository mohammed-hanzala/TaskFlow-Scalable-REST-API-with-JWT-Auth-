const { Sequelize } = require('sequelize');
const path = require('path');
const logger = require('../utils/logger');

const dialect = process.env.DB_DIALECT || 'sqlite';

const sequelize = dialect === 'sqlite'
  ? new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, '../../database.sqlite'),
      logging: (msg) => logger.debug(msg),
    })
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: (msg) => logger.debug(msg),
        pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
      }
    );

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ PostgreSQL connected successfully');
    // Sync models — use { force: false } in production, { alter: true } in dev
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    logger.info('✅ Database synced');
  } catch (error) {
    logger.error('❌ Database connection failed:', error.message);
    throw error;
  }
};

module.exports = { sequelize, connectDB };
