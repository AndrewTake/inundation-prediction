from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey, JSON, Float
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from mysql_config import Base
from datetime import datetime
from typing import Optional

class User(Base):
    """ユーザーテーブル（認証用）"""
    __tablename__ = "users"
    
    id = Column(String(255), primary_key=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=True)  # 認証なしモードではnullable
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # リレーション
    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")

class Project(Base):
    """プロジェクトテーブル"""
    __tablename__ = "projects"
    
    id = Column(String(255), primary_key=True)
    name = Column(String(500), nullable=False)
    description = Column(Text)
    owner_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # リレーション
    owner = relationship("User", back_populates="projects")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")

class Task(Base):
    """タスクテーブル（全階層統合）"""
    __tablename__ = "tasks"
    
    id = Column(String(255), primary_key=True)
    title = Column(String(500), nullable=False)
    description = Column(Text)
    status = Column(String(50), default="todo")  # todo, in_progress, completed
    order = Column(Integer, default=0)
    level = Column(Integer, default=0)  # 0=main task, 1=subtask, 2=subtasks_2, etc
    completion_percentage = Column(Integer, default=0)
    
    # 階層構造
    project_id = Column(String(255), ForeignKey("projects.id"), nullable=False)
    parent_id = Column(String(255), ForeignKey("tasks.id"), nullable=True)
    path = Column(Text)  # Firestoreのpathを保存（互換性のため）
    collection = Column(String(100))  # tasks, subtasks, subtasks_2, etc
    
    # メタデータ
    has_subtasks = Column(Boolean, default=False)
    subtask_count = Column(Integer, default=0)
    
    # タイムスタンプ
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # リレーション
    project = relationship("Project", back_populates="tasks")
    parent = relationship("Task", remote_side=[id], back_populates="children")
    children = relationship("Task", back_populates="parent", cascade="all, delete-orphan")
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")
    links = relationship("TaskLink", back_populates="task", cascade="all, delete-orphan")
    logs = relationship("TaskLog", back_populates="task", cascade="all, delete-orphan")

class DatabaseMigration(Base):
    """マイグレーション履歴テーブル"""
    __tablename__ = "database_migrations"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    migration_name = Column(String(255), nullable=False, unique=True)
    applied_at = Column(DateTime(timezone=True), server_default=func.now())
    
# Firestoreからの移行用データモデル
class FirestoreMigrationStatus(Base):
    """Firestore移行状況テーブル"""
    __tablename__ = "firestore_migration_status"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    collection_name = Column(String(255), nullable=False)
    document_count = Column(Integer, default=0)
    migrated_count = Column(Integer, default=0)
    migration_started = Column(DateTime(timezone=True))
    migration_completed = Column(DateTime(timezone=True))
    is_completed = Column(Boolean, default=False)
    error_message = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class TaskComment(Base):
    """タスクコメントテーブル"""
    __tablename__ = "task_comments"
    
    id = Column(String(255), primary_key=True)
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    content = Column(Text, nullable=False)
    author_id = Column(String(255), ForeignKey("users.id"), nullable=True)  # 将来の拡張用
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # リレーション
    task = relationship("Task", back_populates="comments")

class TaskLink(Base):
    """タスクリンクテーブル"""
    __tablename__ = "task_links"
    
    id = Column(String(255), primary_key=True)
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    url = Column(Text, nullable=False)
    title = Column(String(500))
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # リレーション
    task = relationship("Task", back_populates="links")

class TaskLog(Base):
    """タスクログテーブル（活動履歴）"""
    __tablename__ = "task_logs"
    
    id = Column(String(255), primary_key=True)
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    type = Column(String(50), nullable=False)  # progress_update, comment_added, link_added, status_changed, etc.
    description = Column(Text, nullable=False)
    extra_data = Column(JSON)  # 追加情報をJSONで保存（metadataの代わり）
    author_id = Column(String(255), ForeignKey("users.id"), nullable=True)  # 将来の拡張用
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # リレーション
    task = relationship("Task", back_populates="logs")

class RefreshToken(Base):
    """リフレッシュトークンテーブル（認証用）"""
    __tablename__ = "refresh_tokens"
    
    id = Column(String(255), primary_key=True)
    user_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    token_hash = Column(String(255), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked = Column(Boolean, default=False)
    replaced_by_token = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())