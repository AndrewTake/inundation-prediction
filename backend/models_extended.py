"""
拡張されたデータベースモデル
コメント・議論・ファイル添付・通知などの機能を追加
"""
from sqlalchemy import Column, String, Text, Integer, DateTime, Boolean, ForeignKey, JSON, Float, Enum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
from enum import Enum as PyEnum
import uuid

Base = declarative_base()

# 既存のUser, Project, Taskモデルを拡張
class User(Base):
    """ユーザーモデル（拡張版）"""
    __tablename__ = "users"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    avatar_url = Column(String(500), nullable=True)
    role = Column(String(50), default='user')  # admin, manager, user, viewer
    timezone = Column(String(50), default='Asia/Tokyo')
    preferences = Column(JSON, default={})
    last_seen = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # リレーション
    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    assigned_tasks = relationship("TaskAssignee", back_populates="user")
    comments = relationship("TaskComment", back_populates="author")
    notifications = relationship("Notification", back_populates="user")

class Project(Base):
    """プロジェクトモデル（拡張版）"""
    __tablename__ = "projects"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    status = Column(String(50), default='active')  # active, archived, completed, on_hold
    priority = Column(String(20), default='medium')  # high, medium, low
    metadata = Column(JSON, default={})  # プロジェクト固有のメタデータ
    settings = Column(JSON, default={})  # プロジェクト設定
    is_archived = Column(Boolean, default=False)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # リレーション
    owner = relationship("User", back_populates="projects")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    members = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")

class TaskStatusEnum(PyEnum):
    """タスクステータス列挙型"""
    TODO = "todo"
    IN_PROGRESS = "in_progress" 
    IN_REVIEW = "in_review"
    TESTING = "testing"
    COMPLETED = "completed"
    BLOCKED = "blocked"
    CANCELLED = "cancelled"

class Task(Base):
    """タスクモデル（拡張版）"""
    __tablename__ = "tasks"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum(TaskStatusEnum), default=TaskStatusEnum.TODO)
    priority = Column(String(20), default='medium')  # high, medium, low
    order = Column(Integer, default=0)
    level = Column(Integer, default=0)  # 階層レベル (0=メインタスク, 1=サブタスク, etc.)
    
    # 進捗・工数管理
    completion_percentage = Column(Float, default=0.0)
    estimated_hours = Column(Float, default=0.0)
    actual_hours = Column(Float, default=0.0)
    
    # 階層・関連性
    project_id = Column(String(255), ForeignKey("projects.id"), nullable=False)
    parent_id = Column(String(255), ForeignKey("tasks.id"), nullable=True)
    
    # Firebase互換性
    path = Column(Text, nullable=True)
    collection = Column(String(100), nullable=True)
    has_subtasks = Column(Boolean, default=False)
    subtask_count = Column(Integer, default=0)
    
    # メタデータ・拡張情報
    metadata = Column(JSON, default={})  # カスタムフィールド、設定など
    tags = Column(JSON, default=[])  # タグリスト
    
    # 日時管理
    start_date = Column(DateTime, nullable=True)
    due_date = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # リレーション
    project = relationship("Project", back_populates="tasks")
    parent = relationship("Task", remote_side=[id])
    assignees = relationship("TaskAssignee", back_populates="task", cascade="all, delete-orphan")
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")
    attachments = relationship("TaskAttachment", back_populates="task", cascade="all, delete-orphan")
    time_logs = relationship("TimeLog", back_populates="task", cascade="all, delete-orphan")
    checklist_items = relationship("ChecklistItem", back_populates="task", cascade="all, delete-orphan")

class ProjectMember(Base):
    """プロジェクトメンバーモデル"""
    __tablename__ = "project_members"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String(255), ForeignKey("projects.id"), nullable=False)
    user_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    role = Column(String(50), default='member')  # owner, manager, member, viewer
    joined_at = Column(DateTime, default=datetime.utcnow)

    # リレーション
    project = relationship("Project", back_populates="members")
    user = relationship("User")

