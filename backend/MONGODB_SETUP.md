# 🔧 MongoDB Connection Guide

## ⚡ Quick Start - Get MongoDB Running

### Option 1: Local MongoDB (Linux/Mac)
```bash
# Install MongoDB (if not already installed)
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Verify it's running
mongosh "mongodb://localhost:27017"
```

### Option 2: Local MongoDB (Windows)
```bash
# Using MongoDB Community Edition
net start MongoDB

# Or using MongoDB Compass (GUI)
# Download from: https://www.mongodb.com/products/compass
```

### Option 3: Docker (Recommended for Development)
```bash
# Pull and run MongoDB in Docker
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:latest

# Connect without credentials (default)
docker run -d --name mongodb -p 27017:27017 mongo
```

### Option 4: MongoDB Atlas (Cloud - Recommended for Production)
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create free account
3. Create a cluster
4. Copy connection string
5. Add to `.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vetement-exchange
```

---

## 🧪 Test Your MongoDB Connection

### Quick Test
```bash
cd backend

# Test connection without starting server
node scripts/test-db-connection.js
```

### Full Server Test
```bash
npm run dev
```

You should see:
```
🚀 Starting Vetement Exchange API Server...

📊 Environment Configuration:
   NODE_ENV: development
   PORT: 5000
   MONGODB: mongodb://localhost:27017/vetement-exchange

🔌 Connecting to MongoDB...
   Connecting to: mongodb://localhost:27017/vetement-exchange
   ✓ Database: vetement-exchange
   ✓ Host: localhost:27017
   ✓ Connection state: Connected
   📍 Creating database indexes...
   ✓ All indexes created/verified
```

---

## ✅ Checklist Before Starting

- [ ] `.env` file exists in `backend/` folder
- [ ] `MONGODB_URI` is set correctly in `.env`
- [ ] MongoDB is running (test with `mongosh` or compass)
- [ ] Port 27017 is accessible
- [ ] Node.js dependencies installed: `npm install`

---

## 🆘 Troubleshooting

### Error: ECONNREFUSED
**Problem:** MongoDB is not running
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB
mongod

# Or with Docker
docker start mongodb
```

### Error: ENOTFOUND
**Problem:** Cannot resolve MongoDB hostname
```bash
# Verify your MONGODB_URI in .env
# Make sure hostname is correct: localhost (not 127.0.0.1 for some cases)

# Test connectivity
ping localhost
mongosh "mongodb://localhost:27017"
```

### Error: Authentication Failed
**Problem:** Wrong credentials
```bash
# Verify username/password in MONGODB_URI
# Format: mongodb://username:password@host:port/database

# Test connection
mongosh "mongodb://localhost:27017" -u admin -p password
```

### Error: ETIMEDOUT
**Problem:** Connection timeout
```bash
# Increase timeout in config/db.js
# Change: serverSelectionTimeoutMS: 5000
# To:     serverSelectionTimeoutMS: 10000
```

---

## 📊 Verify Collections Created

```bash
# Connect to MongoDB
mongosh

# List all databases
show dbs

# Use your database
use vetement-exchange

# List all collections
show collections

# Check a collection
db.users.find().limit(1)
```

---

## 🔑 Environment Variables (.env)

```env
# Required
MONGODB_URI=mongodb://localhost:27017/vetement-exchange
NODE_ENV=development
JWT_SECRET=your_secret_key
PORT=5000

# Optional (has defaults)
APP_NAME=Vetement Exchange API
CORS_ORIGIN=http://localhost:3000
BCRYPT_ROUNDS=10
```

---

## 📞 Still Having Issues?

1. Run the diagnostic:
   ```bash
   node scripts/test-db-connection.js
   ```

2. Check logs for specific error codes

3. Verify MongoDB status:
   ```bash
   # Linux/Mac
   mongosh

   # Windows (MongoDB Compass)
   # Or: net query MongoDB
   ```

4. Review firewall/network settings if using remote MongoDB
