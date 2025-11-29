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
apt update && apt upgrade -y
```

### 3. Create Application User

```bash
# Create a dedicated user for the application
adduser linkvision
usermod -aG sudo linkvision

# Switch to the new user
su - linkvision
```

### 4. Configure Firewall

```bash
# Install and configure UFW firewall
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

### 5. Set Timezone (Optional)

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

```bash
# Install Node.js using NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version   # Should show 10.x.x
```

### 3. Install Redis

```bash
# Install Redis server
sudo apt install -y redis-server

# Configure Redis to start on boot
sudo systemctl enable redis-server
sudo systemctl start redis-server

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

### 4. Install Nginx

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
CREATE DATABASE linkvision_db;

-- Create user with password
CREATE USER linkvision_user WITH PASSWORD 'YourSecurePassword123!';

-- Grant all privileges on database to user
GRANT ALL PRIVILEGES ON DATABASE linkvision_db TO linkvision_user;

-- Connect to the database
\c linkvision_db

-- Grant privileges on schema
GRANT ALL ON SCHEMA public TO linkvision_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO linkvision_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO linkvision_user;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO linkvision_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO linkvision_user;

-- Exit psql
\q
```

### 4. Exit Postgres User

```bash
# Exit back to linkvision user
exit
```

### 5. Configure PostgreSQL for Remote Access (Optional)

If you need to access PostgreSQL remotely:

```bash
# Edit PostgreSQL configuration
sudo vim /etc/postgresql/16/main/postgresql.conf

# Find and change:
# listen_addresses = 'localhost'
# To:
# listen_addresses = '*'

# Edit pg_hba.conf for authentication
sudo vim /etc/postgresql/16/main/pg_hba.conf

# Add this line for password authentication:
# host    all             all             0.0.0.0/0            md5

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### 6. Test Database Connection

```bash
# Test connection from command line
psql -h localhost -U linkvision_user -d linkvision_db -W

# Enter your password when prompted
# You should see the PostgreSQL prompt

# List databases
\l

# Exit
\q
```

---

## Clone Repository

### 1. Set Up Git

```bash
# Configure git (use your details)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 2. Clone Your Repository

```bash
# Navigate to home directory
cd ~

# Clone repository (replace with your repo URL)
git clone https://github.com/yourusername/linkvision-app.git

# Or if using SSH
git clone git@github.com:yourusername/linkvision-app.git

# Navigate to project directory
cd linkvision-app
```

If using a private repository, you may need to:

```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your.email@example.com"

# Display public key
cat ~/.ssh/id_ed25519.pub

# Add this key to your GitHub/GitLab account
```

---

## Backend Setup

### 1. Navigate to Backend Directory

```bash
cd ~/linkvision-app/backend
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
vim .env  # or nano .env
```

### 5. Configure Environment Variables

Edit `.env` file with your production settings:

```bash
# Application
APP_NAME=LinkVision
APP_VERSION=1.0.0
APP_ENV=production
DEBUG=False

# Server
HOST=0.0.0.0
PORT=8000

# Database
DATABASE_URL=postgresql://linkvision_user:YourSecurePassword123!@localhost:5432/linkvision_db
DATABASE_ECHO=False

# Redis
REDIS_URL=redis://localhost:6379/0

# Security (IMPORTANT: Generate a strong secret key)
SECRET_KEY=generate-a-very-long-random-secret-key-here-at-least-32-characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS (Update with your domain)
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Cloudflare (Get these from Cloudflare dashboard)
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token

# MFA Encryption Key (Generate with: python -c "import base64, os; print(base64.b64encode(os.urandom(32)).decode())")
MFA_ENCRYPTION_KEY=your_base64_encoded_encryption_key

# File Storage
UPLOAD_DIR=/home/linkvision/linkvision-app/backend/uploads
MAX_UPLOAD_SIZE=104857600

# Logging
LOG_LEVEL=INFO
LOG_FILE=/home/linkvision/linkvision-app/backend/logs/app.log

# Streaming
MAX_STREAMS_PER_USER=10
STREAM_BUFFER_SIZE=1024
RTMP_SERVER_URL=rtmp://localhost:1935
HLS_OUTPUT_PATH=/var/www/streams
```

### 6. Generate Secure Keys

```bash
# Generate SECRET_KEY
python3 -c "import secrets; print(secrets.token_urlsafe(64))"

# Generate MFA_ENCRYPTION_KEY
python3 -c "import base64, os; print(base64.b64encode(os.urandom(32)).decode())"

# Copy these values to your .env file
```

### 7. Create Required Directories

```bash
# Create logs directory
mkdir -p logs

# Create uploads directory
mkdir -p uploads

# Set proper permissions
chmod 755 logs uploads
```

### 8. Test Backend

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
cd ~/linkvision-app/frontend
```

### 2. Install Dependencies

```bash
# Install npm packages
npm install

