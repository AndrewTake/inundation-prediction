#!/usr/bin/env python3
"""
既存のタスクのパス構造を真の階層構造に修正するマイグレーションスクリプト
"""
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from mysql_config import get_database_session, init_database
from models import Task

async def migrate_task_paths():
    """既存のタスクのパス構造を階層構造に修正"""
    print("タスクパスの階層構造への移行を開始します...")
    
    # データベース初期化
    await init_database()
    
    session_gen = get_database_session()
    session = await session_gen.__anext__()
    try:
        # すべてのタスクを取得（レベル順）
        stmt = select(Task).order_by(Task.level, Task.created_at)
        result = await session.execute(stmt)
        all_tasks = result.scalars().all()
        
        print(f"合計 {len(all_tasks)} 個のタスクを処理します...")
        
        updated_count = 0
        
        for task in all_tasks:
            old_path = task.path
            new_path = build_hierarchical_path(task, all_tasks)
            
            if old_path != new_path:
                print(f"タスク {task.id} ({task.title})")
                print(f"  旧パス: {old_path}")
                print(f"  新パス: {new_path}")
                
                # パスを更新
                update_stmt = update(Task).where(Task.id == task.id).values(
                    path=new_path,
                    collection="subtasks" if task.parent_id else "tasks"
                )
                await session.execute(update_stmt)
                updated_count += 1
        
        await session.commit()
        print(f"\n完了: {updated_count} 個のタスクのパスを更新しました。")
            
    except Exception as e:
        await session.rollback()
        print(f"エラーが発生しました: {e}")
        raise
    finally:
        await session.close()

def build_hierarchical_path(task, all_tasks):
    """タスクの階層的なパスを構築"""
    if not task.parent_id:
        # メインタスク
        return f"projects/{task.project_id}/tasks/{task.id}"
    
    # 親タスクを検索
    parent_task = None
    for t in all_tasks:
        if t.id == task.parent_id:
            parent_task = t
            break
    
    if not parent_task:
        # 親が見つからない場合はメインタスクとして扱う
        return f"projects/{task.project_id}/tasks/{task.id}"
    
    if parent_task.level == 0:
        # メインタスクの直下のサブタスク
        return f"projects/{task.project_id}/tasks/{task.parent_id}/subtasks/{task.id}"
    else:
        # 深い階層のサブタスク: 親のパス + /subtasks/{task_id}
        parent_path = build_hierarchical_path(parent_task, all_tasks)
        return f"{parent_path}/subtasks/{task.id}"

async def verify_migration():
    """移行結果を検証"""
    print("\n移行結果を検証します...")
    
    session_gen = get_database_session()
    session = await session_gen.__anext__()
    try:
        stmt = select(Task).order_by(Task.level, Task.created_at)
        result = await session.execute(stmt)
        all_tasks = result.scalars().all()
        
        for task in all_tasks:
            expected_depth = task.path.count('/subtasks/')
            if expected_depth != task.level:
                print(f"警告: タスク {task.id} のレベル不整合")
                print(f"  パス: {task.path}")
                print(f"  レベル: {task.level}, 期待される深度: {expected_depth}")
            else:
                print(f"✓ タスク {task.id} (Level {task.level}): {task.path}")
    finally:
        await session.close()

if __name__ == "__main__":
    asyncio.run(migrate_task_paths())
    asyncio.run(verify_migration())