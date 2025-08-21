import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Button,
  IconButton,
  TextField,
  Slider,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
  LinearProgress,
  Divider,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Link as LinkIcon,
  Comment as CommentIcon,
  Timeline as TimelineIcon,
  TrendingUp as ProgressIcon,
  AccessTime as TimeIcon
} from '@mui/icons-material';
import { apiClient } from '../api/client';
import { getCurrentUser } from '../utils/userUtils';

const TaskDetail = ({ 
  projectId, 
  taskId, 
  taskPath = null, 
  onTaskUpdate = () => {},
  onClose = () => {} 
}) => {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  
  // 編集状態
  const [editForm, setEditForm] = useState({});
  const [progressValue, setProgressValue] = useState(0);
  
  // コメント関連
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  
  // リンク関連
  const [links, setLinks] = useState([]);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [newLink, setNewLink] = useState({ url: '', title: '', description: '' });
  const [addingLink, setAddingLink] = useState(false);
  
  // 活動ログ
  const [activityLog, setActivityLog] = useState([]);
  
  // 通知
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  
  // ユーザー情報
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    // ユーザー情報を初期化
    const user = getCurrentUser();
    setCurrentUser(user);
    
    if (projectId && taskId) {
      loadTaskDetail();
    }
  }, [projectId, taskId, taskPath]);

  const loadTaskDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      // タスク詳細を取得
      const taskData = await apiClient.getTask(projectId, taskId);
      setTask(taskData);
      setProgressValue(taskData.completion_percentage || 0);
      setEditForm({
        title: taskData.title,
        description: taskData.description || '',
        status: taskData.status
      });

      // コメント、リンク、活動ログを並行取得（エラーがあってもメイン機能に影響しない）
      try {
        await Promise.allSettled([
          loadComments(),
          loadLinks(),
          loadActivityLog()
        ]);
      } catch (err) {
        console.warn('Some extended features failed to load:', err);
      }

    } catch (err) {
      console.error('Error loading task detail:', err);
      setError('タスク詳細の読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      const response = await apiClient.getTaskComments(projectId, taskId);
      setComments(response.comments || []);
    } catch (err) {
      console.warn('Failed to load comments:', err);
      // フォールバック：空の配列を設定
      setComments([]);
    }
  };

  const loadLinks = async () => {
    try {
      const response = await apiClient.getTaskLinks(projectId, taskId);
      setLinks(response.links || []);
    } catch (err) {
      console.warn('Failed to load links:', err);
      // フォールバック：空の配列を設定
      setLinks([]);
    }
  };

  const loadActivityLog = async () => {
    try {
      // 既存のログメソッドを使用
      const response = await apiClient.getTaskLogs(projectId, taskId);
      setActivityLog(response.logs || []);
    } catch (err) {
      console.warn('Failed to load activity log:', err);
      // フォールバック：空の配列を設定
      setActivityLog([]);
    }
  };

  const handleSaveProgress = async () => {
    try {
      // 進捗率に基づく自動ステータス更新の計算
      let newStatus = task.status;
      if (progressValue === 0) {
        newStatus = 'todo';
      } else if (progressValue === 100) {
        newStatus = 'completed';
      } else if (progressValue >= 1 && progressValue <= 99) {
        newStatus = 'in_progress';
      }

      // 既存のupdateTaskメソッドを使用して進捗を更新
      const taskData = {
        completion_percentage: progressValue,
        updated_at: new Date().toISOString()
      };

      const updatedTask = await apiClient.updateTask(projectId, taskId, taskData);
      
      // タスクデータを更新（ステータスも含む）
      setTask({ ...task, completion_percentage: progressValue, status: newStatus });
      
      // ログを追加（進捗変更ログ）- バックエンドが対応していない場合はスキップ
      try {
        const userName = currentUser?.name || 'ユーザー';
        await apiClient.addTaskLog(projectId, taskId, {
          type: 'progress_update',
          description: `${userName}が進捗を${task.completion_percentage || 0}%から${progressValue}%に更新しました`,
          extra_data: {
            old_progress: task.completion_percentage || 0,
            new_progress: progressValue,
            user_name: userName,
            user_id: currentUser?.id
          }
        });
        
        // 活動ログを再読み込み
        await loadActivityLog();
      } catch (logErr) {
        console.warn('Progress logging not available on backend:', logErr);
        // ログ機能が利用できない場合でも続行
      }
      
      setNotification({
        open: true,
        message: '進捗が更新されました',
        severity: 'success'
      });

      onTaskUpdate({ ...task, completion_percentage: progressValue, status: newStatus });

    } catch (err) {
      console.error('Error updating progress:', err);
      setNotification({
        open: true,
        message: '進捗の更新に失敗しました: ' + err.message,
        severity: 'error'
      });
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    try {
      setAddingComment(true);
      
      const userName = currentUser?.name || 'ユーザー';
      const commentData = {
        content: newComment,
        author_name: userName,
        author_id: currentUser?.id,
        created_at: new Date().toISOString()
      };

      const response = await apiClient.addTaskComment(projectId, taskId, commentData);
      
      setComments(prev => [...prev, response]);
      setNewComment('');
      
      // 活動ログを再読み込み
      await loadActivityLog();

      setNotification({
        open: true,
        message: 'コメントが追加されました',
        severity: 'success'
      });

    } catch (err) {
      console.error('Error adding comment:', err);
      setNotification({
        open: true,
        message: 'コメントの追加に失敗しました: ' + err.message,
        severity: 'error'
      });
    } finally {
      setAddingComment(false);
    }
  };

  const handleAddLink = async () => {
    if (!newLink.url.trim()) return;

    try {
      setAddingLink(true);
      
      const userName = currentUser?.name || 'ユーザー';
      const linkData = {
        url: newLink.url,
        title: newLink.title || newLink.url,
        description: newLink.description,
        author_name: userName,
        author_id: currentUser?.id,
        created_at: new Date().toISOString()
      };

      const response = await apiClient.addTaskLink(projectId, taskId, linkData);
      
      setLinks(prev => [...prev, response]);
      setNewLink({ url: '', title: '', description: '' });
      setShowLinkDialog(false);
      
      // 活動ログを再読み込み
      await loadActivityLog();

      setNotification({
        open: true,
        message: 'リンクが追加されました',
        severity: 'success'
      });

    } catch (err) {
      console.error('Error adding link:', err);
      setNotification({
        open: true,
        message: 'リンクの追加に失敗しました: ' + err.message,
        severity: 'error'
      });
    } finally {
      setAddingLink(false);
    }
  };

  const handleDeleteTask = async () => {
    // 開発モードのみで削除可能
    const isDevelopment = import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true';
    if (!isDevelopment) {
      setNotification({
        open: true,
        message: '削除機能は開発モードでのみ利用可能です',
        severity: 'warning'
      });
      return;
    }

    if (window.confirm(`タスク「${task.title}」を削除しますか？\n※この操作は取り消せません。`)) {
      try {
        await apiClient.deleteTask(projectId, taskId);
        
        setNotification({
          open: true,
          message: 'タスクが削除されました',
          severity: 'success'
        });

        // 削除後に前のページに戻る
        setTimeout(() => {
          onClose();
        }, 1500);
      } catch (err) {
        console.error('Error deleting task:', err);
        setNotification({
          open: true,
          message: 'タスクの削除に失敗しました: ' + err.message,
          severity: 'error'
        });
      }
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'progress': return <ProgressIcon color="primary" />;
      case 'comment': return <CommentIcon color="secondary" />;
      case 'link': return <LinkIcon color="info" />;
      case 'status': return <TimelineIcon color="warning" />;
      default: return <TimeIcon color="disabled" />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          タスク詳細を読み込み中...
        </Typography>
        <LinearProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  if (!task) return null;

  return (
    <Box sx={{ p: 3 }}>
      {/* タスクヘッダー */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <Typography variant="h5" gutterBottom>
              {task.title}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <Chip 
                label={task.status} 
                color={
                  task.status === 'completed' ? 'success' :
                  task.status === 'in_progress' ? 'warning' : 'secondary'
                }
              />
              <Chip label={`Level ${task.level}`} variant="outlined" />
            </Box>
            {task.description && (
              <Typography variant="body2" color="text.secondary" paragraph>
                {task.description}
              </Typography>
            )}
            
            {/* 削除ボタン（開発モードのみ） */}
            {(import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true') && (
              <Box sx={{ mt: 2 }}>
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  startIcon={<DeleteIcon />}
                  onClick={handleDeleteTask}
                  sx={{
                    opacity: 0.7,
                    '&:hover': {
                      opacity: 1
                    }
                  }}
                >
                  タスクを削除
                </Button>
              </Box>
            )}
          </Grid>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  進捗率
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {currentUser?.name || 'ユーザー'}が更新
                </Typography>
                <Box sx={{ mb: 2 }}>
                  <LinearProgress 
                    variant="determinate" 
                    value={progressValue} 
                    sx={{ height: 10, borderRadius: 1 }}
                  />
                  <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                    {progressValue}%
                  </Typography>
                </Box>
                <Slider
                  value={progressValue}
                  onChange={(e, value) => setProgressValue(value)}
                  valueLabelDisplay="auto"
                  marks={[
                    { value: 0, label: 'Todo' },
                    { value: 50, label: '進行中' },
                    { value: 100, label: '完了' }
                  ]}
                  sx={{ mb: 2 }}
                />
                
                <Button 
                  fullWidth 
                  variant="contained" 
                  onClick={handleSaveProgress}
                  disabled={progressValue === task.completion_percentage}
                >
                  進捗を保存
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* タブ */}
      <Paper sx={{ mb: 2 }}>
        <Tabs value={activeTab} onChange={(e, value) => setActiveTab(value)}>
          <Tab label="コメント" icon={<CommentIcon />} />
          <Tab label="リンク" icon={<LinkIcon />} />
          <Tab label="活動ログ" icon={<TimelineIcon />} />
        </Tabs>
      </Paper>

      {/* タブコンテンツ */}
      <Paper sx={{ p: 3 }}>
        {/* コメントタブ */}
        {activeTab === 0 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              コメント ({comments.length})
            </Typography>
            
            {/* 新しいコメント入力 */}
            <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'grey.200', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <CommentIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="body2" color="primary">
                  {currentUser?.name || 'ユーザー'}としてコメントを投稿
                </Typography>
              </Box>
              <TextField
                fullWidth
                multiline
                rows={3}
                placeholder="コメントを入力..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                variant="outlined"
              />
              <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="contained"
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || addingComment}
                  startIcon={<AddIcon />}
                >
                  {addingComment ? '投稿中...' : 'コメント投稿'}
                </Button>
              </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* コメント一覧 */}
            {comments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                まだコメントはありません
              </Typography>
            ) : (
              <List>
                {comments.map((comment, index) => (
                  <ListItem key={comment.id || index} divider>
                    <ListItemIcon>
                      <CommentIcon color="secondary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={comment.content}
                      secondary={
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            {comment.author_name || currentUser?.name || 'ユーザー'} · {formatDateTime(comment.created_at)}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        )}

        {/* リンクタブ */}
        {activeTab === 1 && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                リンク ({links.length})
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setShowLinkDialog(true)}
              >
                リンク追加
              </Button>
            </Box>

            {/* リンク一覧 */}
            {links.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                まだリンクはありません
              </Typography>
            ) : (
              <List>
                {links.map((link, index) => (
                  <ListItem key={link.id || index} divider>
                    <ListItemIcon>
                      <LinkIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <a 
                          href={link.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ textDecoration: 'none', color: 'inherit' }}
                        >
                          {link.title}
                        </a>
                      }
                      secondary={
                        <Box>
                          {link.description && (
                            <Typography variant="body2" paragraph>
                              {link.description}
                            </Typography>
                          )}
                          <Typography variant="caption" color="text.secondary">
                            {link.author_name || currentUser?.name || 'ユーザー'} · {formatDateTime(link.created_at)}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        )}

        {/* 活動ログタブ */}
        {activeTab === 2 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              活動ログ ({activityLog.length})
            </Typography>

            {activityLog.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                活動ログはありません
              </Typography>
            ) : (
              <List>
                {activityLog.map((activity, index) => {
                  // ユーザー情報をextra_dataから取得
                  const userName = activity.extra_data?.user_name || 'ユーザー';
                  const activityDescription = activity.description || activity.content;
                  
                  return (
                    <ListItem key={activity.id || index} divider>
                      <ListItemIcon>
                        {getActivityIcon(activity.type)}
                      </ListItemIcon>
                      <ListItemText
                        primary={activityDescription}
                        secondary={
                          <Box>
                            <Typography variant="caption" color="text.secondary">
                              {userName} · {formatDateTime(activity.created_at)}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Box>
        )}
      </Paper>

      {/* リンク追加ダイアログ */}
      <Dialog open={showLinkDialog} onClose={() => setShowLinkDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>新しいリンクを追加</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="URL *"
              value={newLink.url}
              onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
              sx={{ mb: 2 }}
              placeholder="https://example.com"
            />
            <TextField
              fullWidth
              label="タイトル"
              value={newLink.title}
              onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
              sx={{ mb: 2 }}
              placeholder="リンクのタイトル（省略可）"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="説明"
              value={newLink.description}
              onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
              placeholder="リンクの説明（省略可）"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowLinkDialog(false)}>
            キャンセル
          </Button>
          <Button
            variant="contained"
            onClick={handleAddLink}
            disabled={!newLink.url.trim() || addingLink}
          >
            追加
          </Button>
        </DialogActions>
      </Dialog>

      {/* 通知スナックバー */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification({ ...notification, open: false })}
      >
        <Alert severity={notification.severity} onClose={() => setNotification({ ...notification, open: false })}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default TaskDetail;