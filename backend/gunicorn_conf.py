import multiprocessing

# Gunicorn configuration
worker_class = "uvicorn.workers.UvicornWorker"
workers = multiprocessing.cpu_count() * 2 + 1
bind = "0.0.0.0:8000"
errorlog = "/var/log/gunicorn/error.log"
accesslog = "/var/log/gunicorn/access.log"

# Add more settings here as needed
# For a production setup, you may want to set `preload_app` to True
# preload_app = True