# This may take several minutes
```

### 3. Configure Frontend Environment

Create a `.env` file in the frontend directory:

```bash
vim .env
```

Add:

```bash
# API URL (use your domain or server IP)
VITE_API_URL=https://api.yourdomain.com
# Or for testing:
# VITE_API_URL=http://your-server-ip:8000

# WebSocket URL
VITE_WS_URL=wss://api.yourdomain.com/ws
# Or for testing:
# VITE_WS_URL=ws://your-server-ip:8000/ws
```

### 4. Build Frontend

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
cd ~/linkvision-app/backend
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
psql -h localhost -U linkvision_user -d linkvision_db -W

# List all tables
\dt

# Check users table
SELECT email, username, role, is_active FROM users;

# Exit
\q
```

---

## Nginx Configuration

### 1. Create Nginx Configuration

```bash
sudo vim /etc/nginx/sites-available/linkvision
```

### 2. Add Configuration

```nginx
# Backend API Server
upstream backend {
    server 127.0.0.1:8000;
}

# Redirect HTTP to HTTPS (uncomment after SSL is set up)
# server {
#     listen 80;
#     listen [::]:80;
#     server_name yourdomain.com www.yourdomain.com api.yourdomain.com;
#     return 301 https://$server_name$request_uri;
# }

# Main Frontend Server
server {
    listen 80;
    listen [::]:80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend files
    root /home/linkvision/linkvision-app/frontend/dist;
    index index.html;

    # Frontend routing (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Static files caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/linkvision_access.log;
    error_log /var/log/nginx/linkvision_error.log;
}

# API Backend Server
server {
    listen 80;
    listen [::]:80;
    server_name api.yourdomain.com;

    client_max_body_size 100M;

    # API requests
    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # WebSocket support
    location /ws {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Uploads
    location /uploads {
        alias /home/linkvision/linkvision-app/backend/uploads;
        expires 1y;
        add_header Cache-Control "public";
    }

    # Logging
    access_log /var/log/nginx/linkvision_api_access.log;
    error_log /var/log/nginx/linkvision_api_error.log;
}
```

### 3. Enable Site

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/linkvision /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Should show: nginx: configuration file /etc/nginx/nginx.conf test is successful
```

### 4. Reload Nginx

```bash
sudo systemctl reload nginx
sudo systemctl status nginx
```

### 5. Update DNS Records

Add these DNS A records in your domain provider:

```
A     @              your-server-ip
A     www            your-server-ip
A     api            your-server-ip
```

---

## Systemd Service Setup

### 1. Create Gunicorn Service File

```bash
sudo vim /etc/systemd/system/linkvision-backend.service
```

### 2. Add Service Configuration

```ini
[Unit]
Description=LinkVision Backend API (Gunicorn)
After=network.target postgresql.service redis-server.service
Wants=postgresql.service redis-server.service

[Service]
Type=notify
User=linkvision
Group=linkvision
WorkingDirectory=/home/linkvision/linkvision-app/backend
Environment="PATH=/home/linkvision/linkvision-app/backend/venv/bin"
ExecStart=/home/linkvision/linkvision-app/backend/venv/bin/gunicorn \
    --config /home/linkvision/linkvision-app/backend/gunicorn_conf.py \
    app.main:app
ExecReload=/bin/kill -s HUP $MAINPID
KillMode=mixed
TimeoutStopSec=5
PrivateTmp=true
Restart=always
RestartSec=10

# Logging
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

### 3. Update Gunicorn Configuration

Edit the gunicorn configuration file to use appropriate paths:

```bash
vim ~/linkvision-app/backend/gunicorn_conf.py
```

Update to:

```python
import multiprocessing
import os

# Gunicorn configuration
worker_class = "uvicorn.workers.UvicornWorker"
workers = multiprocessing.cpu_count() * 2 + 1
bind = "127.0.0.1:8000"
worker_connections = 1000
keepalive = 5

# Logging
accesslog = "/home/linkvision/linkvision-app/backend/logs/gunicorn-access.log"
errorlog = "/home/linkvision/linkvision-app/backend/logs/gunicorn-error.log"
loglevel = "info"

# Process naming
proc_name = "linkvision-backend"

# Timeout
timeout = 120
graceful_timeout = 30

# Preload app for better performance
preload_app = True
```

### 4. Create Log Directory and Set Permissions

```bash
# Create log directories
sudo mkdir -p /var/log/gunicorn
sudo mkdir -p /home/linkvision/linkvision-app/backend/logs

# Set ownership
sudo chown -R linkvision:linkvision /home/linkvision/linkvision-app/backend/logs
```

### 5. Enable and Start Service

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable service to start on boot
sudo systemctl enable linkvision-backend

# Start service
sudo systemctl start linkvision-backend

# Check status
sudo systemctl status linkvision-backend
```

### 6. Service Management Commands

```bash
# Start service
sudo systemctl start linkvision-backend

# Stop service
sudo systemctl stop linkvision-backend

# Restart service
sudo systemctl restart linkvision-backend

