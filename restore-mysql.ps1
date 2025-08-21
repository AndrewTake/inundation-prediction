# MySQL復元スクリプト
# 使用方法: .\restore-mysql.ps1 [バックアップファイル名]

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile,
    [string]$BackupDir = ".\backups"
)

# バックアップファイルの存在確認
$fullPath = if ([System.IO.Path]::IsPathRooted($BackupFile)) {
    $BackupFile
} else {
    Join-Path $BackupDir $BackupFile
}

if (!(Test-Path $fullPath)) {
    Write-Host "❌ バックアップファイルが見つかりません: $fullPath"
    Write-Host "利用可能なバックアップファイル:"
    Get-ChildItem -Path $BackupDir -Filter "inundation_db_*.sql" | 
    ForEach-Object { Write-Host "  - $($_.Name)" }
    exit 1
}

Write-Host "MySQL復元を開始します..."
Write-Host "ファイル: $fullPath"

# 確認プロンプト
$confirm = Read-Host "現在のデータベースが上書きされます。続行しますか？ (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "復元をキャンセルしました"
    exit 0
}

try {
    # 復元前のバックアップ作成（安全のため）
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $preRestoreBackup = "$BackupDir\pre_restore_$timestamp.sql"
    Write-Host "復元前のバックアップを作成中: $preRestoreBackup"
    
    docker-compose exec -T db mysqldump -u inundation_user -pinundation_password inundation_db > $preRestoreBackup
    
    # データベース復元
    Write-Host "データベースを復元中..."
    Get-Content $fullPath | docker-compose exec -T db mysql -u inundation_user -pinundation_password inundation_db
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 復元が完了しました"
        Write-Host "復元前のバックアップ: $preRestoreBackup"
        
        # 復元後のデータ確認
        Write-Host "復元後のデータ確認:"
        docker-compose exec db mysql -u inundation_user -pinundation_password -e "USE inundation_db; SELECT COUNT(*) AS projects FROM projects; SELECT COUNT(*) AS tasks FROM tasks;"
        
    } else {
        Write-Host "❌ 復元に失敗しました"
        exit 1
    }
    
} catch {
    Write-Host "❌ エラーが発生しました: $_"
    exit 1
}

Write-Host "復元処理が完了しました"
