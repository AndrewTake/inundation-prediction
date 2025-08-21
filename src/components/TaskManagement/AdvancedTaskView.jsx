import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  LinearProgress,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Grid,
  Avatar,
  AvatarGroup,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Menu,
  MenuItem
} from '@mui/material';
import {
  Timeline as TimelineIcon,
  Comment as CommentIcon,
  DataUsage as DataIcon,
  Assignment as ChecklistIcon,
  Attachment as AttachmentIcon,
  Schedule as ScheduleIcon,
  BugReport as BugIcon,
  Settings as SettingsIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Priority as PriorityIcon,
  MoreVert as MoreIcon,
  Add as AddIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';

const AdvancedTaskView = ({ task, onUpdateTask, onAddComment, onUpdateProgress }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [progressDialog, setProgressDialog] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [settingsMenu, setSettingsMenu] = useState(null);

  // タスクメタデータの初期値
  const [taskData, setTaskData] = useState({
    progress: task.completion_percentage || 0,
    estimatedHours: task.estimated_hours || 0,
    actualHours: task.actual_hours || 0,
    priority: task.priority || 'medium',
    assignees: task.assignees || [],
    tags: task.tags || [],
    dueDate: task.due_date || null,
    ...task
  });

  // タブの定義
  const tabs = [
    { label: '概要', icon: DataIcon, value: 'overview' },
    { label: 'コメント', icon: CommentIcon, value: 'comments' },
    { label: 'タイムライン', icon: TimelineIcon, value: 'timeline' },
    { label: 'チェックリスト', icon: ChecklistIcon, value: 'checklist' },
    { label: 'ファイル', icon: AttachmentIcon, value: 'files' },
    { label: 'バグ', icon: BugIcon, value: 'bugs' }
  ];

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleProgressUpdate = (newProgress) => {
    setTaskData(prev => ({ ...prev, progress: newProgress }));
    onUpdateProgress(task.id, newProgress);
    setProgressDialog(false);
  };

  const handleAddComment = () => {
    if (commentText.trim()) {
      onAddComment(task.id, {
        text: commentText,
        author: 'current-user',
        timestamp: new Date(),
        type: 'comment'
      });
      setCommentText('');
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: 'error',
      medium: 'warning',
      low: 'info'
    };
    return colors[priority] || 'default';
  };

  const getPriorityLabel = (priority) => {
    const labels = {
      high: '高',
      medium: '中',
      low: '低'
    };
    return labels[priority] || priority;
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
      {/* タスクヘッダー */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5" gutterBottom>
                {taskData.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {taskData.description}
              </Typography>
            </Box>
            <IconButton onClick={(e) => setSettingsMenu(e.currentTarget)}>
              <MoreIcon />
            </IconButton>
          </Box>

          {/* メタデータ表示 */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PriorityIcon fontSize="small" />
                <Typography variant="body2" color="text.secondary">優先度:</Typography>
                <Chip 
                  label={getPriorityLabel(taskData.priority)} 
                  color={getPriorityColor(taskData.priority)}
                  size="small" 
                />
              </Box>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TimeIcon fontSize="small" />
                <Typography variant="body2" color="text.secondary">
                  見積: {taskData.estimatedHours}h / 実績: {taskData.actualHours}h
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CalendarIcon fontSize="small" />
                <Typography variant="body2" color="text.secondary">
                  期限: {taskData.dueDate ? new Date(taskData.dueDate).toLocaleDateString('ja-JP') : '未設定'}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon fontSize="small" />
                <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 24, height: 24 } }}>
                  {taskData.assignees.map((assignee, index) => (
                    <Avatar key={index} sx={{ fontSize: 12 }}>
                      {assignee.name.charAt(0)}
                    </Avatar>
                  ))}
                </AvatarGroup>
              </Box>
            </Grid>
          </Grid>

          {/* 進捗バー */}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                進捗状況
              </Typography>
              <Button 
                size="small" 
                onClick={() => setProgressDialog(true)}
                startIcon={<EditIcon />}
              >
                更新
              </Button>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={taskData.progress} 
              sx={{ height: 8, borderRadius: 4 }}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {taskData.progress}% 完了
            </Typography>
          </Box>

          {/* タグ */}
          {taskData.tags && taskData.tags.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {taskData.tags.map((tag, index) => (
                <Chip key={index} label={tag} size="small" variant="outlined" />
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* タブナビゲーション */}
      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              return (
                <Tab
                  key={index}
                  icon={<Icon />}
                  iconPosition="start"
                  label={tab.label}
                />
              );
            })}
          </Tabs>
        </Box>

        <CardContent sx={{ minHeight: 400 }}>
          {/* 概要タブ */}
          {activeTab === 0 && (
            <TaskOverviewTab task={taskData} onUpdate={setTaskData} />
          )}

          {/* コメントタブ */}
          {activeTab === 1 && (
            <TaskCommentsTab 
              task={taskData} 
              commentText={commentText}
              setCommentText={setCommentText}
              onAddComment={handleAddComment}
            />
          )}

          {/* タイムラインタブ */}
          {activeTab === 2 && (
            <TaskTimelineTab task={taskData} />
          )}

          {/* チェックリストタブ */}
          {activeTab === 3 && (
            <TaskChecklistTab task={taskData} onUpdate={setTaskData} />
          )}

          {/* ファイルタブ */}
          {activeTab === 4 && (
            <TaskFilesTab task={taskData} />
          )}

          {/* バグタブ */}
          {activeTab === 5 && (
            <TaskBugsTab task={taskData} />
          )}
        </CardContent>
      </Card>

      {/* 進捗更新ダイアログ */}
      <Dialog open={progressDialog} onClose={() => setProgressDialog(false)}>
        <DialogTitle>進捗を更新</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, mb: 4 }}>
            <Typography gutterBottom>進捗率: {taskData.progress}%</Typography>
            <input
              type="range"
              min="0"
              max="100"
              value={taskData.progress}
              onChange={(e) => setTaskData(prev => ({ ...prev, progress: parseInt(e.target.value) }))}
              style={{ width: '100%', margin: '10px 0' }}
            />
            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <Button onClick={() => handleProgressUpdate(0)} size="small">0%</Button>
              <Button onClick={() => handleProgressUpdate(25)} size="small">25%</Button>
              <Button onClick={() => handleProgressUpdate(50)} size="small">50%</Button>
              <Button onClick={() => handleProgressUpdate(75)} size="small">75%</Button>
              <Button onClick={() => handleProgressUpdate(100)} size="small">100%</Button>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button onClick={() => setProgressDialog(false)}>キャンセル</Button>
            <Button 
              variant="contained" 
              onClick={() => handleProgressUpdate(taskData.progress)}
            >
              更新
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      {/* 設定メニュー */}
      <Menu
        anchorEl={settingsMenu}
        open={Boolean(settingsMenu)}
        onClose={() => setSettingsMenu(null)}
      >
        <MenuItem onClick={() => setSettingsMenu(null)}>
          <SettingsIcon sx={{ mr: 1 }} fontSize="small" />
          タスク設定
        </MenuItem>
        <MenuItem onClick={() => setSettingsMenu(null)}>
          <PersonIcon sx={{ mr: 1 }} fontSize="small" />
          担当者変更
        </MenuItem>
        <MenuItem onClick={() => setSettingsMenu(null)}>
          <CalendarIcon sx={{ mr: 1 }} fontSize="small" />
          期限変更
        </MenuItem>
      </Menu>
    </Box>
  );
};

