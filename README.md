# Inundation Prediction App

洪水予測タスク管理システム

## 🚀 デプロイ方法

### 前提条件
- Docker と Docker Compose がインストールされていること
- ポート 8080 が利用可能であること

### クイックデプロイ

1. **リポジトリのクローン**
```bash
git clone <repository-url>
cd inundation-prediction
```

2. **デプロイスクリプトの実行**
```bash
chmod +x deploy.sh
./deploy.sh
```

### 手動デプロイ

1. **Docker Composeで起動**
```bash
docker-compose up --build -d
```

2. **アプリケーションの確認**
- フロントエンド: http://localhost:8080
- API ドキュメント: http://localhost:8080/docs
- ヘルスチェック: http://localhost:8080/health

### 環境変数

以下の環境変数を設定できます：

```bash
# API設定
API_HOST=0.0.0.0
API_PORT=8080
ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080

# データベース設定
MYSQL_HOST=db
MYSQL_PORT=3306
MYSQL_USER=inundation_user
MYSQL_PASSWORD=inundation_password
MYSQL_DATABASE=inundation_db
```

## 🛠️ 開発環境

### フロントエンド開発
```bash
npm run frontend
```

### バックエンド開発
```bash
npm run backend
```

### フルスタック開発
```bash
npm run dev
```

## 📁 プロジェクト構造

```
inundation-prediction/
├── src/                    # React フロントエンド
├── backend/               # FastAPI バックエンド
├── Dockerfile            # Docker設定
├── docker-compose.yml    # Docker Compose設定
├── deploy.sh            # デプロイスクリプト
└── README.md
```

## 🔧 トラブルシューティング

### アプリケーションが起動しない場合
```bash
# ログの確認
docker-compose logs app

# コンテナの再起動
docker-compose restart app
```

### データベース接続エラーの場合
```bash
# データベースコンテナの確認
docker-compose logs db

# データベースの再起動
docker-compose restart db
```

## 📝 ライセンス

MIT License
