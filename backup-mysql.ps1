# MySQL自動バックアップスクリプト
# 使用方法: .\backup-mysql.ps1

param(
    [string]$BackupDir = ".\backups",
    [int]$KeepDays = 7
)

# バックアップディレクトリ作成
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir
    Write-Host "バックアップディレクトリを作成しました: $BackupDir"
}

# タイムスタンプ付きファイル名
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = "$BackupDir\inundation_db_$timestamp.sql"

Write-Host "MySQLバックアップを開始します..."
Write-Host "ファイル: $backupFile"

try {
    # Dockerコンテナ内でmysqldump実行
    docker-compose exec -T db mysqldump -u inundation_user -pinundation_password inundation_db > $backupFile
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ バックアップが完了しました: $backupFile"
        
        # ファイルサイズ表示
        $fileSize = (Get-Item $backupFile).Length
        $fileSizeMB = [math]::Round($fileSize / 1MB, 2)
        Write-Host "ファイルサイズ: $fileSizeMB MB"
        
        # 古いバックアップファイル削除
        $cutoffDate = (Get-Date).AddDays(-$KeepDays)
        Get-ChildItem -Path $BackupDir -Filter "inundation_db_*.sql" | 
        Where-Object { $_.LastWriteTime -lt $cutoffDate } | 
        ForEach-Object {
            Remove-Item $_.FullName
            Write-Host "古いバックアップを削除しました: $($_.Name)"
        }
        
    } else {
        Write-Host "❌ バックアップに失敗しました"
        exit 1
    }
    
} catch {
    Write-Host "❌ エラーが発生しました: $_"
    exit 1
}

Write-Host "バックアップ処理が完了しました"