// 概要タブコンポーネント
const TaskOverviewTab = ({ task, onUpdate }) => (
  <Box>
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>基本情報</Typography>
            <List dense>
              <ListItem>
                <ListItemText primary="ステータス" secondary={task.status} />
              </ListItem>
              <ListItem>
                <ListItemText primary="作成日" secondary={task.created_at ? new Date(task.created_at).toLocaleDateString('ja-JP') : '不明'} />
              </ListItem>
              <ListItem>
                <ListItemText primary="更新日" secondary={task.updated_at ? new Date(task.updated_at).toLocaleDateString('ja-JP') : '不明'} />
              </ListItem>
              <ListItem>
                <ListItemText primary="階層レベル" secondary={`Level ${task.level}`} />
              </ListItem>
            </List>
          </CardContent>
        </Card>
      </Grid>
      
      <Grid item xs={12} md={6}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>作業時間</Typography>
            <List dense>
              <ListItem>
                <ListItemText primary="見積時間" secondary={`${task.estimatedHours}時間`} />
              </ListItem>
              <ListItem>
                <ListItemText primary="実績時間" secondary={`${task.actualHours}時間`} />
              </ListItem>
              <ListItem>
                <ListItemText 
                  primary="効率" 
                  secondary={`${task.estimatedHours > 0 ? Math.round((task.actualHours / task.estimatedHours) * 100) : 0}%`} 
                />
              </ListItem>
            </List>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  </Box>
);

