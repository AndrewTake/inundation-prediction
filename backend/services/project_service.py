"""
プロジェクト関連のビジネスロジック
"""
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload
from models import Project, User, Task
import uuid
from datetime import datetime

class ProjectService:
    """プロジェクト管理のサービスクラス"""

    @staticmethod
    async def create_project(
        session: AsyncSession,
        user_id: str,
        project_data: Dict[str, Any]
    ) -> Project:
        """新しいプロジェクトを作成"""
        project = Project(
            id=str(uuid.uuid4()),
            name=project_data.get("name"),
            description=project_data.get("description", ""),
            owner_id=user_id
        )
        
        session.add(project)
        await session.flush()
        return project

    @staticmethod
    async def get_user_projects(
        session: AsyncSession,
        user_id: str,
        include_tasks: bool = False
    ) -> List[Project]:
        """ユーザーのプロジェクト一覧を取得"""
        query = select(Project).where(Project.owner_id == user_id)
        
        if include_tasks:
            query = query.options(selectinload(Project.tasks))
        
        result = await session.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_project_by_id(
        session: AsyncSession,
        project_id: str,
        user_id: str,
        include_tasks: bool = False
    ) -> Optional[Project]:
        """プロジェクトIDで単体取得"""
        query = select(Project).where(
            Project.id == project_id,
            Project.owner_id == user_id
        )
        
        if include_tasks:
            query = query.options(selectinload(Project.tasks))
        
        result = await session.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def update_project(
        session: AsyncSession,
        project_id: str,
        user_id: str,
        update_data: Dict[str, Any]
    ) -> Optional[Project]:
        """プロジェクト情報を更新"""
        # プロジェクトの存在確認と所有者チェック
        project = await ProjectService.get_project_by_id(
            session, project_id, user_id
        )
        if not project:
            return None

        # 更新可能なフィールドのみ適用
        allowed_fields = ['name', 'description']
        update_fields = {
            field: update_data[field] 
            for field in allowed_fields 
            if field in update_data
        }
        
        if update_fields:
            update_fields['updated_at'] = datetime.utcnow()
            
            await session.execute(
                update(Project)
                .where(Project.id == project_id)
                .values(**update_fields)
            )
            
            # 更新後のプロジェクトを取得
            await session.refresh(project)
        
        return project

    @staticmethod
    async def delete_project(
        session: AsyncSession,
        project_id: str,
        user_id: str
    ) -> bool:
        """プロジェクトを削除（関連タスクも含む）"""
        # プロジェクトの存在確認と所有者チェック
        project = await ProjectService.get_project_by_id(
            session, project_id, user_id
        )
        if not project:
            return False

        # 関連タスクも自動削除される（cascade設定による）
        await session.execute(
            delete(Project).where(Project.id == project_id)
        )
        
        return True

    @staticmethod
    async def get_project_statistics(
        session: AsyncSession,
        project_id: str,
        user_id: str
    ) -> Optional[Dict[str, Any]]:
        """プロジェクトの統計情報を取得"""
        project = await ProjectService.get_project_by_id(
            session, project_id, user_id, include_tasks=True
        )
        if not project:
            return None

        tasks = project.tasks
        total_tasks = len(tasks)
        
        if total_tasks == 0:
            return {
                'total_tasks': 0,
                'completed_tasks': 0,
                'progress_percentage': 0,
                'tasks_by_status': {},
                'tasks_by_level': {}
            }

        # ステータス別集計
        status_counts = {}
        level_counts = {}
        completed_count = 0
        
        for task in tasks:
            # ステータス別
            status = task.status or 'todo'
            status_counts[status] = status_counts.get(status, 0) + 1
            
            # レベル別
            level = task.level or 0
            level_counts[level] = level_counts.get(level, 0) + 1
            
            # 完了タスク数
            if status == 'completed':
                completed_count += 1

        progress_percentage = (completed_count / total_tasks) * 100

        return {
            'total_tasks': total_tasks,
            'completed_tasks': completed_count,
            'progress_percentage': round(progress_percentage, 2),
            'tasks_by_status': status_counts,
            'tasks_by_level': level_counts,
            'created_at': project.created_at.isoformat() if project.created_at else None,
            'updated_at': project.updated_at.isoformat() if project.updated_at else None
        }

    @staticmethod
    async def duplicate_project(
        session: AsyncSession,
        source_project_id: str,
        user_id: str,
        new_name: str
    ) -> Optional[Project]:
        """既存プロジェクトを複製"""
        source_project = await ProjectService.get_project_by_id(
            session, source_project_id, user_id, include_tasks=True
        )
        if not source_project:
            return None

        # 新しいプロジェクトを作成
        new_project = Project(
            id=str(uuid.uuid4()),
            name=new_name,
            description=f"Copy of: {source_project.description or source_project.name}",
            owner_id=user_id
        )
        session.add(new_project)
        await session.flush()

        # タスクも複製
        if source_project.tasks:
            await ProjectService._duplicate_tasks(
                session, source_project.tasks, new_project.id
            )

        return new_project

    @staticmethod
    async def _duplicate_tasks(
        session: AsyncSession,
        source_tasks: List[Task],
        new_project_id: str,
        parent_id_mapping: Dict[str, str] = None
    ):
        """タスクの複製（階層構造を維持）"""
        if parent_id_mapping is None:
            parent_id_mapping = {}

        for task in source_tasks:
            new_task_id = str(uuid.uuid4())
            
            new_task = Task(
                id=new_task_id,
                title=task.title,
                description=task.description,
                status='todo',  # 複製時は未完了に戻す
                level=task.level,
                project_id=new_project_id,
                parent_id=parent_id_mapping.get(task.parent_id) if task.parent_id else None,
                path=task.path.replace(task.project_id, new_project_id) if task.path else None,
                collection=task.collection
            )
            
            session.add(new_task)
            parent_id_mapping[task.id] = new_task_id

        await session.flush()

    @staticmethod
    async def archive_project(
        session: AsyncSession,
        project_id: str,
        user_id: str
    ) -> Optional[Project]:
        """プロジェクトをアーカイブ"""
        return await ProjectService.update_project(
            session, project_id, user_id, {'is_archived': True}
        )

    @staticmethod
    async def restore_project(
        session: AsyncSession,
        project_id: str,
        user_id: str
    ) -> Optional[Project]:
        """アーカイブしたプロジェクトを復元"""
        return await ProjectService.update_project(
            session, project_id, user_id, {'is_archived': False}
        )