#!/bin/bash

# デプロイスクリプト
echo "🚀 Starting deployment of Inundation Prediction App..."

# 環境変数の設定
export API_HOST=0.0.0.0
export API_PORT=8080
export ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080

# Docker Composeでアプリケーションを起動
echo "📦 Building and starting containers..."
docker-compose up --build -d

# ヘルスチェック
echo "🏥 Checking application health..."
sleep 10

# アプリケーションの状態確認
if curl -f http://localhost:8080/health > /dev/null 2>&1; then
    echo "✅ Application is running successfully!"
    echo "🌐 Frontend: http://localhost:8080"
    echo "📚 API Documentation: http://localhost:8080/docs"
    echo "🏥 Health Check: http://localhost:8080/health"
else
    echo "❌ Application failed to start properly"
    echo "📋 Checking logs..."
    docker-compose logs app
    exit 1
fi

echo "🎉 Deployment completed successfully!"

