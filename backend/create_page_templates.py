#!/usr/bin/env python3
"""
ページ機能テンプレート作成スクリプト
ユーザー管理ページとデータ管理ページのテンプレートを作成
"""

import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from mysql_config import get_database_session
from models import User, Project, Task
import uuid

# ユーザー管理ページテンプレート
USER_MANAGEMENT_TEMPLATE = {
    "name": "ユーザー管理ページ",
    "description": "認証機能とプロフィール管理を含むユーザー管理システム",
    "tasks": [
        {
            "title": "認証機能",
            "level": 0,
            "subtasks": [
                {"title": "ログイン画面", "level": 1},
                {"title": "サインアップ画面", "level": 1},
                {"title": "パスワードリセット機能", "level": 1},
                {"title": "JWT トークン管理", "level": 1},
                {"title": "セッション管理", "level": 1}
            ]
        },
        {
            "title": "プロフィール管理",
            "level": 0,
            "subtasks": [
                {"title": "プロフィール表示画面", "level": 1},
                {"title": "プロフィール編集機能", "level": 1},
                {"title": "アバター変更機能", "level": 1},
                {"title": "パスワード変更機能", "level": 1},
                {"title": "アカウント削除機能", "level": 1}
            ]
        }
    ]
}

# データ管理ページテンプレート
DATA_MANAGEMENT_TEMPLATE = {
    "name": "データ管理ページ",
    "description": "CRUD操作、検索・フィルター、エクスポート機能を含むデータ管理システム",
    "tasks": [
        {
            "title": "CRUD操作",
            "level": 0,
            "subtasks": [
                {"title": "一覧表示機能", "level": 1},
                {"title": "詳細表示機能", "level": 1},
                {"title": "新規作成機能", "level": 1},
                {"title": "編集機能", "level": 1},
                {"title": "削除機能", "level": 1},
                {"title": "バリデーション機能", "level": 1}
            ]
        },
        {
            "title": "検索・フィルター機能",
            "level": 0,
            "subtasks": [
                {"title": "基本検索機能", "level": 1},
                {"title": "高度な検索機能", "level": 1},
                {"title": "ソート機能", "level": 1},
                {"title": "ページネーション", "level": 1},
                {"title": "フィルター保存機能", "level": 1}
            ]
        },
        {
            "title": "エクスポート機能",
            "level": 0,
            "subtasks": [
                {"title": "CSV出力機能", "level": 1},
                {"title": "PDF出力機能", "level": 1},
                {"title": "Excel出力機能", "level": 1},
                {"title": "一括エクスポート", "level": 1},
                {"title": "エクスポート履歴管理", "level": 1}
            ]
        }
    ]
}

async def create_project_from_template(template_data, owner_id):
    """テンプレートからプロジェクトとタスクを作成"""
    async for session in get_database_session():
        # プロジェクト作成
        project = Project(
            id=str(uuid.uuid4()),
            name=template_data["name"],
            description=template_data["description"],
            owner_id=owner_id
        )
        session.add(project)
        await session.flush()

        created_tasks = []
        
        # タスク作成
        for task_template in template_data["tasks"]:
            # メインタスク作成
            main_task = Task(
                id=str(uuid.uuid4()),
                title=task_template["title"],
                level=task_template["level"],
                project_id=project.id,
                parent_id=None,
                collection="tasks",
                path=f"projects/{project.id}/tasks"
            )
            session.add(main_task)
            created_tasks.append(main_task)
            
            # サブタスク作成
            if "subtasks" in task_template:
                for subtask_template in task_template["subtasks"]:
                    subtask = Task(
                        id=str(uuid.uuid4()),
                        title=subtask_template["title"],
                        level=subtask_template["level"],
                        project_id=project.id,
                        parent_id=main_task.id,
                        collection="subtasks",
                        path=f"projects/{project.id}/tasks/{main_task.id}/subtasks"
                    )
                    session.add(subtask)
                    created_tasks.append(subtask)

        await session.commit()
        
        print(f"プロジェクト '{project.name}' を作成しました")
        print(f"- プロジェクトID: {project.id}")
        print(f"- 作成されたタスク数: {len(created_tasks)}")
        return project

async def main():
    """メイン関数"""
    print("ページ機能テンプレート作成スクリプト")
    print("=" * 50)
    
    # 開発ユーザーでテンプレートを作成
    owner_id = "dev-user-001"
    
    print("\n1. ユーザー管理ページテンプレートを作成中...")
    user_mgmt_project = await create_project_from_template(USER_MANAGEMENT_TEMPLATE, owner_id)
    
    print("\n2. データ管理ページテンプレートを作成中...")
    data_mgmt_project = await create_project_from_template(DATA_MANAGEMENT_TEMPLATE, owner_id)
    
    print("\n" + "=" * 50)
    print("テンプレート作成完了!")
    print(f"- ユーザー管理ページ: {user_mgmt_project.id}")
    print(f"- データ管理ページ: {data_mgmt_project.id}")
    print("\nフロントエンドで確認してください。")

if __name__ == "__main__":
    asyncio.run(main())