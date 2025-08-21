@echo off
echo 🚀 Starting Inundation Prediction App locally...

REM フロントエンドのビルド
echo 📦 Building frontend...
call npm run build:prod

REM バックエンドの起動
echo 🔧 Starting backend...
cd backend
python main.py

