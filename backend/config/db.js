const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/vetement-exchange';
    
    console.log(`   Connecting to: ${mongoUri}`);
    
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    // Log connection details
    const dbName = conn.connection.db.databaseName;
    const dbHost = conn.connection.host;
    const dbPort = conn.connection.port;

    console.log(`   ✓ Database: ${dbName}`);
    console.log(`   ✓ Host: ${dbHost}:${dbPort}`);
    console.log(`   ✓ Connection state: Connected`);

    // Initialize all indexes
    console.log(`   📍 Creating database indexes...`);
    await mongoose.connection.syncIndexes();
    console.log(`   ✓ All indexes created/verified`);

    // Setup mongoose event listeners
    mongoose.connection.on('connected', () => {
      if (process.env.NODE_ENV !== 'test') {
        console.log(`✓ MongoDB connection established`);
      }
    });

    mongoose.connection.on('disconnected', () => {
      console.warn(`⚠️  MongoDB connection lost`);
    });

    mongoose.connection.on('error', (err) => {
      console.error(`❌ MongoDB connection error: ${err.message}`);
    });

    return conn;
  } catch (error) {
    console.error(`\n❌ MongoDB Connection Failed:`);
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    // Provide helpful hints
    if (error.message.includes('ECONNREFUSED') || error.code === 'ECONNREFUSED') {
      console.error(`\n   💡 Tip: MongoDB server is not running`);
      console.error(`      Start MongoDB with: mongod`);
      console.error(`      Or on Windows: net start MongoDB`);
    } else if (error.message.includes('connect ENOTFOUND') || error.code === 'ENOTFOUND') {
      console.error(`\n   💡 Tip: Cannot resolve MongoDB hostname`);
      console.error(`      Check your MONGODB_URI in .env`);
      console.error(`      Current URI: ${process.env.MONGODB_URI || 'Using fallback'}`);
    } else if (error.message.includes('authentication failed') || error.code === 'EAUTH') {
      console.error(`\n   💡 Tip: Authentication failed`);
      console.error(`      Check your MONGODB_URI credentials`);
    } else if (error.message.includes('getaddrinfo ENOTFOUND') || error.code === 'ERR_SOCKET_BAD_PORT') {
      console.error(`\n   💡 Tip: Invalid connection string or port`);
      console.error(`      Make sure MongoDB is accessible on port 27017`);
    }
    console.error('');
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('   ✓ Database connection closed');
  } catch (error) {
    console.error(`   ❌ MongoDB Disconnect Error: ${error.message}`);
    throw error;
  }
};

module.exports = { connectDB, disconnectDB };
