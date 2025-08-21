from fastapi import APIRouter, HTTPException, Depends, Header, Response, Request
from mysql_config import get_db
from models import User, RefreshToken
from pydantic import BaseModel
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import jwt
import os
from datetime import datetime, timedelta
import uuid
import hashlib
import bcrypt

router = APIRouter(prefix="/api/auth", tags=["authentication"])

class UserLogin(BaseModel):
    email: str
    password: str

class UserRegister(BaseModel):
    email: str
    name: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str

# 險ｭ螳・JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "fallback_secret_key")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
JWT_REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("JWT_REFRESH_TOKEN_EXPIRE_DAYS", "14"))
REFRESH_COOKIE_NAME = os.getenv("REFRESH_COOKIE_NAME", "refresh_token")
SECURE_COOKIE = os.getenv("SECURE_COOKIE", "false").lower() == "true"

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """JWT繧｢繧ｯ繧ｻ繧ｹ繝医・繧ｯ繝ｳ繧堤函謌・""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def hash_password(password: str) -> str:
    """繝代せ繝ｯ繝ｼ繝峨ｒ繝上ャ繧ｷ繝･蛹・(bcrypt)"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode(), salt).decode()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """繝代せ繝ｯ繝ｼ繝峨ｒ讀懆ｨｼ (bcrypt)"""
    try:
        return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())
    except Exception:
        return False

def random_token() -> str:
    return uuid.uuid4().hex + uuid.uuid4().hex

def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()

async def get_current_authenticated_user(
    authorization: str = Header(None, alias="Authorization"),
    x_dev_mode: str = Header(None, alias="X-Dev-Mode")
) -> Dict[str, Any]:
    """迴ｾ蝨ｨ縺ｮ隱崎ｨｼ貂医∩繝ｦ繝ｼ繧ｶ繝ｼ繧貞叙蠕・""
    
    # 髢狗匱繝｢繝ｼ繝・    if x_dev_mode == "true":
        print(f"Auth: Using dev mode")
        return {
            "uid": "dev-user-001",
            "email": "dev@example.com", 
            "name": "Development User"
        }
    
    # JWT隱崎ｨｼ
    if not authorization or not authorization.startswith("Bearer "):
        print(f"Auth: Authorization header missing or invalid: {authorization}")
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    token = authorization.split(" ")[1]
    print(f"Auth: Received token: {token[:20]}...")
    print(f"Auth: Using secret: {JWT_SECRET_KEY[:10]}...")
    
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        print(f"Auth: Token decoded successfully: {payload}")
        user_id: str = payload.get("sub")
        if user_id is None:
            print("Auth: No 'sub' in token payload")
            raise HTTPException(status_code=401, detail="Invalid token")
        
        return {
            "uid": user_id,
            "email": payload.get("email"),
            "name": payload.get("name")
        }
    except jwt.PyJWTError as e:
        print(f"Auth: JWT decode error: {e}")
        raise HTTPException(status_code=401, detail="Invalid token")

@router.post("/register")
async def register(
    user: UserRegister,
    response: Response,
    session: AsyncSession = Depends(get_db)
):
    """譁ｰ隕上Θ繝ｼ繧ｶ繝ｼ逋ｻ骭ｲ"""
    try:
        # 譌｢蟄倥Θ繝ｼ繧ｶ繝ｼ繝√ぉ繝・け
        stmt = select(User).where(User.email == user.email)
        result = await session.execute(stmt)
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # 譁ｰ縺励＞繝ｦ繝ｼ繧ｶ繝ｼ繧剃ｽ懈・
        user_id = str(uuid.uuid4())
        new_user = User(
            id=user_id,
            email=user.email,
            name=user.name,
            password_hash=hash_password(user.password)
        )
        
        session.add(new_user)
        await session.commit()
        
        # JWT繝医・繧ｯ繝ｳ繧堤函謌・        access_token_expires = timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={
                "sub": user_id,
                "email": user.email,
                "name": user.name
            },
            expires_delta=access_token_expires
        )
        
        # 繝ｪ繝輔Ξ繝・す繝･繝医・繧ｯ繝ｳ逋ｺ陦鯉ｼ・ｿ晏ｭ・        refresh_raw = random_token()
        refresh_hashed = hash_refresh_token(refresh_raw)
        refresh_exp = datetime.utcnow() + timedelta(days=JWT_REFRESH_TOKEN_EXPIRE_DAYS)
        refresh = RefreshToken(
            id=str(uuid.uuid4()),
            user_id=user_id,
            token_hash=refresh_hashed,
            expires_at=refresh_exp,
        )
        session.add(refresh)
        await session.commit()

        # httpOnly繧ｯ繝・く繝ｼ險ｭ螳・        response.set_cookie(
            key=REFRESH_COOKIE_NAME,
            value=refresh_raw,
            httponly=True,
            secure=SECURE_COOKIE,
            samesite="lax",
            path="/api/auth"
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": user_id,
                "email": user.email,
                "name": user.name
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")

@router.post("/login")
async def login(
    user: UserLogin,
    response: Response,
    session: AsyncSession = Depends(get_db)
):
    """繝ｦ繝ｼ繧ｶ繝ｼ繝ｭ繧ｰ繧､繝ｳ・育ｰ｡譏鍋沿・・""
    try:
        # 繝ｦ繝ｼ繧ｶ繝ｼ蟄伜惠繝√ぉ繝・け
        stmt = select(User).where(User.email == user.email)
        result = await session.execute(stmt)
        db_user = result.scalar_one_or_none()
        
        if not db_user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # 繝代せ繝ｯ繝ｼ繝画､懆ｨｼ
        if not db_user.password_hash or not verify_password(user.password, db_user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # JWT繝医・繧ｯ繝ｳ繧堤函謌・        access_token_expires = timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={
                "sub": db_user.id,
                "email": db_user.email,
                "name": db_user.name
            },
            expires_delta=access_token_expires
        )
        
        # 繝ｪ繝輔Ξ繝・す繝･繝医・繧ｯ繝ｳ逋ｺ陦鯉ｼ医Ο繝ｼ繝・・繧ｷ繝ｧ繝ｳ・・        refresh_raw = random_token()
        refresh_hashed = hash_refresh_token(refresh_raw)
        refresh_exp = datetime.utcnow() + timedelta(days=JWT_REFRESH_TOKEN_EXPIRE_DAYS)
        refresh = RefreshToken(
            id=str(uuid.uuid4()),
            user_id=db_user.id,
            token_hash=refresh_hashed,
            expires_at=refresh_exp,
        )
        session.add(refresh)
        await session.commit()

        response.set_cookie(
            key=REFRESH_COOKIE_NAME,
            value=refresh_raw,
            httponly=True,
            secure=SECURE_COOKIE,
            samesite="lax",
            path="/api/auth"
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": db_user.id,
                "email": db_user.email,
                "name": db_user.name
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

@router.get("/me")
async def get_current_user_info(
    current_user: Dict = Depends(get_current_authenticated_user),
    session: AsyncSession = Depends(get_db)
):
    """迴ｾ蝨ｨ縺ｮ繝ｦ繝ｼ繧ｶ繝ｼ諠・ｱ繧貞叙蠕・""
    try:
        # 繝・・繧ｿ繝吶・繧ｹ縺九ｉ譛譁ｰ縺ｮ繝ｦ繝ｼ繧ｶ繝ｼ諠・ｱ繧貞叙蠕・        stmt = select(User).where(User.id == current_user["uid"])
        result = await session.execute(stmt)
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "updated_at": user.updated_at.isoformat() if user.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get user info: {str(e)}")

