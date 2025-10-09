#!/bin/bash
# Development run script for LigStream Backend

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting LigStream Backend...${NC}"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo -e "${BLUE}📦 Creating virtual environment...${NC}"
    python3 -m venv venv
fi

# Activate virtual environment
echo -e "${BLUE}🔧 Activating virtual environment...${NC}"
source venv/bin/activate

# Check if requirements are installed
if [ ! -f "venv/.installed" ]; then
    echo -e "${BLUE}📥 Installing dependencies...${NC}"
    pip install -r requirements.txt
    touch venv/.installed
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo -e "${RED}⚠️  .env file not found!${NC}"
    echo -e "${BLUE}📝 Creating .env from env.example...${NC}"
    if [ -f "env.example" ]; then
        cp env.example .env
        echo -e "${GREEN}✅ .env created. Please edit it with your configuration.${NC}"
    else
        echo -e "${RED}❌ env.example not found!${NC}"
        exit 1
    fi
fi

# Create necessary directories
mkdir -p logs uploads

# Run the application
echo -e "${GREEN}✨ Starting FastAPI server...${NC}"
python -m app.main

# Or use uvicorn with auto-reload
# uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

