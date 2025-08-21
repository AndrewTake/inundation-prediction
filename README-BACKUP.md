# MySQL バックアップ・復元ガイド

## 概要
このガイドでは、Inundation PredictionアプリのMySQLデータを確実に保護し、必要時に復元する方法を説明します。

## ファイル構成
- `backup-mysql.ps1` - 手動バックアップスクリプト
- `restore-mysql.ps1` - 復元スクリプト
- `setup-scheduled-backup.ps1` - 定期バックアップ設定
- `backups/` - バックアップファイル保存ディレクトリ

## 基本的な保護策

### 1. Dockerボリュームの固定化
```yaml
# docker-compose.yml
volumes:
  mysql_data:
    name: inundation_mysql_data  # 固定名で永続化
```

### 2. 危険なコマンドを避ける
```bash
# ❌ 絶対に実行しない
docker compose down -v          # ボリューム削除
docker volume prune             # 未使用ボリューム削除
docker system prune -a          # 全削除

# ✅ 安全なコマンド
docker compose down             # コンテナ停止（ボリューム保持）
docker compose up -d            # 再起動
```

## 手動バックアップ

### 即座にバックアップ
```powershell
.\backup-mysql.ps1
```

### カスタム設定でバックアップ
```powershell
.\backup-mysql.ps1 -BackupDir "C:\MyBackups" -KeepDays 30
```

## 復元手順

### 1. 利用可能なバックアップを確認
```powershell
Get-ChildItem .\backups\inundation_db_*.sql
```

### 2. 特定のバックアップから復元
```powershell
.\restore-mysql.ps1 inundation_db_20250821_220000.sql
```

### 3. 復元後の確認
```powershell
docker-compose exec db mysql -u inundation_user -pinundation_password -e "USE inundation_db; SELECT COUNT(*) FROM projects; SELECT COUNT(*) FROM tasks;"
```

## 自動バックアップ設定

### 1. 管理者権限でPowerShellを開く

### 2. 定期バックアップタスクを作成
```powershell
.\setup-scheduled-backup.ps1
```

### 3. 設定確認
- タスクスケジューラー > タスクスケジューラーライブラリ > InundationMySQLBackup
- 毎日午前2:00に自動実行

## クラウドバックアップ（推奨）

### OneDrive同期
1. `backups/` フォルダをOneDriveに同期
2. 自動でクラウドにアップロード

### Google Drive同期
1. Google Drive for Desktopをインストール
2. `backups/` フォルダをGoogle Driveに同期

## 緊急時の復旧手順

### 1. Dockerボリュームが消失した場合
```powershell
# 最新のバックアップを確認
Get-ChildItem .\backups\inundation_db_*.sql | Sort-Object LastWriteTime -Descending | Select-Object -First 1

# 復元実行
.\restore-mysql.ps1 [最新のバックアップファイル名]
```

### 2. アプリが起動しない場合
```powershell
# コンテナ再作成
docker compose down
docker compose up -d --build

# 復元実行
.\restore-mysql.ps1 [バックアップファイル名]
```

### 3. データが破損した場合
```powershell
# 破損前のバックアップから復元
.\restore-mysql.ps1 [破損前のバックアップファイル名]
```

## ベストプラクティス

### 1. 定期確認
- 週1回：バックアップファイルの存在確認
- 月1回：復元テストの実行
- 月1回：古いバックアップファイルの整理

### 2. バックアップ戦略
- **日次バックアップ**: 毎日自動実行
- **週次バックアップ**: 手動で重要データ確認後
- **月次バックアップ**: 長期保存用（別場所にコピー）

### 3. セキュリティ
- バックアップファイルのアクセス権限制限
- クラウド同期時の暗号化確認
- 定期的なパスワード変更

## トラブルシューティング

### バックアップが失敗する場合
```powershell
# Dockerコンテナの状態確認
docker-compose ps

# MySQL接続テスト
docker-compose exec db mysql -u inundation_user -pinundation_password -e "SELECT 1;"
```

### 復元が失敗する場合
```powershell
# バックアップファイルの整合性確認
Get-Content .\backups\[ファイル名].sql | Select-Object -First 10

# データベースの状態確認
docker-compose exec db mysql -u inundation_user -pinundation_password -e "SHOW DATABASES;"
```

## 監視とアラート

### バックアップ失敗の検知
```powershell
# バックアップスクリプトに追加可能
if ($LASTEXITCODE -ne 0) {
    # メール送信やSlack通知
    Write-Host "バックアップが失敗しました"
}
```

このガイドに従うことで、データの安全性を最大限に高めることができます。
