# ⚠️ IMPORTANT: How to Run the Backend

## ❌ WRONG WAYS (These will NOT work!)

```bash
# ❌ DON'T run main.py directly
python main.py

# ❌ DON'T run from inside the app directory
cd app
python main.py

# ❌ DON'T use python with full path
python /home/admin1/Dev/ligstream-app/backend/app/main.py

# ❌ DON'T run from app directory even with -m flag
cd app
python -m main
```

## ✅ CORRECT WAYS (Use these!)

### Method 1: Using the run.sh script (Easiest!)
```bash
cd /home/admin1/Dev/ligstream-app/backend
bash run.sh
```

### Method 2: Using Python module execution
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -m app.main
```

### Method 3: Using uvicorn (Best for development with auto-reload)
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Why?

When you run `python main.py` directly, Python:
1. Doesn't recognize `app` as a package
2. Can't resolve imports like `from app.config import settings`
3. Throws `ModuleNotFoundError: No module named 'app'`

When you run `python -m app.main` from the `backend` directory, Python:
1. Recognizes `app` as a package
2. Correctly resolves all `app.*` imports
3. Everything works! ✅

## Quick Start

```bash
# 1. Navigate to backend directory
cd /home/admin1/Dev/ligstream-app/backend

# 2. Activate virtual environment
source venv/bin/activate

# 3. Run the application
python -m app.main
```

## Verification

To verify everything is set up correctly without starting the server:
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -c "import app.main; print('✅ Ready to run!')"
```

If you see `✅ Ready to run!`, you're good to go!

## Access the API

Once running, access:
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health
- **API Info**: http://localhost:8000/api/v1

## Troubleshooting

### "ModuleNotFoundError: No module named 'app'"
- You're not in the correct directory
- Solution: `cd /home/admin1/Dev/ligstream-app/backend`
- Use `python -m app.main` (not `python main.py`)

### "ModuleNotFoundError: No module named 'fastapi'"
- Virtual environment not activated
- Solution: `source venv/bin/activate`

### "No module named 'user'" or similar
- This was an import path issue (now fixed!)
- Make sure you have the latest version of the files