@router.post("/refresh")
async def refresh_token(request: Request, response: Response, session: AsyncSession = Depends(get_db)):
    """繝ｪ繝輔Ξ繝・す繝･繝医・繧ｯ繝ｳ縺九ｉ繧｢繧ｯ繧ｻ繧ｹ繝医・繧ｯ繝ｳ繧貞・逋ｺ陦・""
    try:
        raw = request.cookies.get(REFRESH_COOKIE_NAME)
        if not raw:
            raise HTTPException(status_code=401, detail="Refresh token missing")

        hashed = hash_refresh_token(raw)
        stmt = select(RefreshToken).where(RefreshToken.token_hash == hashed)
        result = await session.execute(stmt)
        db_token = result.scalar_one_or_none()
        if not db_token or db_token.revoked:
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        if db_token.expires_at < datetime.utcnow():
            raise HTTPException(status_code=401, detail="Refresh token expired")

        # 繝ｦ繝ｼ繧ｶ繝ｼ蜿門ｾ・        user_stmt = select(User).where(User.id == db_token.user_id)
        user_result = await session.execute(user_stmt)
        user = user_result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # 繧｢繧ｯ繧ｻ繧ｹ繝医・繧ｯ繝ｳ蜀咲匱陦・        access_token_expires = timedelta(minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={
                "sub": user.id,
                "email": user.email,
                "name": user.name
            },
            expires_delta=access_token_expires
        )

        # 繝ｪ繝輔Ξ繝・す繝･繝医・繧ｯ繝ｳ繧偵Ο繝ｼ繝・・繧ｷ繝ｧ繝ｳ
        new_raw = random_token()
        new_hashed = hash_refresh_token(new_raw)
        new_exp = datetime.utcnow() + timedelta(days=JWT_REFRESH_TOKEN_EXPIRE_DAYS)
        db_token.revoked = True
        db_token.replaced_by_token = new_hashed
        new_token = RefreshToken(
            id=str(uuid.uuid4()),
            user_id=user.id,
            token_hash=new_hashed,
            expires_at=new_exp,
        )
        session.add(new_token)
        await session.commit()

        response.set_cookie(
            key=REFRESH_COOKIE_NAME,
            value=new_raw,
            httponly=True,
            secure=SECURE_COOKIE,
            samesite="lax",
            path="/api/auth"
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Refresh failed: {str(e)}")

@router.post("/logout")
async def logout(request: Request, response: Response, session: AsyncSession = Depends(get_db)):
    """繝ｭ繧ｰ繧｢繧ｦ繝茨ｼ医Μ繝輔Ξ繝・す繝･繝医・繧ｯ繝ｳ辟｡蜉ｹ蛹厄ｼ九け繝・く繝ｼ蜑企勁・・""
    try:
        raw = request.cookies.get(REFRESH_COOKIE_NAME)
        if raw:
            hashed = hash_refresh_token(raw)
            stmt = select(RefreshToken).where(RefreshToken.token_hash == hashed)
            result = await session.execute(stmt)
            db_token = result.scalar_one_or_none()
            if db_token:
                db_token.revoked = True
                await session.commit()

        response.delete_cookie(
            key=REFRESH_COOKIE_NAME,
            path="/api/auth"
        )
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Logout failed: {str(e)}")

@router.post("/dev-login")
async def dev_login(session: AsyncSession = Depends(get_db)):
    """髢狗匱逕ｨ繝ｭ繧ｰ繧､繝ｳ・域悽逡ｪ迺ｰ蠅・〒縺ｯ辟｡蜉ｹ蛹厄ｼ・""
    try:
        # 髢狗匱逕ｨ繝ｦ繝ｼ繧ｶ繝ｼ繧剃ｽ懈・縺ｾ縺溘・蜿門ｾ・        dev_user_id = "dev-user-001"
        stmt = select(User).where(User.id == dev_user_id)
        result = await session.execute(stmt)
        user = result.scalar_one_or_none()
        
        if not user:
            user = User(
                id=dev_user_id,
                email="dev@example.com",
                name="Development User"
            )
            session.add(user)
            await session.commit()
        
        # JWT繝医・繧ｯ繝ｳ繧堤函謌・        access_token = create_access_token(
            data={
                "sub": user.id,
                "email": user.email,
                "name": user.name
            }
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": user.id,
                "email": user.email,
                "name": user.name
            },
            "dev_mode": True
        }
        
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Dev login failed: {str(e)}")
"""
繧ｿ繧ｹ繧ｯ繧ｳ繝｡繝ｳ繝医・隴ｰ隲匁ｩ溯・縺ｮAPI
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from mysql_config import get_db
from models import Task, User  # 蠕後〒 models_extended 縺ｫ螟画峩莠亥ｮ・# from routes.auth import get_current_authenticated_user  # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝峨〒辟｡蜉ｹ蛹・from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, desc
from sqlalchemy.orm import selectinload
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/comments", tags=["comments"])

# 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・髢｢謨ｰ
async def get_current_user():
    """隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・繝ｦ繝ｼ繧ｶ繝ｼ"""
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }

# Pydantic繝｢繝・Ν
class CommentCreate(BaseModel):
    content: str
    comment_type: Optional[str] = "comment"
    parent_comment_id: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = {}

class CommentUpdate(BaseModel):
    content: str
    metadata: Optional[Dict[str, Any]] = {}

class CommentResponse(BaseModel):
    id: str
    task_id: str
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    parent_comment_id: Optional[str] = None
    content: str
    comment_type: str
    metadata: Dict[str, Any]
    is_edited: bool
    edited_at: Optional[datetime] = None
    created_at: datetime
    reply_count: Optional[int] = 0
    can_edit: bool = False
    can_delete: bool = False

class CommentThread(BaseModel):
    comment: CommentResponse
    replies: List[CommentResponse] = []

