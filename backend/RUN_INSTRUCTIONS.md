# Running the LigStream Backend

## Import Issues Fixed

All import paths have been updated to use proper Python package imports (`app.*` prefix) or relative imports (`.module`).

### Files Updated:
1. ✅ `app/schemas/__init__.py` - Changed to relative imports (`.user`, `.tenant`, `.stream`)
2. ✅ `app/models/__init__.py` - Changed to relative imports (`.user`, `.tenant`, `.stream`)
3. ✅ `app/api/auth.py` - Changed to absolute imports (`app.database`, `app.schemas`, etc.)
4. ✅ `app/main.py` - Changed to absolute imports (`app.config`, `app.database`, `app.api`)
5. ✅ `app/database.py` - Changed to absolute imports (`app.config`)

## How to Run the Application

### Option 1: Using the run.sh script (Recommended)
```bash
cd /home/admin1/Dev/ligstream-app/backend
bash run.sh
```

### Option 2: Using Python module execution
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -m app.main
```

### Option 3: Using uvicorn directly
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Option 4: From project root with PYTHONPATH
```bash
cd /home/admin1/Dev/ligstream-app
export PYTHONPATH=/home/admin1/Dev/ligstream-app/backend:$PYTHONPATH
cd backend
python -m app.main
```

## Important Notes

### ⚠️ DO NOT run directly with python
```bash
# ❌ This will NOT work:
python /home/admin1/Dev/ligstream-app/backend/app/main.py

# ❌ This will also NOT work:
cd /home/admin1/Dev/ligstream-app/backend/app
python main.py
```

### ✅ Always use module execution
The application must be run as a Python module using the `-m` flag or through uvicorn. This ensures Python recognizes `app` as a package and resolves imports correctly.

## Requirements

### 1. Virtual Environment
Make sure the virtual environment is activated:
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
```

### 2. Dependencies
Install required packages:
```bash
pip install -r requirements.txt
```

### 3. Environment Configuration
Create a `.env` file from the example:
```bash
cp env.example .env
# Edit .env with your configuration
```

### 4. Database Setup
Ensure PostgreSQL is running and create the database:
```bash
# Create database (adjust credentials as needed)
psql -U postgres -c "CREATE DATABASE ligstream_db;"
```

## Verification

To verify all imports are working without starting the server:
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -c "import app.main; print('✅ All imports successful!')"
```

## Troubleshooting

### ModuleNotFoundError: No module named 'app'
- Make sure you're running from the `backend` directory
- Use `python -m app.main` instead of `python app/main.py`
- Check that you're in the correct directory with `pwd`

### ModuleNotFoundError: No module named 'fastapi' (or other packages)
- Activate the virtual environment: `source venv/bin/activate`
- Install dependencies: `pip install -r requirements.txt`

### Import could not be resolved (Linter warnings)
- These are IDE/linter warnings because the Python extension may not recognize the venv
- The app will still run correctly
- Configure your IDE to use the venv at `backend/venv/bin/python`

## Next Steps

Once the import issues are resolved and the server starts:
1. Access API documentation at: http://localhost:8000/docs
2. Check health endpoint: http://localhost:8000/health
3. Review API endpoints: http://localhost:8000/api/v1