// コメントタブコンポーネント
const TaskCommentsTab = ({ task, commentText, setCommentText, onAddComment }) => (
  <Box>
    <Box sx={{ mb: 3 }}>
      <TextField
        fullWidth
        multiline
        rows={3}
        placeholder="コメントを入力..."
        value={commentText}
        onChange={(e) => setCommentText(e.target.value)}
        sx={{ mb: 2 }}
      />
      <Button 
        variant="contained" 
        onClick={onAddComment}
        disabled={!commentText.trim()}
        startIcon={<AddIcon />}
      >
        コメント追加
      </Button>
    </Box>
    
    <Divider sx={{ mb: 2 }} />
    
    <List>
      {(task.comments || []).map((comment, index) => (
        <ListItem key={index} alignItems="flex-start">
          <Avatar sx={{ mr: 2 }}>
            {comment.author.charAt(0).toUpperCase()}
          </Avatar>
          <ListItemText
            primary={comment.author}
            secondary={
              <Box>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {comment.text}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true, locale: ja })}
                </Typography>
              </Box>
            }
          />
        </ListItem>
      ))}
      {(!task.comments || task.comments.length === 0) && (
        <ListItem>
          <ListItemText 
            primary="まだコメントはありません" 
            secondary="最初のコメントを追加してください" 
          />
        </ListItem>
      )}
    </List>
  </Box>
);

// タイムラインタブコンポーネント  
const TaskTimelineTab = ({ task }) => (
  <Box>
    <Typography variant="h6" gutterBottom>作業履歴</Typography>
    <List>
      {(task.timeline || []).map((event, index) => (
        <ListItem key={index}>
          <ListItemIcon>
            <TimelineIcon />
          </ListItemIcon>
          <ListItemText
            primary={event.action}
            secondary={event.timestamp ? formatDistanceToNow(new Date(event.timestamp), { addSuffix: true, locale: ja }) : ''}
          />
        </ListItem>
      ))}
      {(!task.timeline || task.timeline.length === 0) && (
        <ListItem>
          <ListItemText primary="履歴はまだありません" />
        </ListItem>
      )}
    </List>
  </Box>
);

// チェックリストタブコンポーネント
const TaskChecklistTab = ({ task, onUpdate }) => (
  <Box>
    <Typography variant="h6" gutterBottom>チェックリスト</Typography>
    <Button startIcon={<AddIcon />} sx={{ mb: 2 }}>
      項目を追加
    </Button>
    <List>
      {(task.checklist || []).map((item, index) => (
        <ListItem key={index}>
          <ListItemIcon>
            <input type="checkbox" checked={item.completed} />
          </ListItemIcon>
          <ListItemText primary={item.text} />
        </ListItem>
      ))}
      {(!task.checklist || task.checklist.length === 0) && (
        <ListItem>
          <ListItemText primary="チェックリスト項目はまだありません" />
        </ListItem>
      )}
    </List>
  </Box>
);

// ファイルタブコンポーネント
const TaskFilesTab = ({ task }) => (
  <Box>
    <Typography variant="h6" gutterBottom>添付ファイル</Typography>
    <Button startIcon={<AttachmentIcon />} sx={{ mb: 2 }}>
      ファイルをアップロード
    </Button>
    <List>
      {(task.attachments || []).map((file, index) => (
        <ListItem key={index}>
          <ListItemIcon>
            <AttachmentIcon />
          </ListItemIcon>
          <ListItemText 
            primary={file.name} 
            secondary={`${file.size} - ${file.uploadDate}`}
          />
        </ListItem>
      ))}
      {(!task.attachments || task.attachments.length === 0) && (
        <ListItem>
          <ListItemText primary="添付ファイルはありません" />
        </ListItem>
      )}
    </List>
  </Box>
);

// バグタブコンポーネント
const TaskBugsTab = ({ task }) => (
  <Box>
    <Typography variant="h6" gutterBottom>バグレポート</Typography>
    <Button startIcon={<BugIcon />} color="error" sx={{ mb: 2 }}>
      バグを報告
    </Button>
    <List>
      {(task.bugs || []).map((bug, index) => (
        <ListItem key={index}>
          <ListItemIcon>
            <BugIcon color="error" />
          </ListItemIcon>
          <ListItemText 
            primary={bug.title}
            secondary={`${bug.severity} - ${bug.status}`}
          />
        </ListItem>
      ))}
      {(!task.bugs || task.bugs.length === 0) && (
        <ListItem>
          <ListItemText primary="報告されたバグはありません" />
        </ListItem>
      )}
    </List>
  </Box>
);

export default AdvancedTaskView;