class TaskAssignee(Base):
    """タスク担当者モデル"""
    __tablename__ = "task_assignees"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    user_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    assigned_at = Column(DateTime, default=datetime.utcnow)
    assigned_by = Column(String(255), ForeignKey("users.id"), nullable=True)

    # リレーション
    task = relationship("Task", back_populates="assignees")
    user = relationship("User", back_populates="assigned_tasks")

class TaskComment(Base):
    """タスクコメントモデル"""
    __tablename__ = "task_comments"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    author_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    parent_comment_id = Column(String(255), ForeignKey("task_comments.id"), nullable=True)  # スレッド式コメント
    
    content = Column(Text, nullable=False)
    comment_type = Column(String(50), default='comment')  # comment, update, system, mention
    metadata = Column(JSON, default={})  # メンション情報、書式設定など
    
    # 編集・削除管理
    is_edited = Column(Boolean, default=False)
    edited_at = Column(DateTime, nullable=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # リレーション
    task = relationship("Task", back_populates="comments")
    author = relationship("User", back_populates="comments")
    parent_comment = relationship("TaskComment", remote_side=[id])
    replies = relationship("TaskComment", back_populates="parent_comment")

class TaskAttachment(Base):
    """タスク添付ファイルモデル"""
    __tablename__ = "task_attachments"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    uploaded_by = Column(String(255), ForeignKey("users.id"), nullable=False)
    
    filename = Column(String(500), nullable=False)
    original_filename = Column(String(500), nullable=False)
    file_path = Column(String(1000), nullable=False)
    file_size = Column(Integer, nullable=False)
    mime_type = Column(String(100), nullable=False)
    
    # ファイルメタデータ
    metadata = Column(JSON, default={})
    is_public = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # リレーション
    task = relationship("Task", back_populates="attachments")
    uploader = relationship("User")

class TimeLog(Base):
    """作業時間ログモデル"""
    __tablename__ = "time_logs"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    user_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    
    description = Column(Text, nullable=True)
    hours = Column(Float, nullable=False)
    
    # 時間追跡
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    
    # 自動/手動記録
    is_manual = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # リレーション
    task = relationship("Task", back_populates="time_logs")
    user = relationship("User")

class ChecklistItem(Base):
    """チェックリストアイテムモデル"""
    __tablename__ = "checklist_items"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String(255), ForeignKey("tasks.id"), nullable=False)
    
    text = Column(Text, nullable=False)
    is_completed = Column(Boolean, default=False)
    order = Column(Integer, default=0)
    
    completed_by = Column(String(255), ForeignKey("users.id"), nullable=True)
    completed_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # リレーション
    task = relationship("Task", back_populates="checklist_items")
    completed_by_user = relationship("User")

class Notification(Base):
    """通知モデル"""
    __tablename__ = "notifications"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(255), ForeignKey("users.id"), nullable=False)
    
    title = Column(String(500), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False)  # task_assigned, comment_added, mention, deadline
    
    # 関連オブジェクト
    related_object_type = Column(String(50), nullable=True)  # task, project, comment
    related_object_id = Column(String(255), nullable=True)
    
    # 通知状態
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime, nullable=True)
    
    # メタデータ
    metadata = Column(JSON, default={})
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # リレーション
    user = relationship("User", back_populates="notifications")

# データベース管理用テーブル
class DatabaseMigration(Base):
    """データベースマイグレーション管理"""
    __tablename__ = "database_migrations"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    version = Column(String(50), nullable=False)
    name = Column(String(255), nullable=False)
    applied_at = Column(DateTime, default=datetime.utcnow)

class FirestoreMigrationStatus(Base):
    """Firestore移行ステータス"""
    __tablename__ = "firestore_migration_status"
    
    id = Column(String(255), primary_key=True, default=lambda: str(uuid.uuid4()))
    collection_name = Column(String(100), nullable=False)
    status = Column(String(50), default='pending')  # pending, in_progress, completed, failed
    migrated_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)