from fastapi import APIRouter, HTTPException, Depends
from backend.mysql_config import get_db
from backend.models import TaskComment, Task, User
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
import uuid

router = APIRouter(prefix="/comments", tags=["comments"])

class CommentCreate(BaseModel):
    content: str
    task_id: str

class CommentUpdate(BaseModel):
    content: Optional[str] = None

# 認証なしモード用のダミー関数
async def get_current_user():
    """認証なしモード用のダミーユーザー"""
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }

@router.get("/")
async def get_comments(session: AsyncSession = Depends(get_db)):
    """すべてのコメント一覧を取得（認証なしモード）"""
    try:
        result = await session.execute(select(TaskComment))
        comments = result.scalars().all()
        return {"comments": [
            {
                "id": c.id,
                "content": c.content,
                "task_id": c.task_id,
                "owner_id": c.owner_id,
                "created_at": c.created_at.isoformat() if c.created_at else None,
                "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            } for c in comments
        ]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch comments: {str(e)}")

@router.post("/")
async def create_comment(
    comment: CommentCreate,
    session: AsyncSession = Depends(get_db)
):
    """新しいコメントを作成"""
    try:
        user_id = "simple-user-001"
        user_result = await session.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if not user:
            user = User(id=user_id, email="user@example.com", name="Simple User")
            session.add(user)
            await session.flush()
        
        comment_id = str(uuid.uuid4())
        new_comment = TaskComment(
            id=comment_id,
            content=comment.content,
            task_id=comment.task_id,
            owner_id=user.id
        )
        session.add(new_comment)
        await session.commit()
        return {
            "id": new_comment.id,
            "content": new_comment.content,
            "task_id": new_comment.task_id,
            "owner_id": new_comment.owner_id,
            "created_at": new_comment.created_at.isoformat() if new_comment.created_at else None,
            "updated_at": new_comment.updated_at.isoformat() if new_comment.updated_at else None
        }
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create comment: {str(e)}")
