# 定期バックアップ設定スクリプト
# 管理者権限で実行してください

param(
    [string]$BackupScriptPath = ".\backup-mysql.ps1",
    [string]$TaskName = "InundationMySQLBackup",
    [string]$Schedule = "Daily"
)

# 管理者権限チェック
if (-NOT ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")) {
    Write-Host "❌ このスクリプトは管理者権限で実行する必要があります"
    exit 1
}

# バックアップスクリプトの存在確認
if (!(Test-Path $BackupScriptPath)) {
    Write-Host "❌ バックアップスクリプトが見つかりません: $BackupScriptPath"
    exit 1
}

try {
    # 既存のタスクを削除（存在する場合）
    $existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if ($existingTask) {
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
        Write-Host "既存のタスクを削除しました: $TaskName"
    }
    
    # 新しいタスクを作成
    $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-ExecutionPolicy Bypass -File `"$BackupScriptPath`""
    $trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
    
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description "MySQL自動バックアップ - 毎日午前2時に実行"
    
    Write-Host "✅ 定期バックアップタスクを作成しました"
    Write-Host "タスク名: $TaskName"
    Write-Host "実行時間: 毎日午前2:00"
    Write-Host "スクリプト: $BackupScriptPath"
    
    # タスクの確認
    $task = Get-ScheduledTask -TaskName $TaskName
    Write-Host "タスク状態: $($task.State)"
    
} catch {
    Write-Host "❌ タスク作成に失敗しました: $_"
    exit 1
}

Write-Host "定期バックアップ設定が完了しました"
Write-Host "タスクスケジューラーで確認できます: タスクスケジューラー > タスクスケジューラーライブラリ > $TaskName"
