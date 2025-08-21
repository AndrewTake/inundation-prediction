#!/usr/bin/env python3
"""
ソフトウェア開発プロジェクトテンプレートの適用スクリプト
"""

import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from mysql_config import get_db
from models import User, Project, Task
from sqlalchemy import select
import uuid
from datetime import datetime, timedelta

# ソフトウェア開発プロジェクトテンプレート
SOFTWARE_DEV_TEMPLATE = {
    "name": "React+FastAPI タスク管理システム開発",
    "description": "フルスタックWebアプリケーション開発プロジェクト",
    "tasks": [
        {
            "title": "要件定義・設計",
            "description": "システムの要件定義と基本設計を行う",
            "level": 0,
            "estimated_hours": 40,
            "priority": "high",
            "subtasks": [
                {
                    "title": "要件分析",
                    "description": "ステークホルダーへのヒアリングと要件整理",
                    "level": 1,
                    "estimated_hours": 16,
                    "priority": "high",
                    "subtasks": [
                        {"title": "ユーザーストーリー作成", "level": 2, "estimated_hours": 4},
                        {"title": "機能要件定義", "level": 2, "estimated_hours": 6},
                        {"title": "非機能要件定義", "level": 2, "estimated_hours": 6}
                    ]
                },
                {
                    "title": "システム設計",
                    "description": "アーキテクチャとデータベース設計",
                    "level": 1,
                    "estimated_hours": 24,
                    "priority": "high",
                    "subtasks": [
                        {"title": "アーキテクチャ設計", "level": 2, "estimated_hours": 8},
                        {"title": "データベース設計", "level": 2, "estimated_hours": 8},
                        {"title": "API設計", "level": 2, "estimated_hours": 8}
                    ]
                }
            ]
        },
        {
            "title": "フロントエンド開発",
            "description": "React.jsを使用したUI開発",
            "level": 0,
            "estimated_hours": 80,
            "priority": "high",
            "subtasks": [
                {
                    "title": "UI/UX設計",
                    "level": 1,
                    "estimated_hours": 24,
                    "subtasks": [
                        {"title": "ワイヤーフレーム作成", "level": 2, "estimated_hours": 8},
                        {"title": "デザインシステム構築", "level": 2, "estimated_hours": 8},
                        {"title": "プロトタイプ作成", "level": 2, "estimated_hours": 8}
                    ]
                },
                {
                    "title": "コンポーネント開発",
                    "level": 1,
                    "estimated_hours": 56,
                    "priority": "high",
                    "subtasks": [
                        {"title": "共通コンポーネント", "level": 2, "estimated_hours": 20},
                        {"title": "ページコンポーネント", "level": 2, "estimated_hours": 24},
                        {"title": "状態管理実装", "level": 2, "estimated_hours": 12}
                    ]
                }
            ]
        },
        {
            "title": "バックエンド開発",
            "description": "FastAPI + MySQLによるAPI開発",
            "level": 0,
            "estimated_hours": 60,
            "priority": "high",
            "subtasks": [
                {
                    "title": "API開発",
                    "level": 1,
                    "estimated_hours": 40,
                    "priority": "high",
                    "subtasks": [
                        {"title": "REST API実装", "level": 2, "estimated_hours": 16},
                        {"title": "認証・認可システム", "level": 2, "estimated_hours": 12},
                        {"title": "データ処理ロジック", "level": 2, "estimated_hours": 12}
                    ]
                },
                {
                    "title": "データベース構築",
                    "level": 1,
                    "estimated_hours": 20,
                    "subtasks": [
                        {"title": "マイグレーション作成", "level": 2, "estimated_hours": 8},
                        {"title": "シードデータ作成", "level": 2, "estimated_hours": 6},
                        {"title": "インデックス最適化", "level": 2, "estimated_hours": 6}
                    ]
                }
            ]
        },
        {
            "title": "テスト・品質管理",
            "description": "包括的なテスト戦略の実装",
            "level": 0,
            "estimated_hours": 40,
            "priority": "medium",
            "subtasks": [
                {
                    "title": "単体テスト",
                    "level": 1,
                    "estimated_hours": 24,
                    "subtasks": [
                        {"title": "フロントエンドテスト", "level": 2, "estimated_hours": 8},
                        {"title": "バックエンドテスト", "level": 2, "estimated_hours": 12},
                        {"title": "カバレッジ測定", "level": 2, "estimated_hours": 4}
                    ]
                },
                {
                    "title": "結合テスト",
                    "level": 1,
                    "estimated_hours": 16,
                    "subtasks": [
                        {"title": "API結合テスト", "level": 2, "estimated_hours": 6},
                        {"title": "E2Eテスト", "level": 2, "estimated_hours": 8},
                        {"title": "パフォーマンステスト", "level": 2, "estimated_hours": 2}
                    ]
                }
            ]
        },
        {
            "title": "デプロイ・運用",
            "description": "本番環境へのデプロイと運用体制構築",
            "level": 0,
            "estimated_hours": 30,
            "priority": "medium",
            "subtasks": [
                {
                    "title": "デプロイ準備",
                    "level": 1,
                    "estimated_hours": 20,
                    "subtasks": [
                        {"title": "環境設定", "level": 2, "estimated_hours": 8},
                        {"title": "CI/CDパイプライン", "level": 2, "estimated_hours": 8},
                        {"title": "セキュリティ設定", "level": 2, "estimated_hours": 4}
                    ]
                },
                {
                    "title": "運用・監視",
                    "level": 1,
                    "estimated_hours": 10,
                    "subtasks": [
                        {"title": "ログ監視設定", "level": 2, "estimated_hours": 4},
                        {"title": "メトリクス収集", "level": 2, "estimated_hours": 3},
                        {"title": "アラート設定", "level": 2, "estimated_hours": 3}
                    ]
                }
            ]
        }
    ]
}

