from fastapi import APIRouter, HTTPException, Depends
from backend.mysql_config import get_db
from backend.models import Task, Project, User
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
import uuid

router = APIRouter(prefix="/tasks", tags=["tasks"])

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    project_id: str

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

@router.get("/")
async def get_tasks(session: AsyncSession = Depends(get_db)):
    """すべてのタスク一覧を取得（認証なしモード）"""
    try:
        result = await session.execute(select(Task))
        tasks = result.scalars().all()
        return {"tasks": [
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "status": t.status,
                "project_id": t.project_id,
                "owner_id": t.owner_id,
                "created_at": t.created_at.isoformat() if t.created_at else None,
                "updated_at": t.updated_at.isoformat() if t.updated_at else None,
            } for t in tasks
        ]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch tasks: {str(e)}")

@router.post("/")
async def create_task(
    task: TaskCreate,
    session: AsyncSession = Depends(get_db)
):
    """新しいタスクを作成"""
    try:
        user_id = "simple-user-001"
        user_result = await session.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if not user:
            user = User(id=user_id, email="user@example.com", name="Simple User")
            session.add(user)
            await session.flush()
        
        task_id = str(uuid.uuid4())
        new_task = Task(
            id=task_id,
            title=task.title,
            description=task.description,
            project_id=task.project_id,
            owner_id=user.id,
            status="pending"
        )
        session.add(new_task)
        await session.commit()
        return {
            "id": new_task.id,
            "title": new_task.title,
            "description": new_task.description,
            "status": new_task.status,
            "project_id": new_task.project_id,
            "owner_id": new_task.owner_id,
            "created_at": new_task.created_at.isoformat() if new_task.created_at else None,
            "updated_at": new_task.updated_at.isoformat() if new_task.updated_at else None
        }
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create task: {str(e)}")
