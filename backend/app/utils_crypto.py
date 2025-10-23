# app/utils_crypto.py
import base64
import os
from cryptography.fernet import Fernet

# Use a persistent key (env var or secret manager)
MASTER_KEY = os.environ.get("MFA_ENCRYPTION_KEY")
if not MASTER_KEY:
    # Generate on first run only (don’t do this in production)
    MASTER_KEY = base64.urlsafe_b64encode(os.urandom(32))
fernet = Fernet(MASTER_KEY)

def encrypt_secret(secret: str) -> str:
    return fernet.encrypt(secret.encode()).decode()

def decrypt_secret(encrypted: str) -> str:
    return fernet.decrypt(encrypted.encode()).decode()