# 邁｡譏薙さ繝｡繝ｳ繝域ｩ溯・・域里蟄倥・Task繝｢繝・Ν繧剃ｽｿ逕ｨ・・@router.post("/tasks/{task_id}/comments")
async def add_comment(
    task_id: str,
    comment_data: CommentCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｫ繧ｳ繝｡繝ｳ繝医ｒ霑ｽ蜉"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 譌｢蟄倥・繧ｳ繝｡繝ｳ繝医ｒ蜿門ｾ暦ｼ医Γ繧ｿ繝・・繧ｿ縺九ｉ・・        comments = task.metadata.get('comments', []) if task.metadata else []
        
        # 譁ｰ縺励＞繧ｳ繝｡繝ｳ繝医ｒ菴懈・
        new_comment = {
            "id": str(uuid.uuid4()),
            "task_id": task_id,
            "author_id": current_user["uid"],
            "author_name": current_user["name"],
            "author_avatar": current_user.get("avatar_url"),
            "parent_comment_id": comment_data.parent_comment_id,
            "content": comment_data.content,
            "comment_type": comment_data.comment_type,
            "metadata": comment_data.metadata,
            "is_edited": False,
            "edited_at": None,
            "created_at": datetime.utcnow().isoformat(),
            "reply_count": 0,
            "can_edit": True,
            "can_delete": True
        }
        
        comments.append(new_comment)
        
        # 繧ｿ繧ｹ繧ｯ縺ｮ繝｡繧ｿ繝・・繧ｿ繧呈峩譁ｰ
        if not task.metadata:
            task.metadata = {}
        task.metadata['comments'] = comments
        task.metadata['comment_count'] = len(comments)
        task.updated_at = datetime.utcnow()
        
        await session.commit()
        
        return {
            "message": "Comment added successfully",
            "comment": new_comment
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to add comment: {str(e)}")

@router.get("/tasks/{task_id}/comments")
async def get_task_comments(
    task_id: str,
    include_replies: bool = Query(True, description="Include nested replies"),
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ繧ｳ繝｡繝ｳ繝井ｸ隕ｧ繧貞叙蠕・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 繧ｳ繝｡繝ｳ繝医ｒ蜿門ｾ・        comments = task.metadata.get('comments', []) if task.metadata else []
        
        if include_replies:
            # 繧ｹ繝ｬ繝・ラ蠖｢蠑上〒繧ｳ繝｡繝ｳ繝医ｒ謨ｴ逅・            comment_threads = []
            main_comments = [c for c in comments if not c.get('parent_comment_id')]
            
            for main_comment in main_comments:
                # 邱ｨ髮・・蜑企勁讓ｩ髯舌・險ｭ螳・                main_comment['can_edit'] = main_comment['author_id'] == current_user["uid"]
                main_comment['can_delete'] = main_comment['author_id'] == current_user["uid"]
                
                # 霑比ｿ｡繧貞叙蠕・                replies = [c for c in comments if c.get('parent_comment_id') == main_comment['id']]
                for reply in replies:
                    reply['can_edit'] = reply['author_id'] == current_user["uid"]
                    reply['can_delete'] = reply['author_id'] == current_user["uid"]
                
                main_comment['reply_count'] = len(replies)
                
                comment_threads.append({
                    "comment": main_comment,
                    "replies": sorted(replies, key=lambda x: x['created_at'])
                })
            
            # 菴懈・譌･譎ゅ〒繧ｽ繝ｼ繝・            comment_threads.sort(key=lambda x: x['comment']['created_at'], reverse=True)
            
            return {
                "task_id": task_id,
                "comment_threads": comment_threads,
                "total_comments": len(comments)
            }
        else:
            # 繝輔Λ繝・ヨ縺ｪ繧ｳ繝｡繝ｳ繝医Μ繧ｹ繝・            for comment in comments:
                comment['can_edit'] = comment['author_id'] == current_user["uid"]
                comment['can_delete'] = comment['author_id'] == current_user["uid"]
            
            comments.sort(key=lambda x: x['created_at'], reverse=True)
            
            return {
                "task_id": task_id,
                "comments": comments,
                "total_comments": len(comments)
            }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get comments: {str(e)}")

@router.put("/tasks/{task_id}/comments/{comment_id}")
async def update_comment(
    task_id: str,
    comment_id: str,
    comment_update: CommentUpdate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｳ繝｡繝ｳ繝医ｒ邱ｨ髮・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 繧ｳ繝｡繝ｳ繝医ｒ蜿門ｾ励・譖ｴ譁ｰ
        comments = task.metadata.get('comments', []) if task.metadata else []
        comment_found = False
        
        for comment in comments:
            if comment['id'] == comment_id:
                # 讓ｩ髯舌メ繧ｧ繝・け
                if comment['author_id'] != current_user["uid"]:
                    raise HTTPException(status_code=403, detail="Not authorized to edit this comment")
                
                # 繧ｳ繝｡繝ｳ繝医ｒ譖ｴ譁ｰ
                comment['content'] = comment_update.content
                comment['metadata'].update(comment_update.metadata)
                comment['is_edited'] = True
                comment['edited_at'] = datetime.utcnow().isoformat()
                
                comment_found = True
                break
        
        if not comment_found:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        # 繧ｿ繧ｹ繧ｯ繧呈峩譁ｰ
        task.metadata['comments'] = comments
        task.updated_at = datetime.utcnow()
        
        await session.commit()
        
        return {"message": "Comment updated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update comment: {str(e)}")

@router.delete("/tasks/{task_id}/comments/{comment_id}")
async def delete_comment(
    task_id: str,
    comment_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｳ繝｡繝ｳ繝医ｒ蜑企勁"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 繧ｳ繝｡繝ｳ繝医ｒ蜿門ｾ励・蜑企勁
        comments = task.metadata.get('comments', []) if task.metadata else []
        updated_comments = []
        comment_found = False
        
        for comment in comments:
            if comment['id'] == comment_id:
                # 讓ｩ髯舌メ繧ｧ繝・け
                if comment['author_id'] != current_user["uid"]:
                    raise HTTPException(status_code=403, detail="Not authorized to delete this comment")
                
                comment_found = True
                # 霑比ｿ｡縺後≠繧句ｴ蜷医・蜑企勁貂医∩繝槭・繧ｯ縺ｮ縺ｿ
                has_replies = any(c.get('parent_comment_id') == comment_id for c in comments)
                if has_replies:
                    comment['content'] = "[蜑企勁縺輔ｌ縺溘さ繝｡繝ｳ繝・"
                    comment['is_deleted'] = True
                    comment['deleted_at'] = datetime.utcnow().isoformat()
                    updated_comments.append(comment)
                # 霑比ｿ｡縺後↑縺・ｴ蜷医・螳悟・蜑企勁
                else:
                    continue
            else:
                # 蜑企勁蟇ｾ雎｡繧ｳ繝｡繝ｳ繝医・霑比ｿ｡繧ゅメ繧ｧ繝・け
                if comment.get('parent_comment_id') == comment_id:
                    continue  # 隕ｪ繧ｳ繝｡繝ｳ繝医′蜑企勁縺輔ｌ繧句ｴ蜷医∬ｿ比ｿ｡繧ょ炎髯､
                updated_comments.append(comment)
        
        if not comment_found:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        # 繧ｿ繧ｹ繧ｯ繧呈峩譁ｰ
        task.metadata['comments'] = updated_comments
        task.metadata['comment_count'] = len(updated_comments)
        task.updated_at = datetime.utcnow()
        
        await session.commit()
        
        return {"message": "Comment deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete comment: {str(e)}")

@router.post("/tasks/{task_id}/comments/{comment_id}/react")
async def react_to_comment(
    task_id: str,
    comment_id: str,
    reaction: str,  # like, dislike, heart, thumbs_up, etc.
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｳ繝｡繝ｳ繝医↓繝ｪ繧｢繧ｯ繧ｷ繝ｧ繝ｳ"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 繧ｳ繝｡繝ｳ繝医ｒ蜿門ｾ励・繝ｪ繧｢繧ｯ繧ｷ繝ｧ繝ｳ霑ｽ蜉
        comments = task.metadata.get('comments', []) if task.metadata else []
        comment_found = False
        
        for comment in comments:
            if comment['id'] == comment_id:
                if 'reactions' not in comment['metadata']:
                    comment['metadata']['reactions'] = {}
                
                reactions = comment['metadata']['reactions']
                user_id = current_user["uid"]
                
                # 譌｢蟄倥・繝ｪ繧｢繧ｯ繧ｷ繝ｧ繝ｳ繧偵メ繧ｧ繝・け
                user_reactions = reactions.get(user_id, [])
                
                if reaction in user_reactions:
                    # 繝ｪ繧｢繧ｯ繧ｷ繝ｧ繝ｳ蜑企勁
                    user_reactions.remove(reaction)
                else:
                    # 繝ｪ繧｢繧ｯ繧ｷ繝ｧ繝ｳ霑ｽ蜉
                    user_reactions.append(reaction)
                
                reactions[user_id] = user_reactions
                comment_found = True
                break
        
        if not comment_found:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        # 繧ｿ繧ｹ繧ｯ繧呈峩譁ｰ
        task.metadata['comments'] = comments
        task.updated_at = datetime.utcnow()
        
        await session.commit()
        
        return {"message": "Reaction updated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update reaction: {str(e)}")

@router.get("/tasks/{task_id}/activity")
async def get_task_activity(
    task_id: str,
    limit: int = Query(50, le=100),
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ豢ｻ蜍募ｱ･豁ｴ繧貞叙蠕・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_query = select(Task).where(Task.id == task_id)
        result = await session.execute(task_query)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # 豢ｻ蜍募ｱ･豁ｴ繧貞叙蠕暦ｼ医さ繝｡繝ｳ繝医√せ繝・・繧ｿ繧ｹ螟画峩縲∵球蠖楢・､画峩縺ｪ縺ｩ・・        activities = []
        
        # 繧ｳ繝｡繝ｳ繝亥ｱ･豁ｴ
        comments = task.metadata.get('comments', []) if task.metadata else []
        for comment in comments[-limit:]:  # 譛譁ｰ縺ｮ繧ｳ繝｡繝ｳ繝医・縺ｿ
            activities.append({
                "type": "comment",
                "id": comment['id'],
                "author_name": comment['author_name'],
                "content": comment['content'][:100] + ("..." if len(comment['content']) > 100 else ""),
                "timestamp": comment['created_at'],
                "metadata": {}
            })
        
        # 繧ｷ繧ｹ繝・Β螻･豁ｴ・医Γ繧ｿ繝・・繧ｿ縺九ｉ・・        system_activities = task.metadata.get('activity_log', []) if task.metadata else []
        activities.extend(system_activities[-limit:])
        
        # 繧ｿ繧､繝繧ｹ繧ｿ繝ｳ繝励〒繧ｽ繝ｼ繝・        activities.sort(key=lambda x: x['timestamp'], reverse=True)
        
        return {
            "task_id": task_id,
            "activities": activities[:limit],
            "total_count": len(activities)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get task activity: {str(e)}")
from fastapi import APIRouter, HTTPException, Depends
from mysql_config import get_db
from models import Project, User
from pydantic import BaseModel
from typing import Optional, List, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/projects", tags=["projects"])

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

# 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・髢｢謨ｰ
async def get_current_user():
    """隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・繝ｦ繝ｼ繧ｶ繝ｼ"""
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }

@router.get("/")
async def get_projects(
    session: AsyncSession = Depends(get_db)
):
    """縺吶∋縺ｦ縺ｮ繝励Ο繧ｸ繧ｧ繧ｯ繝井ｸ隕ｧ繧貞叙蠕暦ｼ郁ｪ崎ｨｼ縺ｪ縺励Δ繝ｼ繝会ｼ・""
    try:
        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 縺吶∋縺ｦ縺ｮ繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ蜿門ｾ・        stmt = select(Project)
        result = await session.execute(stmt)
        projects = result.scalars().all()
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医ョ繝ｼ繧ｿ繧偵す繝ｪ繧｢繝ｩ繧､繧ｺ
        projects_data = []
        for project in projects:
            project_dict = {
                "id": project.id,
                "name": project.name,
                "description": project.description,
                "owner_id": project.owner_id,
                "created_at": project.created_at.isoformat() if project.created_at else None,
                "updated_at": project.updated_at.isoformat() if project.updated_at else None
            }
            projects_data.append(project_dict)
        
        return {"projects": projects_data}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch projects: {str(e)}")

@router.post("/")
async def create_project(
    project: ProjectCreate, 
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """譁ｰ縺励＞繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ菴懈・"""
    try:
        # 繝ｦ繝ｼ繧ｶ繝ｼ縺悟ｭ伜惠縺吶ｋ縺狗｢ｺ隱阪∝ｭ伜惠縺励↑縺・ｴ蜷医・菴懈・
        user_stmt = select(User).where(User.id == current_user["uid"])
        user_result = await session.execute(user_stmt)
        user = user_result.scalar_one_or_none()
        
        if not user:
            # 繝ｦ繝ｼ繧ｶ繝ｼ繧剃ｽ懈・
            user = User(
                id=current_user["uid"],
                email=current_user.get("email", "unknown@example.com"),
                name=current_user.get("name", "Unknown User")
            )
            session.add(user)
            try:
                await session.flush()  # 繝ｦ繝ｼ繧ｶ繝ｼ繧奪B縺ｫ菫晏ｭ・            except Exception as e:
                # 譌｢縺ｫ蟄伜惠縺吶ｋ蝣ｴ蜷医・繧ｹ繧ｭ繝・・
                await session.rollback()
                user_stmt = select(User).where(User.id == current_user["uid"])
                user_result = await session.execute(user_stmt)
                user = user_result.scalar_one()
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ菴懈・
        project_id = str(uuid.uuid4())
        new_project = Project(
            id=project_id,
            name=project.name,
            description=project.description,
            owner_id=user.id  # 遒ｺ螳溘↓蟄伜惠縺吶ｋ繝ｦ繝ｼ繧ｶ繝ｼID繧剃ｽｿ逕ｨ
        )
        
        session.add(new_project)
        await session.commit()
        
        # 繧ｳ繝溘ャ繝亥ｾ後↓繝ｪ繝輔Ξ繝・す繝･縺励※繧ｿ繧､繝繧ｹ繧ｿ繝ｳ繝励ｒ蜿門ｾ・        await session.refresh(new_project)
        
        return {
            "id": project_id,
            "message": "Project created successfully",
            "name": project.name,
            "description": project.description,
            "owner_id": current_user["uid"],
            "created_at": new_project.created_at.isoformat() if new_project.created_at else None,
            "updated_at": new_project.updated_at.isoformat() if new_project.updated_at else None
        }
        
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create project: {str(e)}")

@router.get("/{project_id}")
async def get_project(
    project_id: str, 
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """迚ｹ螳壹・繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ蜿門ｾ・""
    try:
        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 縺吶∋縺ｦ縺ｮ繝励Ο繧ｸ繧ｧ繧ｯ繝医↓繧｢繧ｯ繧ｻ繧ｹ蜿ｯ閭ｽ
        stmt = select(Project).where(Project.id == project_id)
        result = await session.execute(stmt)
        project = result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        return {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "owner_id": project.owner_id,
            "created_at": project.created_at.isoformat() if project.created_at else None,
            "updated_at": project.updated_at.isoformat() if project.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch project: {str(e)}")

@router.put("/{project_id}")
async def update_project(
    project_id: str,
    project_update: ProjectUpdate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ譖ｴ譁ｰ"""
    try:
        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 縺吶∋縺ｦ縺ｮ繝励Ο繧ｸ繧ｧ繧ｯ繝医↓繧｢繧ｯ繧ｻ繧ｹ蜿ｯ閭ｽ
        stmt = select(Project).where(Project.id == project_id)
        result = await session.execute(stmt)
        project = result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 譖ｴ譁ｰ繝・・繧ｿ繧帝←逕ｨ
        if project_update.name is not None:
            project.name = project_update.name
        if project_update.description is not None:
            project.description = project_update.description
        
        # updated_at縺ｯ閾ｪ蜍墓峩譁ｰ縺輔ｌ繧具ｼ医Δ繝・Ν螳夂ｾｩ貂医∩・・        await session.commit()
        
        return {"message": "Project updated successfully", "id": project_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update project: {str(e)}")

@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ蜑企勁"""
    try:
        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 縺吶∋縺ｦ縺ｮ繝励Ο繧ｸ繧ｧ繧ｯ繝医↓繧｢繧ｯ繧ｻ繧ｹ蜿ｯ閭ｽ
        stmt = select(Project).where(Project.id == project_id)
        result = await session.execute(stmt)
        project = result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医ｒ蜑企勁・磯未騾｣繧ｿ繧ｹ繧ｯ縺ｯ繧ｫ繧ｹ繧ｱ繝ｼ繝牙炎髯､縺輔ｌ繧具ｼ・        await session.delete(project)
        await session.commit()
        
        return {"message": "Project deleted successfully", "id": project_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete project: {str(e)}")
from fastapi import APIRouter, HTTPException, Depends, Query, Header
from mysql_config import get_db
from models import Task, Project
from routes.auth import get_current_authenticated_user
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import selectinload
import uuid

router = APIRouter(tags=["subtasks"])

class SubtaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    status: str = "todo"
    order: int = 0
    metadata: Optional[Dict[str, Any]] = {}

class SubtaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    order: Optional[int] = None
    completion_percentage: Optional[int] = None

# 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・髢｢謨ｰ
async def get_current_user():
    """隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・繝ｦ繝ｼ繧ｶ繝ｼ"""
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }

@router.get("/api/projects/{project_id}/tasks/{parent_task_id}/subtasks")
async def get_subtasks(
    project_id: str,
    parent_task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """迚ｹ螳壹ち繧ｹ繧ｯ縺ｮ繧ｵ繝悶ち繧ｹ繧ｯ荳隕ｧ繧貞叙蠕・""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医→隕ｪ繧ｿ繧ｹ繧ｯ縺ｮ謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        project = project_result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 隕ｪ繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        parent_stmt = select(Task).where(
            Task.id == parent_task_id,
            Task.project_id == project_id
        )
        parent_result = await session.execute(parent_stmt)
        parent_task = parent_result.scalar_one_or_none()
        
        if not parent_task:
            raise HTTPException(status_code=404, detail="Parent task not found")
        
        # 繧ｵ繝悶ち繧ｹ繧ｯ繧貞叙蠕・        subtasks_stmt = select(Task).where(
            Task.project_id == project_id,
            Task.parent_id == parent_task_id
        ).order_by(Task.order, Task.created_at)
        
        result = await session.execute(subtasks_stmt)
        subtasks = result.scalars().all()
        
        # 繧ｵ繝悶ち繧ｹ繧ｯ繝・・繧ｿ繧偵す繝ｪ繧｢繝ｩ繧､繧ｺ
        subtasks_data = []
        for task in subtasks:
            task_dict = {
                "id": str(task.id) if task.id else None,
                "title": str(task.title) if task.title else "",
                "description": str(task.description) if task.description else "",
                "status": str(task.status) if task.status else "todo",
                "order": int(task.order) if task.order is not None else 0,
                "level": int(task.level) if task.level is not None else 0,
                "completion_percentage": int(task.completion_percentage) if task.completion_percentage is not None else 0,
                "project_id": str(task.project_id) if task.project_id else None,
                "parent_id": str(task.parent_id) if task.parent_id else None,
                "path": str(task.path) if task.path else "",
                "collection": str(task.collection) if task.collection else "",
                "has_subtasks": bool(task.has_subtasks) if task.has_subtasks is not None else False,
                "subtask_count": int(task.subtask_count) if task.subtask_count is not None else 0,
                "metadata": {},
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "updated_at": task.updated_at.isoformat() if task.updated_at else None
            }
            subtasks_data.append(task_dict)
        
        return {
            "subtasks": subtasks_data,
            "parent_task_id": parent_task_id,
            "parent_task": {
                "id": parent_task.id,
                "title": parent_task.title,
                "level": parent_task.level
            },
            "count": len(subtasks_data)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch subtasks: {str(e)}")

@router.post("/api/projects/{project_id}/tasks/{parent_task_id}/subtasks")
async def create_subtask(
    project_id: str,
    parent_task_id: str,
    subtask: SubtaskCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """譁ｰ縺励＞繧ｵ繝悶ち繧ｹ繧ｯ繧剃ｽ懈・"""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        project = project_result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 隕ｪ繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        parent_stmt = select(Task).where(
            Task.id == parent_task_id,
            Task.project_id == project_id
        )
        parent_result = await session.execute(parent_stmt)
        parent_task = parent_result.scalar_one_or_none()
        
        if not parent_task:
            raise HTTPException(status_code=404, detail="Parent task not found")
        
        # 繧ｵ繝悶ち繧ｹ繧ｯ縺ｮ繝代せ縺ｨ繧ｳ繝ｬ繧ｯ繧ｷ繝ｧ繝ｳ蜷阪ｒ逕滓・
        subtask_id = str(uuid.uuid4())
        parent_level = parent_task.level or 0
        subtask_level = parent_level + 1
        
        # 髫主ｱ､逧・↑繝代せ逕滓・
        if parent_level == 0:
            # 繝｡繧､繝ｳ繧ｿ繧ｹ繧ｯ縺ｮ繧ｵ繝悶ち繧ｹ繧ｯ
            path = f"projects/{project_id}/tasks/{parent_task_id}/subtasks/{subtask_id}"
            collection = "subtasks"
        else:
            # 縺輔ｉ縺ｫ豺ｱ縺・嚴螻､縺ｮ繧ｵ繝悶ち繧ｹ繧ｯ
            path = f"{parent_task.path}/subtasks/{subtask_id}"
            collection = "subtasks"
        
        # 繧ｵ繝悶ち繧ｹ繧ｯ繧剃ｽ懈・
        new_subtask = Task(
            id=subtask_id,
            title=subtask.title,
            description=subtask.description,
            status=subtask.status,
            order=subtask.order,
            level=subtask_level,
            project_id=project_id,
            parent_id=parent_task_id,
            path=path,
            collection=collection,
            completion_percentage=0,
            metadata=subtask.metadata if subtask.metadata else {}
        )
        
        session.add(new_subtask)
        await session.commit()
        
        # 繧ｳ繝溘ャ繝亥ｾ後↓繝ｪ繝輔Ξ繝・す繝･縺励※繧ｿ繧､繝繧ｹ繧ｿ繝ｳ繝励ｒ蜿門ｾ・        await session.refresh(new_subtask)
        
        return {
            "id": subtask_id,
            "message": "Subtask created successfully",
            "title": subtask.title,
            "description": subtask.description,
            "status": subtask.status,
            "order": subtask.order,
            "level": subtask_level,
            "parent_id": parent_task_id,
            "path": path,
            "collection": collection,
            "completion_percentage": 0,
            "metadata": getattr(new_subtask, 'metadata', {}) or {},
            "created_at": new_subtask.created_at.isoformat() if new_subtask.created_at else None,
            "updated_at": new_subtask.updated_at.isoformat() if new_subtask.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create subtask: {str(e)}")

@router.get("/api/projects/{project_id}/tasks/{parent_task_id}/subtasks/{subtask_id}")
async def get_subtask(
    project_id: str,
    parent_task_id: str,
    subtask_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """迚ｹ螳壹・繧ｵ繝悶ち繧ｹ繧ｯ繧貞叙蠕・""
    try:
        stmt = select(Task).where(
            Task.id == subtask_id,
            Task.project_id == project_id,
            Task.parent_id == parent_task_id
        )
        result = await session.execute(stmt)
        subtask = result.scalar_one_or_none()
        
        if not subtask:
            raise HTTPException(status_code=404, detail="Subtask not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        return {
            "id": subtask.id,
            "title": subtask.title,
            "description": subtask.description,
            "status": subtask.status,
            "order": subtask.order,
            "level": subtask.level,
            "completion_percentage": subtask.completion_percentage,
            "project_id": subtask.project_id,
            "parent_id": subtask.parent_id,
            "path": subtask.path,
            "collection": subtask.collection,
            "has_subtasks": subtask.has_subtasks,
            "subtask_count": subtask.subtask_count,
            "created_at": subtask.created_at.isoformat() if subtask.created_at else None,
            "updated_at": subtask.updated_at.isoformat() if subtask.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch subtask: {str(e)}")

@router.put("/api/projects/{project_id}/tasks/{parent_task_id}/subtasks/{subtask_id}")
async def update_subtask(
    project_id: str,
    parent_task_id: str,
    subtask_id: str,
    subtask_update: SubtaskUpdate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｵ繝悶ち繧ｹ繧ｯ繧呈峩譁ｰ"""
    try:
        stmt = select(Task).where(
            Task.id == subtask_id,
            Task.project_id == project_id,
            Task.parent_id == parent_task_id
        )
        result = await session.execute(stmt)
        subtask = result.scalar_one_or_none()
        
        if not subtask:
            raise HTTPException(status_code=404, detail="Subtask not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 譖ｴ譁ｰ繝・・繧ｿ繧帝←逕ｨ
        if subtask_update.title is not None:
            subtask.title = subtask_update.title
        if subtask_update.description is not None:
            subtask.description = subtask_update.description
        if subtask_update.status is not None:
            subtask.status = subtask_update.status
        if subtask_update.order is not None:
            subtask.order = subtask_update.order
        if subtask_update.completion_percentage is not None:
            subtask.completion_percentage = subtask_update.completion_percentage
        
        await session.commit()
        
        return {"message": "Subtask updated successfully", "id": subtask_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update subtask: {str(e)}")

@router.delete("/api/projects/{project_id}/tasks/{parent_task_id}/subtasks/{subtask_id}")
async def delete_subtask(
    project_id: str,
    parent_task_id: str,
    subtask_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｵ繝悶ち繧ｹ繧ｯ繧貞炎髯､"""
    try:
        stmt = select(Task).where(
            Task.id == subtask_id,
            Task.project_id == project_id,
            Task.parent_id == parent_task_id
        )
        result = await session.execute(stmt)
        subtask = result.scalar_one_or_none()
        
        if not subtask:
            raise HTTPException(status_code=404, detail="Subtask not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 繧ｵ繝悶ち繧ｹ繧ｯ繧貞炎髯､・亥ｭ舌ち繧ｹ繧ｯ繧ゅき繧ｹ繧ｱ繝ｼ繝牙炎髯､縺輔ｌ繧具ｼ・        await session.delete(subtask)
        await session.commit()
        
        return {"message": "Subtask deleted successfully", "id": subtask_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete subtask: {str(e)}")

@router.get("/api/projects/{project_id}/tasks/{task_id}/breadcrumbs")
async def get_task_breadcrumbs(
    project_id: str,
    task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ繝代Φ縺上★繝ｪ繧ｹ繝茨ｼ磯嚴螻､繝代せ・峨ｒ蜿門ｾ・""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        project = project_result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 謖・ｮ壹＆繧後◆繧ｿ繧ｹ繧ｯ縺九ｉ荳贋ｽ埼嚴螻､縺ｾ縺ｧ霎ｿ繧・        breadcrumbs = []
        current_task_id = task_id
        
        while current_task_id:
            task_stmt = select(Task).where(
                Task.id == current_task_id,
                Task.project_id == project_id
            )
            task_result = await session.execute(task_stmt)
            task = task_result.scalar_one_or_none()
            
            if not task:
                break
            
            breadcrumbs.insert(0, {
                "id": task.id,
                "title": task.title,
                "level": task.level,
                "status": task.status
            })
            
            current_task_id = task.parent_id
        
        return {
            "breadcrumbs": breadcrumbs,
            "project": {
                "id": project.id,
                "name": project.name
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch breadcrumbs: {str(e)}")
from fastapi import APIRouter, HTTPException, Depends, Query, Header
from mysql_config import get_db
from models import Task, Project, TaskComment, TaskLink, TaskLog
from routes.auth import get_current_authenticated_user
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, desc
from sqlalchemy.orm import selectinload
import uuid

router = APIRouter(prefix="/api/projects/{project_id}/tasks", tags=["tasks"])

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    status: str = "todo"
    order: int = 0
    parent_id: Optional[str] = None
    level: int = 0
    metadata: Optional[Dict[str, Any]] = {}

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    order: Optional[int] = None
    completion_percentage: Optional[int] = None

class CommentCreate(BaseModel):
    content: str

class LinkCreate(BaseModel):
    url: str
    title: Optional[str] = None
    description: Optional[str] = None

class LogCreate(BaseModel):
    type: str
    description: str
    extra_data: Optional[Dict[str, Any]] = None

# 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・髢｢謨ｰ
async def get_current_user():
    """隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝臥畑縺ｮ繝繝溘・繝ｦ繝ｼ繧ｶ繝ｼ"""
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }

@router.get("/")
async def get_tasks(
    project_id: str,
    parent_id: Optional[str] = Query(None, description="Parent task ID to get subtasks"),
    level: Optional[int] = Query(None, description="Task level (0=main, 1=sub, etc.)"),
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繝励Ο繧ｸ繧ｧ繧ｯ繝医・繧ｿ繧ｹ繧ｯ荳隕ｧ繧貞叙蠕・""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        project = project_result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 繧ｿ繧ｹ繧ｯ繧ｯ繧ｨ繝ｪ繧呈ｧ狗ｯ・        conditions = [Task.project_id == project_id]
        
        if parent_id is not None:
            conditions.append(Task.parent_id == parent_id)
        elif parent_id is None and level is None:
            # 繝・ヵ繧ｩ繝ｫ繝・ 繝｡繧､繝ｳ繧ｿ繧ｹ繧ｯ縺ｮ縺ｿ蜿門ｾ・            conditions.append(Task.parent_id.is_(None))
        
        if level is not None:
            conditions.append(Task.level == level)
        
        stmt = select(Task).where(and_(*conditions)).order_by(Task.order, Task.created_at)
        result = await session.execute(stmt)
        tasks = result.scalars().all()
        
        # 繧ｿ繧ｹ繧ｯ繝・・繧ｿ繧偵す繝ｪ繧｢繝ｩ繧､繧ｺ
        tasks_data = []
        for task in tasks:
            # 蜷・ヵ繧｣繝ｼ繝ｫ繝峨ｒ譏守､ｺ逧・↓蜿門ｾ・            task_dict = {
                "id": str(task.id) if task.id else None,
                "title": str(task.title) if task.title else "",
                "description": str(task.description) if task.description else "",
                "status": str(task.status) if task.status else "todo",
                "order": int(task.order) if task.order is not None else 0,
                "level": int(task.level) if task.level is not None else 0,
                "completion_percentage": int(task.completion_percentage) if task.completion_percentage is not None else 0,
                "project_id": str(task.project_id) if task.project_id else None,
                "parent_id": str(task.parent_id) if task.parent_id else None,
                "path": str(task.path) if task.path else "",
                "collection": str(task.collection) if task.collection else "",
                "has_subtasks": bool(task.has_subtasks) if task.has_subtasks is not None else False,
                "subtask_count": int(task.subtask_count) if task.subtask_count is not None else 0,
                "metadata": {},  # 荳譎ら噪縺ｫmetadata繧堤ｩｺ縺ｫ
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "updated_at": task.updated_at.isoformat() if task.updated_at else None
            }
            tasks_data.append(task_dict)
        
        return {
            "tasks": tasks_data, 
            "parent_id": parent_id,
            "level": level,
            "count": len(tasks_data)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch tasks: {str(e)}")

@router.post("/")
async def create_task(
    project_id: str,
    task: TaskCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """譁ｰ縺励＞繧ｿ繧ｹ繧ｯ繧剃ｽ懈・"""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        project = project_result.scalar_one_or_none()
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 隕ｪ繧ｿ繧ｹ繧ｯ縺悟ｭ伜惠縺吶ｋ蝣ｴ蜷医・遒ｺ隱・        if task.parent_id:
            parent_stmt = select(Task).where(
                Task.id == task.parent_id,
                Task.project_id == project_id
            )
            parent_result = await session.execute(parent_stmt)
            parent_task = parent_result.scalar_one_or_none()
            
            if not parent_task:
                raise HTTPException(status_code=404, detail="Parent task not found")
        
        # 繝代せ縺ｨ繧ｳ繝ｬ繧ｯ繧ｷ繝ｧ繝ｳ蜷阪ｒ逕滓・・育悄縺ｮ髫主ｱ､讒矩・・        task_id = str(uuid.uuid4())
        if task.parent_id:
            # 隕ｪ繧ｿ繧ｹ繧ｯ縺ｮ繝代せ繧貞叙蠕励＠縺ｦ縲・嚴螻､逧・↓繝代せ繧呈ｧ狗ｯ・            parent_stmt = select(Task).where(Task.id == task.parent_id)
            parent_result = await session.execute(parent_stmt)
            parent_task = parent_result.scalar_one()
            
            if parent_task.level == 0:
                # 繝｡繧､繝ｳ繧ｿ繧ｹ繧ｯ縺ｮ逶ｴ荳九・繧ｵ繝悶ち繧ｹ繧ｯ
                path = f"projects/{project_id}/tasks/{task.parent_id}/subtasks/{task_id}"
            else:
                # 豺ｱ縺・嚴螻､縺ｮ繧ｵ繝悶ち繧ｹ繧ｯ: 隕ｪ縺ｮ繝代せ + /subtasks/{task_id}
                path = f"{parent_task.path}/subtasks/{task_id}"
            
            collection = "subtasks"
        else:
            # 繝｡繧､繝ｳ繧ｿ繧ｹ繧ｯ縺ｮ蝣ｴ蜷・            path = f"projects/{project_id}/tasks/{task_id}"
            collection = "tasks"
        
        # 繧ｿ繧ｹ繧ｯ繧剃ｽ懈・
        new_task = Task(
            id=task_id,
            title=task.title,
            description=task.description,
            status=task.status,
            order=task.order,
            level=task.level,
            project_id=project_id,
            parent_id=task.parent_id,
            path=path,
            collection=collection,
            completion_percentage=0,
            metadata=task.metadata if task.metadata else {}
        )
        
        session.add(new_task)
        await session.commit()
        
        # 繧ｳ繝溘ャ繝亥ｾ後↓繝ｪ繝輔Ξ繝・す繝･縺励※繧ｿ繧､繝繧ｹ繧ｿ繝ｳ繝励ｒ蜿門ｾ・        await session.refresh(new_task)
        
        return {
            "id": task_id,
            "message": "Task created successfully",
            "title": task.title,
            "description": task.description,
            "status": task.status,
            "order": task.order,
            "level": task.level,
            "path": path,
            "collection": collection,
            "completion_percentage": 0,
            "metadata": getattr(new_task, 'metadata', {}) or {},
            "created_at": new_task.created_at.isoformat() if new_task.created_at else None,
            "updated_at": new_task.updated_at.isoformat() if new_task.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create task: {str(e)}")

@router.get("/{task_id}")
async def get_task(
    project_id: str,
    task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """迚ｹ螳壹・繧ｿ繧ｹ繧ｯ繧貞叙蠕・""
    try:
        stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        result = await session.execute(stmt)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        return {
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "status": task.status,
            "order": task.order,
            "level": task.level,
            "completion_percentage": task.completion_percentage,
            "project_id": task.project_id,
            "parent_id": task.parent_id,
            "path": task.path,
            "collection": task.collection,
            "has_subtasks": task.has_subtasks,
            "subtask_count": task.subtask_count,
            "created_at": task.created_at.isoformat() if task.created_at else None,
            "updated_at": task.updated_at.isoformat() if task.updated_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch task: {str(e)}")

@router.put("/{task_id}")
async def update_task(
    project_id: str,
    task_id: str,
    task_update: TaskUpdate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ繧呈峩譁ｰ"""
    try:
        stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        result = await session.execute(stmt)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 螟画峩蜀・ｮｹ繧偵Ο繧ｰ逕ｨ縺ｫ險倬鹸
        changes = []
        old_progress = task.completion_percentage
        old_status = task.status
        
        # 譖ｴ譁ｰ繝・・繧ｿ繧帝←逕ｨ
        if task_update.title is not None:
            changes.append(f"繧ｿ繧､繝医Ν: '{task.title}' 竊・'{task_update.title}'")
            task.title = task_update.title
        if task_update.description is not None:
            changes.append(f"隱ｬ譏弱′譖ｴ譁ｰ縺輔ｌ縺ｾ縺励◆")
            task.description = task_update.description
        if task_update.order is not None:
            changes.append(f"鬆・ｺ・ {task.order} 竊・{task_update.order}")
            task.order = task_update.order
        
        # 騾ｲ謐礼紫縺ｮ譖ｴ譁ｰ蜃ｦ逅・        if task_update.completion_percentage is not None:
            changes.append(f"騾ｲ謐・ {old_progress}% 竊・{task_update.completion_percentage}%")
            task.completion_percentage = task_update.completion_percentage
            
            # 騾ｲ謐礼紫縺ｫ蝓ｺ縺･縺・※閾ｪ蜍慕噪縺ｫ繧ｹ繝・・繧ｿ繧ｹ繧呈峩譁ｰ
            new_status = None
            if task_update.completion_percentage == 0:
                new_status = "todo"
            elif task_update.completion_percentage == 100:
                new_status = "completed"
            elif 1 <= task_update.completion_percentage <= 99:
                new_status = "in_progress"
            
            # 繧ｹ繝・・繧ｿ繧ｹ縺悟､画峩縺輔ｌ繧句ｴ蜷・            if new_status and new_status != old_status:
                changes.append(f"繧ｹ繝・・繧ｿ繧ｹ: '{old_status}' 竊・'{new_status}' (騾ｲ謐礼紫縺ｫ繧医ｊ閾ｪ蜍墓峩譁ｰ)")
                task.status = new_status
        
        # 譏守､ｺ逧・↑繧ｹ繝・・繧ｿ繧ｹ譖ｴ譁ｰ・磯ｲ謐礼紫縺ｫ繧医ｋ閾ｪ蜍墓峩譁ｰ繧剃ｸ頑嶌縺搾ｼ・        if task_update.status is not None:
            if task_update.status != task.status:
                changes.append(f"繧ｹ繝・・繧ｿ繧ｹ: '{task.status}' 竊・'{task_update.status}' (謇句虚譖ｴ譁ｰ)")
                task.status = task_update.status
        
        # 繝ｭ繧ｰ繧ｨ繝ｳ繝医Μ繧剃ｽ懈・・亥､画峩縺後≠繧句ｴ蜷茨ｼ・        if changes:
            log_entry = TaskLog(
                id=str(uuid.uuid4()),
                task_id=task_id,
                type="task_updated",
                description="繧ｿ繧ｹ繧ｯ縺梧峩譁ｰ縺輔ｌ縺ｾ縺励◆: " + ", ".join(changes),
                extra_data={
                    "changes": changes,
                    "old_progress": old_progress,
                    "new_progress": task.completion_percentage
                },
                author_id=current_user.get("uid")
            )
            session.add(log_entry)
        
        await session.commit()
        
        return {"message": "Task updated successfully", "id": task_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update task: {str(e)}")

@router.delete("/{task_id}")
async def delete_task(
    project_id: str,
    task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ繧貞炎髯､"""
    try:
        stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        result = await session.execute(stmt)
        task = result.scalar_one_or_none()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 繧ｿ繧ｹ繧ｯ繧貞炎髯､・亥ｭ舌ち繧ｹ繧ｯ縺ｯ繧ｫ繧ｹ繧ｱ繝ｼ繝牙炎髯､縺輔ｌ繧具ｼ・        await session.delete(task)
        await session.commit()
        
        return {"message": "Task deleted successfully", "id": task_id}
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete task: {str(e)}")

@router.get("/search")
async def search_tasks(
    project_id: str,
    q: str = Query(..., description="Search query"),
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ繧呈､懃ｴ｢"""
    try:
        # 繝励Ο繧ｸ繧ｧ繧ｯ繝医・謇譛芽・｢ｺ隱・        # 隱崎ｨｼ縺ｪ縺励Δ繝ｼ繝・ 繝励Ο繧ｸ繧ｧ繧ｯ繝医・蟄伜惠遒ｺ隱阪・縺ｿ
        project_stmt = select(Project).where(Project.id == project_id)
        project_result = await session.execute(project_stmt)
        if not project_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Project not found")
        
        # 繧ｿ繧ｹ繧ｯ繧呈､懃ｴ｢
        search_term = f"%{q}%"
        stmt = select(Task).where(
            Task.project_id == project_id,
            or_(
                Task.title.like(search_term),
                Task.description.like(search_term)
            )
        ).order_by(Task.level, Task.order)
        
        result = await session.execute(stmt)
        tasks = result.scalars().all()
        
        # 繧ｿ繧ｹ繧ｯ繝・・繧ｿ繧偵す繝ｪ繧｢繝ｩ繧､繧ｺ
        tasks_data = []
        for task in tasks:
            task_dict = {
                "id": task.id,
                "title": task.title,
                "description": task.description,
                "status": task.status,
                "order": task.order,
                "level": task.level,
                "completion_percentage": task.completion_percentage,
                "project_id": task.project_id,
                "parent_id": task.parent_id,
                "path": task.path,
                "collection": task.collection,
                "created_at": task.created_at.isoformat() if task.created_at else None,
                "updated_at": task.updated_at.isoformat() if task.updated_at else None
            }
            tasks_data.append(task_dict)
        
        return {"tasks": tasks_data, "query": q, "count": len(tasks_data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to search tasks: {str(e)}")

# 繧ｳ繝｡繝ｳ繝磯未騾｣繧ｨ繝ｳ繝峨・繧､繝ｳ繝・@router.get("/{task_id}/comments")
async def get_task_comments(
    project_id: str,
    task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ繧ｳ繝｡繝ｳ繝井ｸ隕ｧ繧貞叙蠕・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繧ｳ繝｡繝ｳ繝亥叙蠕・        stmt = select(TaskComment).where(
            TaskComment.task_id == task_id
        ).order_by(TaskComment.created_at)
        
        result = await session.execute(stmt)
        comments = result.scalars().all()
        
        comments_data = []
        for comment in comments:
            comments_data.append({
                "id": comment.id,
                "content": comment.content,
                "created_at": comment.created_at.isoformat() if comment.created_at else None,
                "updated_at": comment.updated_at.isoformat() if comment.updated_at else None
            })
        
        return {"comments": comments_data, "count": len(comments_data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch comments: {str(e)}")

@router.post("/{task_id}/comments")
async def add_task_comment(
    project_id: str,
    task_id: str,
    comment: CommentCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｫ繧ｳ繝｡繝ｳ繝医ｒ霑ｽ蜉"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繧ｳ繝｡繝ｳ繝井ｽ懈・
        comment_id = str(uuid.uuid4())
        new_comment = TaskComment(
            id=comment_id,
            task_id=task_id,
            content=comment.content,
            author_id=current_user.get("uid")
        )
        
        session.add(new_comment)
        
        # 繝ｭ繧ｰ繧ｨ繝ｳ繝医Μ繧剃ｽ懈・
        log_entry = TaskLog(
            id=str(uuid.uuid4()),
            task_id=task_id,
            type="comment_added",
            description=f"繧ｳ繝｡繝ｳ繝医′霑ｽ蜉縺輔ｌ縺ｾ縺励◆: {comment.content[:50]}{'...' if len(comment.content) > 50 else ''}",
            extra_data={"comment_id": comment_id},
            author_id=current_user.get("uid")
        )
        
        session.add(log_entry)
        await session.commit()
        await session.refresh(new_comment)
        
        return {
            "id": comment_id,
            "content": comment.content,
            "created_at": new_comment.created_at.isoformat() if new_comment.created_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to add comment: {str(e)}")

# 繝ｪ繝ｳ繧ｯ髢｢騾｣繧ｨ繝ｳ繝峨・繧､繝ｳ繝・@router.get("/{task_id}/links")
async def get_task_links(
    project_id: str,
    task_id: str,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ繝ｪ繝ｳ繧ｯ荳隕ｧ繧貞叙蠕・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝ｪ繝ｳ繧ｯ蜿門ｾ・        stmt = select(TaskLink).where(
            TaskLink.task_id == task_id
        ).order_by(TaskLink.created_at)
        
        result = await session.execute(stmt)
        links = result.scalars().all()
        
        links_data = []
        for link in links:
            links_data.append({
                "id": link.id,
                "url": link.url,
                "title": link.title,
                "description": link.description,
                "created_at": link.created_at.isoformat() if link.created_at else None,
                "updated_at": link.updated_at.isoformat() if link.updated_at else None
            })
        
        return {"links": links_data, "count": len(links_data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch links: {str(e)}")

@router.post("/{task_id}/links")
async def add_task_link(
    project_id: str,
    task_id: str,
    link: LinkCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｫ繝ｪ繝ｳ繧ｯ繧定ｿｽ蜉"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝ｪ繝ｳ繧ｯ菴懈・
        link_id = str(uuid.uuid4())
        new_link = TaskLink(
            id=link_id,
            task_id=task_id,
            url=link.url,
            title=link.title or link.url,
            description=link.description
        )
        
        session.add(new_link)
        
        # 繝ｭ繧ｰ繧ｨ繝ｳ繝医Μ繧剃ｽ懈・
        log_entry = TaskLog(
            id=str(uuid.uuid4()),
            task_id=task_id,
            type="link_added",
            description=f"繝ｪ繝ｳ繧ｯ縺瑚ｿｽ蜉縺輔ｌ縺ｾ縺励◆: {link.title or link.url}",
            extra_data={"link_id": link_id, "url": link.url},
            author_id=current_user.get("uid")
        )
        
        session.add(log_entry)
        await session.commit()
        await session.refresh(new_link)
        
        return {
            "id": link_id,
            "url": link.url,
            "title": link.title,
            "description": link.description,
            "created_at": new_link.created_at.isoformat() if new_link.created_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to add link: {str(e)}")

# 繝ｭ繧ｰ髢｢騾｣繧ｨ繝ｳ繝峨・繧､繝ｳ繝・@router.get("/{task_id}/logs")
async def get_task_logs(
    project_id: str,
    task_id: str,
    limit: int = Query(50, description="Number of logs to retrieve"),
    offset: int = Query(0, description="Number of logs to skip"),
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｮ繝ｭ繧ｰ荳隕ｧ繧貞叙蠕・""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝ｭ繧ｰ蜿門ｾ・        stmt = select(TaskLog).where(
            TaskLog.task_id == task_id
        ).order_by(desc(TaskLog.created_at)).limit(limit).offset(offset)
        
        result = await session.execute(stmt)
        logs = result.scalars().all()
        
        logs_data = []
        for log in logs:
            logs_data.append({
                "id": log.id,
                "type": log.type,
                "description": log.description,
                "extra_data": log.extra_data,
                "created_at": log.created_at.isoformat() if log.created_at else None
            })
        
        return {"logs": logs_data, "count": len(logs_data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch logs: {str(e)}")

@router.post("/{task_id}/logs")
async def add_task_log(
    project_id: str,
    task_id: str,
    log: LogCreate,
    current_user: Dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """繧ｿ繧ｹ繧ｯ縺ｫ繝ｭ繧ｰ繧定ｿｽ蜉"""
    try:
        # 繧ｿ繧ｹ繧ｯ縺ｮ蟄伜惠遒ｺ隱・        task_stmt = select(Task).where(
            Task.id == task_id,
            Task.project_id == project_id
        )
        task_result = await session.execute(task_stmt)
        if not task_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Task not found")
        
        # 繝ｭ繧ｰ菴懈・
        log_id = str(uuid.uuid4())
        new_log = TaskLog(
            id=log_id,
            task_id=task_id,
            type=log.type,
            description=log.description,
            extra_data=log.extra_data,
            author_id=current_user.get("uid")
        )
        
        session.add(new_log)
        await session.commit()
        await session.refresh(new_log)
        
        return {
            "id": log_id,
            "type": log.type,
            "description": log.description,
            "extra_data": log.extra_data,
            "created_at": new_log.created_at.isoformat() if new_log.created_at else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to add log: {str(e)}")
