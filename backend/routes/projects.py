from fastapi import APIRouter, HTTPException, Depends
from backend.mysql_config import get_db
from backend.models import Project, User
from pydantic import BaseModel
from typing import Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
import uuid

router = APIRouter(prefix="/projects", tags=["projects"])

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

@router.get("/")
async def get_projects(session: AsyncSession = Depends(get_db)):
    try:
        result = await session.execute(select(Project))
        projects = result.scalars().all()
        return {"projects": [
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "owner_id": p.owner_id,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            } for p in projects
        ]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch projects: {str(e)}")

@router.post("/")
async def create_project(
    project: ProjectCreate,
    session: AsyncSession = Depends(get_db)
):
    try:
        user_id = "simple-user-001"
        user_result = await session.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if not user:
            user = User(id=user_id, email="user@example.com", name="Simple User")
            session.add(user)
            await session.flush()
        project_id = str(uuid.uuid4())
        new_project = Project(
            id=project_id,
            name=project.name,
            description=project.description,
            owner_id=user.id
        )
        session.add(new_project)
        await session.commit()
        return {
            "id": new_project.id,
            "name": new_project.name,
            "description": new_project.description,
            "owner_id": new_project.owner_id,
            "created_at": new_project.created_at.isoformat() if new_project.created_at else None,
            "updated_at": new_project.updated_at.isoformat() if new_project.updated_at else None
        }
    except Exception as e:
        await session.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create project: {str(e)}")
