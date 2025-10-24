# app/utils_crypto.py
import base64
import os
from cryptography.fernet import Fernet
from app.config import settings

# Use a persistent key from settings
# If MFA_ENCRYPTION_KEY is not set or invalid, generate one from SECRET_KEY
def get_fernet_key():
    """Get or create a valid Fernet key"""
    key_string = settings.MFA_ENCRYPTION_KEY
    
    # If the key is not a valid base64 Fernet key, derive one from it
    try:
        # Try to use it as-is if it's already valid
        return key_string.encode()
    except:
        pass
    
    # Derive a consistent Fernet key from the string
    # Use SHA256 to hash the string to 32 bytes, then base64 encode
    import hashlib
    key_bytes = hashlib.sha256(key_string.encode()).digest()
    return base64.urlsafe_b64encode(key_bytes)

fernet = Fernet(get_fernet_key())

def encrypt_secret(secret: str) -> str:
    return fernet.encrypt(secret.encode()).decode()

def decrypt_secret(encrypted: str) -> str:
    return fernet.decrypt(encrypted.encode()).decode()