# View logs
sudo journalctl -u linkvision-backend -f

# View recent logs
sudo journalctl -u linkvision-backend -n 100

# Check service status
sudo systemctl status linkvision-backend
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
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com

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

## Final Verification

### 1. Check All Services

```bash
# PostgreSQL
sudo systemctl status postgresql

# Redis
sudo systemctl status redis-server

# Backend
sudo systemctl status linkvision-backend

# Nginx
sudo systemctl status nginx
```

### 2. Test Database Connection

```bash
# Connect to database
psql -h localhost -U linkvision_user -d linkvision_db -W

# List users
SELECT email, username, role FROM users;

# Exit
\q
```

### 3. Test Backend API

```bash
# Test health endpoint
curl http://localhost:8000/health

# Should return: {"status":"healthy"}

# Test API documentation
curl http://localhost:8000/docs
```

### 4. Test Frontend Access

Open your browser and visit:

- `https://yourdomain.com` - Frontend application
- `https://api.yourdomain.com/docs` - API documentation
- `https://api.yourdomain.com/health` - Health check

### 5. Test Login

1. Go to your frontend URL
2. Login with the admin credentials you created during seeding
3. Verify you can access the dashboard

### 6. Check Logs

```bash
# Backend application logs
sudo journalctl -u linkvision-backend -f

# Nginx access logs
sudo tail -f /var/log/nginx/linkvision_access.log

# Nginx error logs
sudo tail -f /var/log/nginx/linkvision_error.log

# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-16-main.log
```

---

## Troubleshooting

### Backend Not Starting

```bash
# Check service status
sudo systemctl status linkvision-backend

# View detailed logs
sudo journalctl -u linkvision-backend -n 100 --no-pager

# Check if port 8000 is in use
sudo lsof -i :8000

# Test manually
cd ~/linkvision-app/backend
source venv/bin/activate
python -m app.main
```

### Database Connection Issues

```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -h localhost -U linkvision_user -d linkvision_db -W

# Check DATABASE_URL in .env
cat ~/linkvision-app/backend/.env | grep DATABASE_URL

# View PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-16-main.log
```

### Redis Connection Issues

```bash
# Check Redis is running
sudo systemctl status redis-server

# Test Redis
redis-cli ping

# Restart Redis
sudo systemctl restart redis-server
```

### Nginx Issues

```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/error.log

# Restart Nginx
sudo systemctl restart nginx

# Check if port 80/443 is open
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443
```

### Permission Issues

```bash
# Fix backend permissions
sudo chown -R linkvision:linkvision ~/linkvision-app

# Fix log directory permissions
sudo chown -R linkvision:linkvision ~/linkvision-app/backend/logs
sudo chown -R linkvision:linkvision ~/linkvision-app/backend/uploads

# Fix Nginx upload access
sudo chmod 755 ~/linkvision-app/backend/uploads
```

### SSL Certificate Issues

```bash
# Renew certificates manually
sudo certbot renew

# Check certificate status
sudo certbot certificates

# Test configuration
sudo nginx -t
sudo systemctl reload nginx
```

### Frontend Not Loading

```bash
# Check Nginx is serving files correctly
ls -la ~/linkvision-app/frontend/dist/

# Rebuild frontend
cd ~/linkvision-app/frontend
npm run build

# Check Nginx logs
sudo tail -f /var/log/nginx/linkvision_error.log
```

### WebSocket Connection Issues

```bash
# Check backend logs for WebSocket errors
sudo journalctl -u linkvision-backend -f | grep -i websocket

# Verify Nginx WebSocket configuration
sudo nginx -t

# Test WebSocket endpoint (if available)
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" http://localhost:8000/ws
```

---

## Post-Deployment Checklist

- [ ] All services are running (PostgreSQL, Redis, Backend, Nginx)
- [ ] Database is properly seeded with admin user
- [ ] SSL certificates are installed and auto-renewal is configured
- [ ] Firewall rules are configured (UFW)
- [ ] Environment variables are set with secure values
- [ ] Admin password has been changed from default
- [ ] Cloudflare credentials are configured (if using streaming)
- [ ] Backup strategy is in place for database
- [ ] Monitoring is set up (optional)
- [ ] Log rotation is configured
- [ ] DNS records are properly configured
- [ ] Frontend is accessible via domain
- [ ] API is accessible via api subdomain
- [ ] WebSocket connections are working

---

## Maintenance Commands

### Update Application

```bash
# Pull latest changes
cd ~/linkvision-app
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
pg_dump -h localhost -U linkvision_user -d linkvision_db > ~/backups/linkvision_db_$(date +%Y%m%d_%H%M%S).sql

# Compress backup
gzip ~/backups/linkvision_db_$(date +%Y%m%d_%H%M%S).sql
```

### Restore Database

```bash
# Restore from backup
psql -h localhost -U linkvision_user -d linkvision_db < ~/backups/linkvision_db_20240101_120000.sql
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

**Last Updated**: 2025-11-28   


