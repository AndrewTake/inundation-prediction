# Inundation Prediction FastAPI Backend

## セットアップ

### 1. Python環境の準備
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

### 2. 依存関係のインストール
```bash
pip install -r requirements.txt
```

### 3. Firebase設定
Firebase Admin SDKのサービスアカウントキーを取得し、以下のいずれかの方法で設定：

**方法1: サービスアカウントファイル**
- `service-account-key.json` をbackendディレクトリに配置

**方法2: 環境変数**
- `.env.example` を `.env` にコピー
- `FIREBASE_SERVICE_ACCOUNT_KEY` に JSON文字列を設定

### 4. サーバー起動
```bash
# 開発サーバー起動
python start_dev.py

# または直接uvicorn
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## API仕様

サーバー起動後、以下のURLでAPI仕様を確認：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## エンドポイント

### プロジェクト
- `GET /api/projects/` - プロジェクト一覧
- `POST /api/projects/` - プロジェクト作成
- `GET /api/projects/{id}` - プロジェクト詳細
- `PUT /api/projects/{id}` - プロジェクト更新
- `DELETE /api/projects/{id}` - プロジェクト削除

### タスク
- `GET /api/projects/{project_id}/tasks/` - タスク一覧
- `POST /api/projects/{project_id}/tasks/` - タスク作成
- `GET /api/projects/{project_id}/tasks/{task_id}` - タスク詳細
- `PUT /api/projects/{project_id}/tasks/{task_id}` - タスク更新
- `DELETE /api/projects/{project_id}/tasks/{task_id}` - タスク削除
- `GET /api/projects/{project_id}/tasks/search?q={query}` - タスク検索

## 認証

すべてのAPIエンドポイントはFirebase IDトークンによる認証が必要です。
リクエストヘッダーに `Authorization: Bearer <token>` を含めてください。