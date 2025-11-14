import pyotp
from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.dependencies import get_current_user
from app.database import get_db
import secrets, hashlib
from app.models.mfa_recovery_code import MFARecoveryCode
from app.models.user import User
from app.services.auth import AuthService
from app.utils_crypto import encrypt_secret, decrypt_secret

router = APIRouter(prefix="/mfa", tags=["MFA"])

class MFASetupResponse(BaseModel):
    otpauth_url: str
    secret: str   # optionally return; acceptable if transfer is secure
    qr_data_url: str | None = None

class VerifyMFARequest(BaseModel):
    code: str

class DisableMFARequest(BaseModel):
    reason: str | None
    code: str  # require current OTP or recovery code
    password: str  # optional, depending on security policy

class LoginVerifyMFARequest(BaseModel):
    code: str
 
# ===== Helper functions =====

def delete_mfa_secret(user_id, db: Session):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    user.mfa_secret = None
    user.mfa_enabled = False
    db.commit()

def generate_recovery_codes(n=10):
    return [secrets.token_urlsafe(10) for _ in range(n)]

def store_hashed_recovery_codes(user_id, codes, db: Session):
    for code in codes:
        code_hash = hashlib.sha256(code.encode()).hexdigest()
        db.add(MFARecoveryCode(user_id=user_id, code_hash=code_hash))
    db.commit()

def check_and_use_recovery_code(user_id, code, db: Session) -> bool:
    code_hash = hashlib.sha256(code.encode()).hexdigest()
    record = (
        db.query(MFARecoveryCode)
        .filter_by(user_id=user_id, code_hash=code_hash, used=False)
        .first()
    )
    if not record:
        return False
    record.used = True
    db.commit()
    return True

# ===== MFA endpoints =====

@router.post("/setup")
def mfa_setup(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    print("####MFA@@@")
    
    # Check if MFA is already enabled
    user = db.query(User).filter(User.id == current_user.id).first()
    if not user:
        raise HTTPException(404, "User not found")
    
    # if user.mfa_enabled:
    #     raise HTTPException(400, "MFA is already enabled")
    
    secret = pyotp.random_base32()
    issuer = "LinkVision"
    otpauth_url = pyotp.TOTP(secret).provisioning_uri(name=current_user.email, issuer_name=issuer)
    
    # Save encrypted secret to User model for verification
    # After verification, mfa_enabled will be set to True
    encrypted = encrypt_secret(secret)
    user.mfa_secret = encrypted
    db.commit()
    
    return {"otpauth_url": otpauth_url, "secret": secret}

@router.post("/verify")
def mfa_verify(data: VerifyMFARequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Get secret from User model
    user = db.query(User).filter(User.id == current_user.id).first()
    if not user or not user.mfa_secret:
        raise HTTPException(400, "No MFA setup in progress")
    
    # Check if MFA is already enabled
    if user.mfa_enabled:
        raise HTTPException(400, "MFA is already enabled")
    
    try:
        secret = decrypt_secret(user.mfa_secret)
    except Exception as e:
        # If decryption fails, clear the invalid secret and ask user to set up again
        print(f"####MFA@@@ decrypt error: {e}")
        user.mfa_secret = None
        db.commit()
        raise HTTPException(400, "MFA secret is invalid. Please set up MFA again.")
    
    print("####MFA@@@ verify secret", user.mfa_secret, secret)

    print("####MFA@@@ verify", data.code)
    code = data.code
    totp = pyotp.TOTP(secret)
    if not totp.verify(code, valid_window=1):
        raise HTTPException(400, "Invalid code")

    # Enable MFA permanently
    user.mfa_enabled = True
    user.mfa_registered_at = datetime.utcnow()
    db.commit()
    
    recovery_codes = generate_recovery_codes()
    store_hashed_recovery_codes(current_user.id, recovery_codes, db)

    return {"message": "MFA enabled", "recovery_codes": recovery_codes}

@router.post("/confirm")
def mfa_confirm(data: VerifyMFARequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Get secret from User model
    user = db.query(User).filter(User.id == current_user.id).first()
    if not user or not user.mfa_secret:
        raise HTTPException(400, "No MFA setup in progress")
    
    print("####MFA@@@ confirm user", user.mfa_secret)
    try:
        secret = decrypt_secret(user.mfa_secret)
    except Exception as e:
        # If decryption fails, clear the invalid secret and ask user to set up again
        print(f"####MFA@@@ decrypt error: {e}")
        user.mfa_secret = None
        db.commit()
        raise HTTPException(400, "MFA secret is invalid. Please set up MFA again.") 

    code = data.code
    totp = pyotp.TOTP(secret)
    if not totp.verify(code, valid_window=1):
        raise HTTPException(400, "Invalid code")
    else:
        return {"message": "Success"}

    # # Enable MFA permanently
    # user.mfa_enabled = True
    # user.mfa_registered_at = datetime.utcnow()
    # db.commit()
    
    # recovery_codes = generate_recovery_codes()
    # store_hashed_recovery_codes(current_user.id, recovery_codes, db)


@router.post("/disable")
def disable_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)): 
    print("####MFA@@@ disable_mfa")
    user = db.query(User).get(current_user.id)
    if not user or not user.mfa_enabled:
        raise HTTPException(400, "MFA not enabled") 
        
    delete_mfa_secret(user.id, db)
    db.query(MFARecoveryCode).filter_by(user_id=user.id).delete()
    db.commit()
    return {"message": "MFA disabled"}

# @router.post("/disable")
# def disable_mfa(data: DisableMFARequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
#     code = data.code

#     user = db.query(User).get(current_user.id)
#     if not user or not user.mfa_enabled:
#         raise HTTPException(400, "MFA not enabled")

#     secret = decrypt_secret(user.mfa_secret)
#     totp = pyotp.TOTP(secret)
#     ok = totp.verify(code, valid_window=1)
#     if not ok:
#         ok = check_and_use_recovery_code(user.id, code, db)

#     if not ok:
#         raise HTTPException(401, "Invalid code")

#     delete_mfa_secret(user.id, db)
#     db.query(MFARecoveryCode).filter_by(user_id=user.id).delete()
#     db.commit()
#     return {"message": "MFA disabled"}