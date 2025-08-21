#!/usr/bin/env python3
"""
Users テーブルマイグレーション
password_hash と is_active カラムを追加し、ダミーユーザーを作成
"""
import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+aiomysql://root:password@localhost:3306/inundation_prediction"
)

async def migrate_users_table():
    """usersテーブルにカラムを追加"""
    engine = create_async_engine(DATABASE_URL, echo=True)
    
    try:
        async with engine.begin() as conn:
            print("Starting users table migration...")
            
            # password_hash カラムを追加（nullableにする）
            try:
                await conn.execute(text("""
                    ALTER TABLE users 
                    ADD COLUMN password_hash VARCHAR(255) NULL
                """))
                print("OK: password_hash column added successfully")
            except Exception as e:
                if "Duplicate column name" in str(e):
                    print("WARNING: password_hash column already exists")
                else:
                    print(f"ERROR: Error adding password_hash column: {e}")
            
            # is_active カラムを追加（デフォルトはTRUE）
            try:
                await conn.execute(text("""
                    ALTER TABLE users 
                    ADD COLUMN is_active BOOLEAN DEFAULT TRUE
                """))
                print("OK: is_active column added successfully")
            except Exception as e:
                if "Duplicate column name" in str(e):
                    print("WARNING: is_active column already exists")
                else:
                    print(f"ERROR: Error adding is_active column: {e}")
            
            # ダミーユーザーをinsert or update
            try:
                # 既存ユーザーの確認
                result = await conn.execute(text("""
                    SELECT id FROM users WHERE id = 'simple-user-001'
                """))
                existing_user = result.fetchone()
                
                if existing_user:
                    # 既存ユーザーを更新
                    await conn.execute(text("""
                        UPDATE users 
                        SET password_hash = 'dummy-hash', is_active = TRUE
                        WHERE id = 'simple-user-001'
                    """))
                    print("OK: Dummy user 'simple-user-001' updated successfully")
                else:
                    # 新しいダミーユーザーを作成
                    await conn.execute(text("""
                        INSERT INTO users (id, email, name, password_hash, is_active, created_at, updated_at)
                        VALUES ('simple-user-001', 'user@example.com', 'Simple User', 'dummy-hash', TRUE, NOW(), NOW())
                    """))
                    print("OK: Dummy user 'simple-user-001' created successfully")
                    
            except Exception as e:
                print(f"ERROR: Error with dummy user: {e}")
            
            print("Migration completed!")
            
    except Exception as e:
        print(f"ERROR: Migration failed: {e}")
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(migrate_users_table())