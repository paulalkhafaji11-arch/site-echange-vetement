#!/usr/bin/env node

/**
 * MongoDB Connection Test Script
 * Usage: node scripts/test-db-connection.js
 * 
 * This script verifies MongoDB connection settings without starting the full server
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vetement-exchange';

console.log('\n📊 MongoDB Connection Diagnostic Tool\n');
console.log('═'.repeat(60));

// Check environment
console.log('\n1️⃣  Environment Check:');
console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
console.log(`   MONGODB_URI exists: ${process.env.MONGODB_URI ? '✅ Yes' : '❌ No (using fallback)'}`);
console.log(`   Connecting to: ${MONGODB_URI}`);

// Test connection
const testConnection = async () => {
  try {
    console.log('\n2️⃣  Attempting Connection...\n');
    
    const conn = await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ Connection successful!\n');
    
    console.log('3️⃣  Server Details:');
    console.log(`   Host: ${conn.connection.host}`);
    console.log(`   Port: ${conn.connection.port}`);
    console.log(`   Database: ${conn.connection.db.databaseName}`);
    
    console.log('\n4️⃣  Connection State:');
    console.log(`   Ready State: ${mongoose.connection.readyState} (1 = connected)`);
    console.log(`   Mongoose Version: ${mongoose.version}`);
    
    console.log('\n5️⃣  Available Collections:');
    const collections = await conn.connection.db.listCollections().toArray();
    if (collections.length === 0) {
      console.log('   (none - database is empty)');
    } else {
      collections.forEach(col => {
        console.log(`   • ${col.name}`);
      });
    }

    console.log('\n✅ All checks passed! Your MongoDB connection is working.\n');
    
    await mongoose.disconnect();
    console.log('✓ Connection closed');
    console.log('═'.repeat(60) + '\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Connection failed!\n');
    
    console.log('3️⃣  Error Details:');
    console.log(`   Error: ${error.message}`);
    console.log(`   Code: ${error.code}`);
    
    console.log('\n4️⃣  Troubleshooting:');
    
    const mongoUri = MONGODB_URI.toLowerCase();
    
    if (error.code === 'ECONNREFUSED' || error.message.includes('ECONNREFUSED')) {
      console.log('   ❌ MongoDB server is not running');
      console.log('');
      console.log('   Solutions:');
      console.log('   1. Start MongoDB:');
      console.log('      On Linux/Mac: mongod');
      console.log('      On Windows: net start MongoDB (or use MongoDB Compass)');
      console.log('      With Docker: docker run -d -p 27017:27017 mongo');
      console.log('');
      console.log('   2. Check if MongoDB is accessible:');
      console.log('      Command: mongosh "mongodb://localhost:27017"');
    } 
    else if (error.code === 'ENOTFOUND' || error.message.includes('ENOTFOUND')) {
      console.log('   ❌ Cannot reach MongoDB server');
      console.log('');
      console.log('   Solutions:');
      console.log('   1. Verify MongoDB URI: ' + MONGODB_URI);
      console.log('   2. Check hostname is resolvable');
      console.log('   3. For remote MongoDB, ensure network access');
      console.log('   4. Check .env file is loaded correctly');
    }
    else if (error.message.includes('authentication failed')) {
      console.log('   ❌ Authentication failed');
      console.log('');
      console.log('   Solutions:');
      console.log('   1. Check MongoDB credentials in .env');
      console.log('   2. Ensure user has access to database');
      console.log('   3. Verify correct password');
    }
    else if (error.message.includes('ETIMEDOUT')) {
      console.log('   ❌ Connection timeout');
      console.log('');
      console.log('   Solutions:');
      console.log('   1. Check network connectivity');
      console.log('   2. Verify firewall rules');
      console.log('   3. Check if MongoDB is overloaded');
      console.log('   4. Try increasing serverSelectionTimeoutMS');
    }
    
    console.log('\n5️⃣  Configuration:');
    console.log(`   MONGODB_URI: ${MONGODB_URI}`);
    console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
    console.log('');
    console.log('═'.repeat(60) + '\n');
    
    process.exit(1);
  }
};

// Run test
testConnection();
