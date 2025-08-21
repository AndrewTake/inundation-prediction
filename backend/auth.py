from fastapi import HTTPException, Depends, Header
from typing import Optional
import jwt
import logging

logger = logging.getLogger(__name__)

# JWT設定
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"

def verify_jwt_token(token: str) -> dict:
    """JWTトークンを検証"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(authorization: Optional[str] = Header(None)):
    """現在認証されているユーザーを取得する依存性関数"""
    if not authorization:
        raise HTTPException(
            status_code=401, 
            detail="Authorization header is required"
        )
    
    try:
        # "Bearer " プレフィックスを削除
        if authorization.startswith("Bearer "):
            token = authorization[7:]
        else:
            token = authorization
        
        # JWTトークンを検証
        user_data = verify_jwt_token(token)
        return user_data
        
    except Exception as e:
        logger.error(f"Token verification error: {str(e)}")
        raise HTTPException(
            status_code=401, 
            detail="Authentication failed"
        )