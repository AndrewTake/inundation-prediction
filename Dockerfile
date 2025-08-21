# マルチステージビルドでフロントエンドとバックエンドを統合
FROM node:18-alpine AS frontend-builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build:prod

# バックエンド用のPythonイメージ
FROM python:3.11-slim

WORKDIR /app

# システム依存関係のインストール
RUN apt-get update && apt-get install -y \
    gcc \
    default-libmysqlclient-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Python依存関係のインストール
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# バックエンドコードのコピー
COPY backend/ ./backend/

# フロントエンドのビルド結果をコピー
COPY --from=frontend-builder /app/dist ./static

# 環境変数の設定
ENV PYTHONPATH=/app
ENV API_HOST=0.0.0.0
ENV API_PORT=8080

# ポートの公開
EXPOSE 8080

# アプリケーションの起動
CMD ["python", "backend/main.py"]
