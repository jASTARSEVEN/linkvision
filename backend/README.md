# LigStream Backend

Multi-tenant video streaming platform built with FastAPI.

## Features

- 🔐 **Authentication & Authorization**
  - JWT-based authentication
  - Role-based access control (RBAC)
  - MFA support
  
- 👥 **Multi-Tenancy**
  - Tenant isolation
  - Configurable quotas and limits
  - Tenant-specific settings

- 📺 **Streaming**
  - RTMP/HLS stream management
  - Stream sessions tracking
  - Real-time viewer statistics
  - Quality presets (480p, 720p, 1080p, 4K)

- 📊 **Analytics**
  - Stream statistics
  - Session history
  - Viewer metrics

## Tech Stack

- **Framework**: FastAPI
- **Database**: PostgreSQL (SQLAlchemy ORM)
- **Cache**: Redis
- **Authentication**: JWT (python-jose)
- **Streaming**: FFmpeg, OpenCV
- **Server**: Uvicorn

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application entry point
│   ├── config.py            # Application configuration
│   ├── database.py          # Database connection and session
│   ├── dependencies.py      # FastAPI dependencies (auth, etc.)
│   ├── api/                 # API routes
│   │   ├── __init__.py
│   │   ├── auth.py         # Authentication endpoints
│   │   ├── users.py        # User management endpoints
│   │   ├── streams.py      # Stream management endpoints
│   │   └── tenants.py      # Tenant management endpoints
│   ├── models/             # SQLAlchemy models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── tenant.py
│   │   └── stream.py
│   ├── schemas/            # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── tenant.py
│   │   └── stream.py
│   └── services/           # Business logic
│       ├── __init__.py
│       ├── auth.py
│       ├── user.py
│       ├── tenant.py
│       └── stream.py
├── requirements.txt
├── env.example
└── README.md
```

## Setup

### Prerequisites

- Python 3.11+
- PostgreSQL 14+
- Redis 7+
- FFmpeg (for streaming)

### Installation

1. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Setup environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Initialize database**
   ```bash
   # Make sure PostgreSQL is running
   
   # Initialize database and create tables
   python manage_db.py init
   
   # Seed with demo data (development)
   python manage_db.py seed
   
   # OR seed with admin only (production)
   python manage_db.py seed --admin-only --password "YourSecurePassword123!"
   ```

5. **Run the application**
   ```bash
   # Development mode with auto-reload
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   
   # Production mode
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login and get tokens
- `POST /api/v1/auth/refresh` - Refresh access token

### Users
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update current user
- `GET /api/v1/users/` - List users (admin)
- `GET /api/v1/users/{id}` - Get user by ID (admin)
- `PUT /api/v1/users/{id}` - Update user (admin)
- `DELETE /api/v1/users/{id}` - Delete user (admin)

### Streams
- `POST /api/v1/streams/` - Create stream
- `GET /api/v1/streams/` - List live streams
- `GET /api/v1/streams/my` - Get my streams
- `GET /api/v1/streams/{id}` - Get stream
- `PUT /api/v1/streams/{id}` - Update stream
- `DELETE /api/v1/streams/{id}` - Delete stream
- `POST /api/v1/streams/{id}/start` - Start stream
- `POST /api/v1/streams/{id}/stop` - Stop stream
- `GET /api/v1/streams/{id}/sessions` - Get stream sessions

### Tenants
- `POST /api/v1/tenants/` - Create tenant (super admin)
- `GET /api/v1/tenants/` - List tenants (super admin)
- `GET /api/v1/tenants/{id}` - Get tenant (super admin)
- `PUT /api/v1/tenants/{id}` - Update tenant (super admin)
- `DELETE /api/v1/tenants/{id}` - Delete tenant (super admin)

## Environment Variables

See `env.example` for all available configuration options.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `SECRET_KEY` - JWT secret key (generate with `openssl rand -hex 32`)
- `ALLOWED_ORIGINS` - CORS allowed origins
- `RTMP_SERVER_URL` - RTMP server URL for streaming

## Database Management

### Quick Start

```bash
# Initialize fresh database (drop, migrate, seed)
python manage_db.py init
python manage_db.py seed

# Or for production (migrate only, no demo data)
python manage_db.py migrate
python manage_db.py seed --admin-only --password "SecurePass123!"
```

### Database Migrations

Alembic is configured and runs automatically on application startup. Use `manage_db.py` for database operations:

```bash
# Check migration status
python manage_db.py status

# Run pending migrations
python manage_db.py migrate

# Create a new migration
python manage_db.py makemigration "description of changes"

# View migration history
python manage_db.py history

# Downgrade (careful!)
python manage_db.py downgrade --revision -1
```

See **`MIGRATIONS_GUIDE.md`** for detailed documentation.

### Database Seeding

Create initial admin user and demo data:

```bash
# Create super admin only (recommended for production)
python manage_db.py seed --admin-only
# Credentials: admin@ligstream.com / admin / admin123

# Create admin with custom credentials
python manage_db.py seed --admin-only \
  --email "admin@company.com" \
  --password "SecurePassword123!"

# Create admin + demo data (for development)
python manage_db.py seed
```

**Default Super Admin:**
- Email: `admin@ligstream.com`
- Username: `admin`
- Password: `admin123` (⚠️ change in production!)
- Role: `super_admin`

See **`SEEDING_GUIDE.md`** for detailed documentation.

## Development

### Running Tests
```bash
pytest
```

### Code Formatting
```bash
black app/
```

### Type Checking
```bash
mypy app/
```

## Deployment

### Using Docker
```bash
# Build image
docker build -t ligstream-backend .

# Run container
docker run -p 8000:8000 --env-file .env ligstream-backend
```

### Using Docker Compose
```bash
docker-compose up -d
```

## Streaming Setup

### RTMP Server

For production streaming, you'll need an RTMP server. Options:
- **nginx-rtmp-module**
- **Node-Media-Server**
- **MediaMTX**

Example nginx-rtmp configuration:
```nginx
rtmp {
    server {
        listen 1935;
        chunk_size 4096;

        application live {
            live on;
            record off;
            
            # HLS
            hls on;
            hls_path /var/www/streams/hls;
            hls_fragment 3;
            hls_playlist_length 60;
        }
    }
}
```

## License

MIT

## Support

For issues and questions, please create an issue on GitHub.

