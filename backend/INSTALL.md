# Backend Installation Guide

## 🚀 Quick Installation Methods

### Method 1: Virtual Environment (RECOMMENDED)

#### Step 1: Install Required System Packages
```bash
sudo apt update
sudo apt install -y python3.12-venv python3-pip python3-dev build-essential libpq-dev
```

#### Step 2: Create Virtual Environment
```bash
cd /home/admin1/Dev/ligstream-app/backend
python3 -m venv venv
```

#### Step 3: Activate Virtual Environment
```bash
source venv/bin/activate
# Your prompt should now show (venv) at the beginning
```

#### Step 4: Install Python Packages
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

#### Step 5: Setup Environment
```bash
cp env.example .env
# Edit .env file with your configuration
nano .env  # or use your preferred editor
```

#### Step 6: Run the Application
```bash
# Make sure venv is activated (you should see (venv) in your prompt)
python -m app.main

# Or use uvicorn directly
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

---

### Method 2: Using Docker (EASIEST - No Python setup needed)

#### Prerequisites
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
# Log out and back in for group changes to take effect

# Install Docker Compose
sudo apt install docker-compose-plugin -y
```

#### Run with Docker Compose
```bash
cd /home/admin1/Dev/ligstream-app/backend
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop
docker-compose down
```

This automatically sets up:
- ✅ PostgreSQL database
- ✅ Redis cache
- ✅ FastAPI application
- ✅ All Python packages

---

### Method 3: Break System Packages (NOT RECOMMENDED)

⚠️ **Warning**: This can break your system Python installation. Only use if you know what you're doing.

```bash
cd /home/admin1/Dev/ligstream-app/backend
pip3 install -r requirements.txt --break-system-packages
```

---

## 📝 After Installation

### 1. Verify Installation
```bash
# Activate venv if using Method 1
source venv/bin/activate

# Check installed packages
pip list | grep fastapi
pip list | grep uvicorn
```

### 2. Setup Database
```bash
# If using PostgreSQL locally
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql

# Create database
sudo -u postgres psql -c "CREATE DATABASE ligstream_db;"
sudo -u postgres psql -c "CREATE USER ligstream WITH PASSWORD 'ligstream_password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE ligstream_db TO ligstream;"
```

### 3. Setup Redis
```bash
# Install Redis
sudo apt install redis-server -y
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Test Redis
redis-cli ping
# Should return: PONG
```

### 4. Run the Application
```bash
cd /home/admin1/Dev/ligstream-app/backend

# If using venv
source venv/bin/activate
python -m app.main

# If using Docker
docker-compose up -d
```

### 5. Access the API
- **API**: http://localhost:8000
- **Swagger Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

---

## 🔧 Troubleshooting

### Issue: "externally-managed-environment"
**Solution**: Use virtual environment (Method 1) or Docker (Method 2)

### Issue: "python3-venv not found"
**Solution**: 
```bash
sudo apt update
sudo apt install python3.12-venv
```

### Issue: "pg_config not found"
**Solution**: 
```bash
sudo apt install libpq-dev python3-dev
```

### Issue: "gcc not found"
**Solution**: 
```bash
sudo apt install build-essential
```

### Issue: Database connection error
**Solution**: 
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Start PostgreSQL
sudo systemctl start postgresql

# Update DATABASE_URL in .env file
```

### Issue: Redis connection error
**Solution**: 
```bash
# Check Redis status
sudo systemctl status redis-server

# Start Redis
sudo systemctl start redis-server
```

---

## 📦 Installing Individual Packages

If you need to install additional packages:

```bash
# Activate venv first
source venv/bin/activate

# Install a package
pip install package-name

# Add to requirements.txt
pip freeze > requirements.txt
```

---

## 🔄 Updating Packages

```bash
# Activate venv
source venv/bin/activate

# Update specific package
pip install --upgrade package-name

# Update all packages (careful!)
pip install --upgrade -r requirements.txt

# Update requirements.txt
pip freeze > requirements.txt
```

---

## 🧹 Clean Installation

If you need to start fresh:

```bash
cd /home/admin1/Dev/ligstream-app/backend

# Remove virtual environment
rm -rf venv/

# Recreate
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

---

## ✅ Quick Verification Script

Run this to verify your installation:

```bash
# Save as check_install.sh
#!/bin/bash

echo "Checking Python..."
python3 --version

echo -e "\nChecking pip..."
pip3 --version

echo -e "\nChecking PostgreSQL..."
psql --version

echo -e "\nChecking Redis..."
redis-cli --version

echo -e "\nChecking if PostgreSQL is running..."
sudo systemctl status postgresql | grep Active

echo -e "\nChecking if Redis is running..."
sudo systemctl status redis-server | grep Active

echo -e "\n✅ Setup verification complete!"
```

---

## 🎯 Recommended Setup for Development

1. **Install system dependencies**:
   ```bash
   sudo apt install -y python3.12-venv python3-pip postgresql redis-server libpq-dev
   ```

2. **Create virtual environment**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install packages**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Setup environment**:
   ```bash
   cp env.example .env
   # Edit .env with your settings
   ```

5. **Run**:
   ```bash
   python -m app.main
   ```

---

## 📚 Additional Resources

- [Python Virtual Environments](https://docs.python.org/3/library/venv.html)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Docker Documentation](https://docs.docker.com/)
- [PostgreSQL Setup](https://www.postgresql.org/docs/)

---

Need help? Check the main README.md or create an issue!

