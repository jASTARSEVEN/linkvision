# LigStream Backend - Quick Start Guide

## 🚀 Quick Setup (5 minutes)

### Option 1: Using Docker Compose (Recommended)

```bash
# Clone and navigate to backend directory
cd backend

# Start all services (PostgreSQL, Redis, API)
docker-compose up -d

# View logs
docker-compose logs -f api

# Access API at http://localhost:8000
# API Docs at http://localhost:8000/docs
```

### Option 2: Local Development

```bash
# Navigate to backend directory
cd backend

# Run setup script (creates venv, installs deps)
./run.sh

# Or manually:
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy environment file
cp env.example .env
# Edit .env with your database credentials

# Run the server
python -m app.main
```

## 📝 First Steps

### 1. Create Your First User

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "testuser",
    "password": "securepass123",
    "full_name": "Test User"
  }'
```

### 2. Login and Get Token

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepass123"
  }'
```

Save the `access_token` from the response.

### 3. Create a Stream

```bash
curl -X POST http://localhost:8000/api/v1/streams/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "title": "My First Stream",
    "description": "Testing the streaming platform",
    "quality": "medium",
    "is_public": true
  }'
```

### 4. Start Streaming

```bash
curl -X POST http://localhost:8000/api/v1/streams/1/start \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## 🔑 API Endpoints Overview

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token

### Users
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update profile
- `GET /api/v1/users/` - List users (admin)

### Streams
- `POST /api/v1/streams/` - Create stream
- `GET /api/v1/streams/` - List live streams
- `GET /api/v1/streams/my` - Get my streams
- `POST /api/v1/streams/{id}/start` - Start stream
- `POST /api/v1/streams/{id}/stop` - Stop stream

### Tenants
- `POST /api/v1/tenants/` - Create tenant (super admin)
- `GET /api/v1/tenants/` - List tenants (super admin)

## 🛠️ Development Commands

```bash
# Run tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Format code
black app/

# Type checking
mypy app/

# Run linter
flake8 app/
```

## 📊 Database

The application uses PostgreSQL with SQLAlchemy ORM. Tables are created automatically on first run.

### Default Connection String
```
postgresql://ligstream:ligstream_password@localhost:5432/ligstream_db
```

## 🔐 User Roles

- `user` - Regular user (create/manage own streams)
- `tenant_admin` - Tenant administrator (manage users in tenant)
- `super_admin` - Platform administrator (manage tenants)

## 🌐 Environment Variables

Essential variables in `.env`:
- `DATABASE_URL` - PostgreSQL connection string
- `SECRET_KEY` - JWT secret (generate with `openssl rand -hex 32`)
- `REDIS_URL` - Redis connection string
- `ALLOWED_ORIGINS` - CORS origins (frontend URL)

## 📺 Streaming Configuration

### Stream Keys
Each stream gets a unique stream key for authentication.

### RTMP URL Format
```
rtmp://localhost:1935/live/{stream_key}
```

### HLS Output
```
/var/www/streams/hls/{stream_key}.m3u8
```

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# If using Docker
docker-compose ps db
```

### Redis Connection Error
```bash
# Check if Redis is running
redis-cli ping

# If using Docker
docker-compose ps redis
```

### Import Errors
```bash
# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

## 📚 Additional Resources

- Full API Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health Check: http://localhost:8000/health

## 🎯 Next Steps

1. ✅ Set up frontend to consume API
2. ✅ Configure RTMP server for actual streaming
3. ✅ Set up Redis for caching and sessions
4. ✅ Configure CDN for HLS delivery
5. ✅ Set up monitoring and logging

## 💡 Tips

- Use the interactive API docs at `/docs` for testing
- All timestamps are in UTC
- Tokens expire after 30 minutes (configurable)
- Maximum stream duration is unlimited
- WebSocket support for real-time updates (coming soon)

---

Happy Streaming! 🎥