async def create_task_with_metadata(session, task_data, project_id, parent_id=None):
    """メタデータ付きタスクを作成"""
    task = Task(
        id=str(uuid.uuid4()),
        title=task_data["title"],
        description=task_data.get("description", ""),
        level=task_data["level"],
        project_id=project_id,
        parent_id=parent_id,
        status="todo",
        collection=f"subtasks_{task_data['level']}" if task_data["level"] > 0 else "tasks",
        path=f"projects/{project_id}/tasks" if parent_id is None else None,
        # メタデータを追加
        metadata={
            "estimated_hours": task_data.get("estimated_hours", 0),
            "priority": task_data.get("priority", "medium"),
            "tags": task_data.get("tags", []),
            "assignees": task_data.get("assignees", []),
            "extensions": ["description", "comments", "timeline", "checklist"],
            "comments": [],
            "activity_log": []
        }
    )
    
    session.add(task)
    await session.flush()
    
    created_tasks = [task]
    
    # サブタスクがある場合は再帰的に作成
    if "subtasks" in task_data:
        for subtask_data in task_data["subtasks"]:
            subtasks = await create_task_with_metadata(
                session, subtask_data, project_id, task.id
            )
            created_tasks.extend(subtasks)
    
    return created_tasks

async def create_software_dev_project():
    """ソフトウェア開発プロジェクトを作成"""
    async for session in get_db():
        try:
            # ユーザーを作成または取得
            user_id = "dev-user-001"
            user_result = await session.execute(select(User).where(User.id == user_id))
            user = user_result.scalar_one_or_none()
            if not user:
                user = User(
                    id=user_id,
                    email="dev@example.com",
                    name="開発者",
                    metadata={
                        "role": "developer",
                        "department": "engineering",
                        "skills": ["React", "FastAPI", "MySQL"]
                    }
                )
                session.add(user)
                await session.flush()
                print(f"ユーザー '{user.name}' を作成しました (ID: {user.id})")
            
            # プロジェクトを作成
            project = Project(
                id=str(uuid.uuid4()),
                name=SOFTWARE_DEV_TEMPLATE["name"],
                description=SOFTWARE_DEV_TEMPLATE["description"],
                owner_id="dev-user-001",
                metadata={
                    "project_type": "software_development",
                    "methodology": "agile",
                    "team_size": 3,
                    "estimated_duration_weeks": 12,
                    "technologies": ["React", "FastAPI", "MySQL", "Docker"],
                    "priority": "high"
                }
            )
            session.add(project)
            await session.flush()
            
            print(f"プロジェクト '{project.name}' を作成しました (ID: {project.id})")
            
            # タスクを作成
            all_tasks = []
            for task_data in SOFTWARE_DEV_TEMPLATE["tasks"]:
                tasks = await create_task_with_metadata(session, task_data, project.id)
                all_tasks.extend(tasks)
            
            await session.commit()
            
            print(f"ソフトウェア開発プロジェクトが作成されました!")
            print(f"   - プロジェクトID: {project.id}")
            print(f"   - 作成されたタスク数: {len(all_tasks)}")
            print(f"   - メインタスク数: {len(SOFTWARE_DEV_TEMPLATE['tasks'])}")
            estimated_total = sum(task.metadata.get("estimated_hours", 0) for task in all_tasks if task.metadata)
            print(f"   - 総見積時間: {estimated_total}時間")
            
            # タスク階層の表示
            print("\nタスク階層:")
            for i, main_task in enumerate([t for t in all_tasks if t.level == 0]):
                main_hours = main_task.metadata.get("estimated_hours", 0) if main_task.metadata else 0
                print(f"  {i+1}. {main_task.title} ({main_hours}h)")
                
                level1_tasks = [t for t in all_tasks if t.parent_id == main_task.id]
                for j, l1_task in enumerate(level1_tasks):
                    l1_hours = l1_task.metadata.get("estimated_hours", 0) if l1_task.metadata else 0
                    print(f"     {i+1}.{j+1} {l1_task.title} ({l1_hours}h)")
                    
                    level2_tasks = [t for t in all_tasks if t.parent_id == l1_task.id]
                    for k, l2_task in enumerate(level2_tasks):
                        l2_hours = l2_task.metadata.get("estimated_hours", 0) if l2_task.metadata else 0
                        print(f"        {i+1}.{j+1}.{k+1} {l2_task.title} ({l2_hours}h)")
            
            return project
            
        except Exception as e:
            await session.rollback()
            raise e

async def main():
    print("ソフトウェア開発プロジェクト作成ツール")
    print("=" * 50)
    
    project = await create_software_dev_project()
    
    print("\n" + "=" * 50)
    print("プロジェクトが正常に作成されました!")
    print("フロントエンドでプロジェクトを開いて詳細を確認してください")

if __name__ == "__main__":
    asyncio.run(main())