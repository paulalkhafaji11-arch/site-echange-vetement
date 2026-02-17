#!/usr/bin/env node

/**
 * Backend Startup Verification Script
 * Checks all prerequisites before starting the server
 */

const fs = require('fs');
const path = require('path');

console.log('\n🔍 Backend Startup Verification\n');
console.log('═'.repeat(60));

const checks = {
  success: 0,
  failed: 0,
  warnings: 0,
};

function check(name, condition, details = '') {
  if (condition) {
    console.log(`✅ ${name}`);
    if (details) console.log(`   ${details}`);
    checks.success++;
  } else {
    console.log(`❌ ${name}`);
    if (details) console.log(`   ${details}`);
    checks.failed++;
  }
}

function warning(name, details = '') {
  console.log(`⚠️  ${name}`);
  if (details) console.log(`   ${details}`);
  checks.warnings++;
}

// Check 1: Node.js
const nodeVersion = process.version;
check('Node.js installed', true, `Version: ${nodeVersion}`);

// Check 2: .env file
const envPath = path.join(__dirname, '.env');
const envExists = fs.existsSync(envPath);
check('.env file exists', envExists, envExists ? '✓ Found' : '✗ Create from .env.example');

// Check 3: .env.example file
const envExamplePath = path.join(__dirname, '.env.example');
const envExampleExists = fs.existsSync(envExamplePath);
check('.env.example exists', envExampleExists);

// Check 4: node_modules
const nodeModulesPath = path.join(__dirname, 'node_modules');
const nodeModulesExists = fs.existsSync(nodeModulesPath);
check('Dependencies installed', nodeModulesExists, nodeModulesExists ? 'npm install not needed' : 'Run: npm install');

// Check 5: package.json
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJsonExists = fs.existsSync(packageJsonPath);
check('package.json exists', packageJsonExists);

// Check 6: Core files
const requiredFiles = [
  'server.js',
  'app.js',
  'config/db.js',
  'config/constants.js',
  'middlewares/auth.js',
  'middlewares/errorHandler.js',
];

console.log('\n3️⃣  Required application files:');
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  const exists = fs.existsSync(filePath);
  check(`  ${file}`, exists);
});

// Check 7: Models
const modelsDir = path.join(__dirname, 'models');
const models = ['User.js', 'Item.js', 'Exchange.js', 'Message.js', 'Review.js', 'Transaction.js'];

console.log('\n4️⃣  Database models:');
models.forEach(model => {
  const filePath = path.join(modelsDir, model);
  const exists = fs.existsSync(filePath);
  check(`  ${model}`, exists);
});

// Check 8: Routes
const routesDir = path.join(__dirname, 'routes');
const routes = ['auth.js', 'users.js', 'items.js', 'exchanges.js', 'messages.js', 'reviews.js', 'transactions.js'];

console.log('\n5️⃣  API routes:');
routes.forEach(route => {
  const filePath = path.join(routesDir, route);
  const exists = fs.existsSync(filePath);
  check(`  ${route}`, exists);
});

// Environment check
console.log('\n6️⃣  Environment variables:');
if (envExists) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  check('MONGODB_URI configured', envContent.includes('MONGODB_URI'), 
    envContent.includes('MONGODB_URI') ? 'MongoDB connection string found' : 'Please add MONGODB_URI to .env');
  
  check('JWT_SECRET configured', envContent.includes('JWT_SECRET'),
    envContent.includes('JWT_SECRET') ? 'JWT secret found' : 'Please add JWT_SECRET to .env');
  
  check('PORT configured', envContent.includes('PORT'),
    envContent.includes('PORT') ? 'Port configuration found' : 'Will use default PORT=5000');
    
  check('NODE_ENV configured', envContent.includes('NODE_ENV'),
    envContent.includes('NODE_ENV') ? 'Environment set' : 'Will use default NODE_ENV=development');
} else {
  warning('.env file not found', 'Create .env from .env.example');
}

// Summary
console.log('\n' + '═'.repeat(60));
console.log(`\n📊 Summary:`);
console.log(`   ✅ Passed: ${checks.success}`);
checks.failed > 0 && console.log(`   ❌ Failed: ${checks.failed}`);
checks.warnings > 0 && console.log(`   ⚠️  Warnings: ${checks.warnings}`);

if (checks.failed === 0) {
  console.log(`\n✨ All checks passed! Ready to start server.`);
  console.log(`\n   Run: npm run dev\n`);
  process.exit(0);
} else {
  console.log(`\n⚠️  Please fix the failed checks before starting the server.\n`);
  process.exit(1);
}
