# 🚀 LinkVision Deployment Guide - Linode Server

Complete guide to deploy LinkVision application from scratch on a new Linode server.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Server Setup](#initial-server-setup)
3. [Install System Dependencies](#install-system-dependencies)
4. [PostgreSQL Database Setup](#postgresql-database-setup)
5. [Clone Repository](#clone-repository)
6. [Backend Setup](#backend-setup)
7. [Frontend Setup](#frontend-setup)
8. [Database Migrations & Seeding](#database-migrations--seeding)
9. [Nginx Configuration](#nginx-configuration)
10. [Systemd Service Setup](#systemd-service-setup)
11. [SSL/TLS Configuration](#ssltls-configuration)
12. [Final Verification](#final-verification)
13. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before you begin, ensure you have:

- **Linode Server**: Ubuntu 22.04 or 24.04 LTS (minimum 2GB RAM recommended)
- **Domain Name**: Optional but recommended for production
- **SSH Access**: Root or sudo privileges
- **Git Repository Access**: Access to your code repository
- **Cloudflare Account**: For streaming functionality (optional for initial setup)

---

## Initial Server Setup

### 1. SSH into Your Server

```bash
ssh root@your-server-ip
```

### 2. Update System Packages

```bash
sudo apt update && sudo apt upgrade -y
```

### 3. Configure Firewall
### 3. Configure Firewall

```bash
# Install and configure UFW firewall
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

### 4. Set Timezone (Optional)
### 4. Set Timezone (Optional)

```bash
sudo timedatectl set-timezone America/New_York  # Change to your timezone
timedatectl
```

---

## Install System Dependencies

### 1. Install Python 3.12 and Development Tools

```bash
sudo apt install -y \
    python3.12 \
    python3.12-venv \
    python3-pip \
    python3-dev \
    build-essential \
    libpq-dev \
    git \
    curl \
    wget \
    vim
```

### 2. Install Node.js 20.x
1. Install NVM
If you don’t have NVM installed yet, run:
1. Install NVM
If you don’t have NVM installed yet, run:
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
```
Reload your shell:
```bash
source ~/.bashrc
```
Verify installation:
```bash
nvm --version
```

2. Install Node.js 22 
```bash
nvm install 22
```

3. Use Node.js 22 as default 
```bash
nvm alias default 22
```
Switch to Node 22 in the current shell:
```bash
nvm use 22
```

4. Verify installation
Check Node & npm versions:
```bash
node -v
npm -v
```
You should see something like:
```bash
v22.x.x
10.x.x
nvm alias default 22
```
Switch to Node 22 in the current shell:
```bash
nvm use 22
```

4. Verify installation
Check Node & npm versions:
```bash
node -v
npm -v
```
You should see something like:
```bash
v22.x.x
10.x.x
```

### 3. Install Nginx

### 3. Install Nginx


```bash
# Install Nginx web server
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl enable nginx
sudo systemctl start nginx

# Verify Nginx is running
sudo systemctl status nginx
```

---

## PostgreSQL Database Setup

### 1. Install PostgreSQL

```bash
# Install PostgreSQL 16 (or latest available)
sudo apt install -y postgresql postgresql-contrib

# Verify installation
psql --version

# Start PostgreSQL service
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql
```

### 2. Configure PostgreSQL

```bash
# Switch to postgres user
sudo -i -u postgres

# Access PostgreSQL prompt
psql
```

### 3. Create Database and User

```sql
-- Create database
CREATE DATABASE ligstream_db;

-- Create user with password
ALTER USER postgres WITH PASSWORD 'root'; 

-- Exit psql
\q
```

### 4. Exit Postgres User

```bash
# Exit back to linkvision user
exit
```

### 5. Test Database Connection

```bash
# Test connection from command line
psql -h localhost -U postgres -d ligstream_db -W

# Enter your password when prompted
# You should see the PostgreSQL prompt

# List databases
\l

# Exit
\q
```

---

## Clone Repository

### 1. Clone Your Repository

```bash
# Navigate to home directory
cd ~

# Clone repository (replace with your repo URL)
git clone https://github.com/ligllc/ligstream-app.git
git clone https://github.com/ligllc/ligstream-app.git

# Or if using SSH
git clone git@github.com:ligllc/ligstream-app.git
git clone git@github.com:ligllc/ligstream-app.git

# Navigate to project directory
cd ligstream-app
cd ligstream-app
```

---

## Backend Setup

### 1. Navigate to Backend Directory

```bash
cd ~/ligstream-app/backend
cd ~/ligstream-app/backend
```

### 2. Create Python Virtual Environment

```bash
# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Your prompt should now show (venv)
```

### 3. Install Python Dependencies

```bash
# Upgrade pip
pip install --upgrade pip

# Install all requirements
pip install -r requirements.txt

# This may take a few minutes
```

### 4. Create Environment Configuration

```bash
# Copy example environment file
cp env.example .env

# Edit .env file with production settings
nano .env  # or vim .env
```

### 5. Configure Environment Variables

Edit `.env` file with your production settings:

```bash
# Application
# Application
APP_NAME=LinkVision
APP_VERSION=1.0.0
APP_ENV=Product
DEBUG=True

# Server
HOST=0.0.0.0
PORT=8000

# Database
DATABASE_URL=postgresql://postgres:root@localhost:5432/ligstream_db
DATABASE_ECHO=False
 
# Security
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
 
# CORS
ALLOWED_ORIGINS=*

# MFA (Multi-Factor Authentication)
MFA_ENCRYPTION_KEY="8EDzF6YITqjOCbU3i2wT0D2gFfqlRWkJvdt0A7gElVg="

```

### 6. Test Backend

```bash
# Make sure virtual environment is activated
source venv/bin/activate

# Test the application
python -m app.main

# You should see:
# INFO:     Started server process
# INFO:     Waiting for application startup.
# INFO:     Application startup complete.
# INFO:     Uvicorn running on http://0.0.0.0:8000

# Press Ctrl+C to stop
```

---

## Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd ~/ligstream-app/frontend
cd ~/ligstream-app/frontend
```

### 2. Install Dependencies

```bash
# Install npm packages
npm install

# This may take several minutes
```

### 3. Build Frontend
### 3. Build Frontend

```bash
# Build for production
npm run build

# This creates a 'dist' folder with optimized production files
```

### 5. Verify Build

```bash
# Check that dist folder was created
ls -la dist/

# You should see index.html, assets/, etc.
```

---

## Database Migrations & Seeding

### 1. Navigate to Backend Directory

```bash
cd ~/ligstream-app/backend
cd ~/ligstream-app/backend
```

### 2. Activate Virtual Environment

```bash
source venv/bin/activate
```

### 3. Run Database Migrations

```bash
# Initialize database with all migrations
python manage_db.py init

# Or run migrations manually
python manage_db.py migrate

# Check migration status
python manage_db.py status
```

### 4. Seed Database

```bash
# For production: Create only super admin (use secure password!)
python manage_db.py seed --admin-only \
  --email "admin@yourdomain.com" \
  --username "admin" \
  --password "YourSecureAdminPassword123!"

# OR for development/testing: Create admin + demo data
python manage_db.py seed
```

### 5. Verify Database

```bash
# Check database status
python manage_db.py check

# You should see all tables listed
```

### 6. Test Database Connection

```bash
# Connect to database
psql -h localhost -U postgres -d ligstream_db -W

# List all tables
\dt

# Check users table
SELECT email, username, role, is_active FROM users;

# Exit
\q
```

---

## Nginx Configuration

### 1. Place project on the server
```bash
sudo mkdir -p /var/www/linkvision
sudo cp -r ~/ligstream-app/frontend/dist/* /var/www/linkvision
```

### 2. Configure Nginx server block
```bash
sudo nano /etc/nginx/sites-available/linkvision
```
Paste this:
```nginx
server {
    server_name linkvision.io www.linkvision.io;

    root /var/www/linkvision;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/v1 {
        proxy_pass http://127.0.0.1:8000/api/v1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addrl
    }

    location /ws/ {
        proxy_pass http://127.0.0.1:8000/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;

    }
}

```
Enable the config:
```bash
sudo ln -s /etc/nginx/sites-available/linkvision /etc/nginx/sites-enabled/
```
Test Nginx:
```bash
sudo nginx -t
```

# Test Nginx configuration
sudo nginx -t

# Should show: nginx: configuration file /etc/nginx/nginx.conf test is successful
```

Reload:
```bash
sudo systemctl reload nginx
sudo systemctl status nginx
```


## Systemd Service Setup

### 1. Create Gunicorn Service File

```bash
sudo nano /etc/systemd/system/linkvision-backend.service
```

### 2. Add Service Configuration 
```ini
[Unit]
Description=LigStream backend application
After=network.target

[Service]
User=root
Group=root
WorkingDirectory=/home/ubuntu/ligstream/ligstream-app/backend
Environment="PATH=/home/ubuntu/ligstream/ligstream-app/backend/venv/bin"
ExecStart=/home/ubuntu/ligstream/ligstream-app/backend/venv/bin/gunicorn -k uvicorn.workers.UvicornWorker -c gunicorn_conf.py app.main:app
Restart=always

[Install]
WantedBy=multi-user.target
```

### 5. Enable and Start Service

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable service to start on boot
sudo systemctl enable linkvision-backend.service 

# Start service
sudo systemctl start linkvision-backend.service 

# Check status
sudo systemctl status linkvision-backend.service 
```

### 6. Service Management Commands

```bash
# Start service
sudo systemctl start linkvision-backend.service 

# Stop service
sudo systemctl stop linkvision-backend.service 

# Restart service
sudo systemctl restart linkvision-backend.service 

# View logs
sudo journalctl -u linkvision-backend.service  -f

# View recent logs
sudo journalctl -u linkvision-backend.service  -n 100

# Check service status
sudo systemctl status linkvision-backend.service 
```

---

## SSL/TLS Configuration

### 1. Install Certbot

```bash
# Install Certbot for Let's Encrypt SSL
sudo apt install -y certbot python3-certbot-nginx
```

### 2. Obtain SSL Certificates

```bash
# Get certificates for all your domains
sudo certbot --nginx -d linkvision.io -d www.linkvision.io
# Follow the prompts:
# - Enter your email address
# - Agree to terms of service
# - Choose whether to redirect HTTP to HTTPS (recommended: Yes)
```

### 3. Test SSL Configuration

```bash
# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 4. Verify Auto-Renewal

```bash
# Test renewal process
sudo certbot renew --dry-run

# This should complete successfully
```

### 5. Check Certificate Status

```bash
# View certificate information
sudo certbot certificates
```

---
 

### Update Application

```bash
# Pull latest changes
cd ~/ligstream-app
cd ~/ligstream-app
git pull origin main  # or your branch name

# Backend updates
cd backend
source venv/bin/activate
pip install -r requirements.txt
python manage_db.py migrate
sudo systemctl restart linkvision-backend

# Frontend updates
cd ../frontend
npm install
npm run build
sudo systemctl reload nginx
```

### Backup Database

```bash
# Create backup directory
mkdir -p ~/backups

# Backup database
pg_dump -h localhost -U postgres -d ligstrean_db > ~/backups/ligstrean_db_$(date +%Y%m%d_%H%M%S).sql

# Compress backup
gzip ~/backups/ligstrean_db_$(date +%Y%m%d_%H%M%S).sql
```

### Restore Database

```bash
# Restore from backup
psql -h localhost -U postgres -d ligstrean_db < ~/backups/ligstrean_db_20240101_120000.sql
```

### View System Resources

```bash
# Check disk space
df -h

# Check memory usage
free -h

# Check CPU usage
top

# Check running processes
ps aux | grep linkvision
```

---

## Security Best Practices

1. **Change Default Passwords**: Always use strong, unique passwords in production
2. **Enable Firewall**: Use UFW or similar firewall
3. **Keep System Updated**: Regularly run `apt update && apt upgrade`
4. **Use SSH Keys**: Disable password authentication for SSH
5. **Regular Backups**: Set up automated database backups
6. **Monitor Logs**: Regularly check application and system logs
7. **Limit Access**: Use fail2ban to prevent brute-force attacks
8. **Enable MFA**: Enable multi-factor authentication for admin accounts
9. **Secure Environment Variables**: Never commit .env files to git
10. **Update Dependencies**: Regularly update Python and npm packages

---

## Additional Resources

- **Backend Documentation**: See `backend/README.md`
- **Database Documentation**: See `backend/DATABASE_DOCS.md`
- **Migration Guide**: See `backend/MIGRATIONS_GUIDE.md`
- **Seeding Guide**: See `backend/SEEDING_GUIDE.md`
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **Nginx Documentation**: https://nginx.org/en/docs/

---

## Support

For issues or questions:

1. Check the logs first
2. Review this documentation
3. Check existing issues in the repository
4. Contact the development team

---
 
 


