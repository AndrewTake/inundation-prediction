import os
import aiomysql
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy import text

# Base for ORM models
Base = declarative_base()

# 環境変数からデータベース設定を取得
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", 3306))
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "inundation_db")

# データベースURL
DATABASE_URL = f"mysql+aiomysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}"

# エンジンの作成
engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    pool_recycle=300,
)

# セッションファクトリーの作成
AsyncSessionLocal = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

async def init_database():
    """データベースの初期化"""
    try:
        # 接続テスト
        async with engine.begin() as conn:
            await conn.execute(text("SELECT 1"))
        print(f"Database connection successful to {MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}")
        
        # テーブル作成（エラーが発生しても続行）
        try:
            from models import Base as ModelsBase
            async with engine.begin() as conn:
                await conn.run_sync(ModelsBase.metadata.create_all)
            print("Database tables created successfully")
        except Exception as e:
            print(f"Table creation failed (continuing): {e}")
            
    except Exception as e:
        print(f"Database initialization failed: {e}")
        # エラーが発生してもアプリケーションは続行
        pass

async def get_db():
    """データベースセッションの取得"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()