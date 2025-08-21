from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from backend.mysql_config import get_db

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.get("/me")
async def get_current_user(session: AsyncSession = Depends(get_db)):
    return {
        "uid": "simple-user-001",
        "email": "user@example.com", 
        "name": "Simple User"
    }
