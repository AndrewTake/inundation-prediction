import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Container, 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon,
  Chip,
  CircularProgress,
  Alert,
  Button,
  AppBar,
  Toolbar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Snackbar,
  LinearProgress,
} from '@mui/material';
import { 
  Assignment as TaskIcon, 
  ArrowBack as BackIcon,
  Add as AddIcon,
  Close as CloseIcon,
  AccountTree as HierarchyIcon,
  BubbleChart as DiagramIcon,
  Search as SearchIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { apiClient } from '../api/client';

const SimpleTaskPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  
  const [tasks, setTasks] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  // タスクフォームの状態
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    estimatedHours: '',
    level: 0,
    parent_id: null
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!projectId) {
        setError('Project ID is missing');
        setLoading(false);
        return;
      }

      try {
        console.log('Fetching project and tasks for:', projectId);
        setLoading(true);
        
        // プロジェクト情報を取得
        const projectData = await apiClient.getProject(projectId);
        console.log('Project data:', projectData);
        setProject(projectData);
        
        // タスクを取得
        const tasksData = await apiClient.getTasks(projectId);
        console.log('Tasks data:', tasksData);
        const taskList = tasksData.tasks || [];
        setTasks(taskList);
        
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [projectId]);


  const handleDeleteTask = async (taskId, taskTitle) => {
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

    if (window.confirm(`タスク「${taskTitle}」を削除しますか？\n※この操作は取り消せません。`)) {
      try {
        await apiClient.deleteTask(projectId, taskId);
        
        // タスクリストから削除
        const updatedTasks = tasks.filter(task => task.id !== taskId);
        setTasks(updatedTasks);
        
        setNotification({
          open: true,
          message: 'タスクが削除されました',
          severity: 'success'
        });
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

  const getStatusColor = (status) => {
    const colors = {
      todo: 'default',
      in_progress: 'primary',
      completed: 'success',
      blocked: 'error'
    };
    return colors[status] || 'default';
  };

  const getStatusLabel = (status) => {
    const labels = {
      todo: '未着手',
      in_progress: '進行中', 
      completed: '完了',
      blocked: 'ブロック中'
    };
    return labels[status] || status;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: 'error',
      medium: 'warning',
      low: 'info'
    };
    return colors[priority] || 'default';
  };

  const handleTaskClick = (task) => {
    console.log('Task clicked:', task);
    navigate(`/projects/${projectId}/tasks/${task.id}`);
  };

  const handleTaskFormChange = (field, value) => {
    setTaskForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCreateTask = async () => {
    if (!taskForm.title.trim()) {
      setNotification({ 
        open: true, 
        message: 'タスクタイトルは必須です', 
        severity: 'error' 
      });
      return;
    }

    try {
      setSubmitting(true);
      
      const taskData = {
        title: taskForm.title,
        description: taskForm.description,
        status: 'todo',
        level: parseInt(taskForm.level),
        parent_id: taskForm.parent_id,
        metadata: {
          priority: taskForm.priority,
          estimated_hours: parseFloat(taskForm.estimatedHours) || 0,
          extensions: ['description', 'comments', 'timeline']
        }
      };

      console.log('Creating task:', taskData);
      const newTask = await apiClient.createTask(projectId, taskData);
      console.log('Task created:', newTask);

      // タスクリストを更新
      const updatedTasks = [...tasks, newTask];
      setTasks(updatedTasks);
      
      // フォームをリセット
      setTaskForm({
        title: '',
        description: '',
        priority: 'medium',
        estimatedHours: '',
        level: 0,
        parent_id: null
      });
      
      setShowTaskForm(false);
      setNotification({ 
        open: true, 
        message: 'タスクが正常に作成されました', 
        severity: 'success' 
      });

    } catch (err) {
      console.error('Error creating task:', err);
      setNotification({ 
        open: true, 
        message: `タスク作成エラー: ${err.message}`, 
        severity: 'error' 
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <Box textAlign="center">
            <CircularProgress size={60} />
            <Typography variant="h6" sx={{ mt: 2 }}>
              タスクを読み込み中...
            </Typography>
          </Box>
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          エラー: {error}
        </Alert>
        <Button 
          variant="contained" 
          onClick={() => navigate('/projects')}
          startIcon={<BackIcon />}
        >
          プロジェクト一覧に戻る
        </Button>
      </Container>
    );
  }

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* ヘッダー */}
      <AppBar position="static">
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => navigate('/projects')}
            sx={{ mr: 2 }}
          >
            <BackIcon />
          </IconButton>
          <TaskIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {project?.name || 'プロジェクト'}
          </Typography>
          <Button 
            color="inherit" 
            startIcon={<DiagramIcon />}
            onClick={() => navigate(`/projects/${projectId}/diagram`)}
            sx={{ mr: 1 }}
          >
            ダイアグラム
          </Button>
          <Button 
            color="inherit" 
            startIcon={<HierarchyIcon />}
            onClick={() => navigate(`/projects/${projectId}/task-hierarchy`)}
            sx={{ mr: 1 }}
          >
            階層表示
          </Button>
          <Button 
            color="inherit" 
            startIcon={<SearchIcon />}
            onClick={() => navigate(`/projects/${projectId}/search`)}
            sx={{ mr: 1 }}
          >
            検索
          </Button>
          <Button 
            color="inherit" 
            startIcon={<AddIcon />}
            onClick={() => setShowTaskForm(true)}
          >
            タスク追加
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* プロジェクト情報 */}
        {project && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h5" gutterBottom>
                {project.name}
              </Typography>
              {project.description && (
                <Typography variant="body2" color="text.secondary" paragraph>
                  {project.description}
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Chip label={`${tasks.length} タスク`} color="primary" />
                <Chip 
                  label={`${tasks.filter(t => t.status === 'completed').length} 完了`} 
                  color="success" 
                />
              </Box>
            </CardContent>
          </Card>
        )}


        {/* タスク一覧 */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            タスク一覧
          </Typography>
        </Box>
        
        {tasks.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <TaskIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                まだタスクがありません
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                最初のタスクを作成してプロジェクトを始めましょう
              </Typography>
              <Button 
                variant="contained" 
                startIcon={<AddIcon />}
                onClick={() => setShowTaskForm(true)}
              >
                最初のタスクを作成
              </Button>
            </CardContent>
          </Card>
        ) : (
          <List>
            {tasks.map((task, index) => (
              <Card key={task.id} sx={{ mb: 1 }}>
                <ListItem 
                  sx={{ py: 2, display: 'flex', alignItems: 'flex-start' }}
                >
                  <Box 
                    sx={{ flexGrow: 1, cursor: 'pointer' }}
                    onClick={() => handleTaskClick(task)}
                  >
                    <ListItemIcon>
                      <TaskIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">
                            {task.title}
                          </Typography>
                          <Chip 
                            label={getStatusLabel(task.status)} 
                            color={getStatusColor(task.status)}
                            size="small"
                          />
                          {task.metadata?.priority && (
                            <Chip 
                              label={`優先度: ${task.metadata.priority}`} 
                              color={getPriorityColor(task.metadata.priority)}
                              size="small"
                              variant="outlined"
                            />
                          )}
                          {task.level > 0 && (
                            <Chip 
                              label={`Level ${task.level}`} 
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </Box>
                      }
                    secondary={
                      <>
                        {task.description && (
                          <span style={{ display: 'block', marginBottom: '4px' }}>
                            {task.description}
                          </span>
                        )}
                        
                        {/* 進捗バー */}
                        <Box sx={{ mt: 1, mb: 1 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              進捗
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 'bold' }}>
                              {task.completion_percentage || 0}%
                            </Typography>
                          </Box>
                          <LinearProgress 
                            variant="determinate" 
                            value={task.completion_percentage || 0}
                            sx={{ 
                              height: 4, 
                              borderRadius: 2,
                              backgroundColor: 'rgba(0,0,0,0.1)',
                              '& .MuiLinearProgress-bar': {
                                borderRadius: 2,
                                backgroundColor: task.completion_percentage >= 100 
                                  ? '#4caf50' 
                                  : task.completion_percentage >= 50 
                                  ? '#2196f3' 
                                  : '#ff9800'
                              }
                            }}
                          />
                        </Box>

                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'rgba(0, 0, 0, 0.6)' }}>
                          {task.metadata?.estimated_hours && `見積: ${task.metadata.estimated_hours}時間 | `}
                          作成: {new Date(task.created_at).toLocaleDateString('ja-JP')}
                        </span>
                      </>
                    }
                    />
                  </Box>
                  
                  {/* 削除ボタン（開発モードのみ） */}
                  {(import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true') && (
                    <Box sx={{ ml: 2 }}>
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTask(task.id, task.title);
                        }}
                        color="error"
                        size="small"
                        sx={{ 
                          opacity: 0.6,
                          '&:hover': { 
                            opacity: 1,
                            backgroundColor: 'error.light',
                            color: 'error.contrastText'
                          }
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  )}
                </ListItem>
              </Card>
            ))}
          </List>
        )}

        {/* タスク作成ダイアログ */}
        <Dialog 
          open={showTaskForm} 
          onClose={() => setShowTaskForm(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              新しいタスクを作成
              <IconButton onClick={() => setShowTaskForm(false)}>
                <CloseIcon />
              </IconButton>
            </Box>
          </DialogTitle>
          
          <DialogContent>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="タスクタイトル *"
                  value={taskForm.title}
                  onChange={(e) => handleTaskFormChange('title', e.target.value)}
                  placeholder="例: ログイン機能の実装"
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="説明"
                  value={taskForm.description}
                  onChange={(e) => handleTaskFormChange('description', e.target.value)}
                  placeholder="タスクの詳細な説明を入力してください"
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>優先度</InputLabel>
                  <Select
                    value={taskForm.priority}
                    label="優先度"
                    onChange={(e) => handleTaskFormChange('priority', e.target.value)}
                  >
                    <MenuItem value="high">高</MenuItem>
                    <MenuItem value="medium">中</MenuItem>
                    <MenuItem value="low">低</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="見積時間（時間）"
                  value={taskForm.estimatedHours}
                  onChange={(e) => handleTaskFormChange('estimatedHours', e.target.value)}
                  inputProps={{ min: 0, step: 0.5 }}
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>階層レベル</InputLabel>
                  <Select
                    value={taskForm.level}
                    label="階層レベル"
                    onChange={(e) => handleTaskFormChange('level', e.target.value)}
                  >
                    <MenuItem value={0}>メインタスク（Level 0）</MenuItem>
                    <MenuItem value={1}>サブタスク（Level 1）</MenuItem>
                    <MenuItem value={2}>サブサブタスク（Level 2）</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              {taskForm.level > 0 && (
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>親タスク</InputLabel>
                    <Select
                      value={taskForm.parent_id || ''}
                      label="親タスク"
                      onChange={(e) => handleTaskFormChange('parent_id', e.target.value)}
                    >
                      <MenuItem value="">なし</MenuItem>
                      {tasks.filter(t => t.level < taskForm.level).map(task => (
                        <MenuItem key={task.id} value={task.id}>
                          {task.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          
          <DialogActions sx={{ p: 3 }}>
            <Button 
              onClick={() => setShowTaskForm(false)}
              disabled={submitting}
            >
              キャンセル
            </Button>
            <Button 
              variant="contained" 
              onClick={handleCreateTask}
              disabled={submitting || !taskForm.title.trim()}
              startIcon={submitting ? <CircularProgress size={16} /> : <AddIcon />}
            >
              {submitting ? '作成中...' : 'タスクを作成'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* 通知スナックバー */}
        <Snackbar
          open={notification.open}
          autoHideDuration={4000}
          onClose={() => setNotification({ ...notification, open: false })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert 
            onClose={() => setNotification({ ...notification, open: false })}
            severity={notification.severity}
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
};

export default SimpleTaskPage;