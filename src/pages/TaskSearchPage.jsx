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
  Button,
  AppBar,
  Toolbar,
  IconButton,
  TextField,
  LinearProgress,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Divider,
  Snackbar,
  Alert
} from '@mui/material';
import {
  Assignment as TaskIcon,
  ArrowBack as BackIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  AccessTime as TimeIcon,
  TrendingUp as ProgressIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { apiClient } from '../api/client';

const TaskSearchPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  
  const [project, setProject] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  
  // 検索・フィルタ状態
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [progressFilter, setProgressFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  
  // 通知
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    if (!projectId) {
      setError('Project ID is missing');
      setLoading(false);
      return;
    }
    
    loadProjectAndTasks();
  }, [projectId]);

  // 検索・フィルタが変更された時の処理
  useEffect(() => {
    filterTasks();
  }, [searchQuery, statusFilter, progressFilter, levelFilter, allTasks]);

  const loadProjectAndTasks = async () => {
    try {
      setLoading(true);
      setError(null);

      // プロジェクト情報を取得
      const projectData = await apiClient.getProject(projectId);
      setProject(projectData);

      // 全階層のタスクを取得
      const tasksData = await apiClient.getAllTasksHierarchy(projectId);
      setAllTasks(tasksData.tasks || []);

    } catch (err) {
      console.error('Error loading project and tasks:', err);
      setError('データの読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const filterTasks = () => {
    setSearching(true);
    
    let filtered = [...allTasks];

    // テキスト検索
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(query) ||
        (task.description && task.description.toLowerCase().includes(query))
      );
    }

    // ステータスフィルタ
    if (statusFilter !== 'all') {
      filtered = filtered.filter(task => task.status === statusFilter);
    }

    // 進捗フィルタ
    if (progressFilter !== 'all') {
      filtered = filtered.filter(task => {
        const progress = task.completion_percentage || 0;
        switch (progressFilter) {
          case 'not_started':
            return progress === 0;
          case 'in_progress':
            return progress > 0 && progress < 100;
          case 'completed':
            return progress === 100;
          default:
            return true;
        }
      });
    }

    // レベルフィルタ
    if (levelFilter !== 'all') {
      filtered = filtered.filter(task => task.level === parseInt(levelFilter));
    }

    setFilteredTasks(filtered);
    setSearching(false);
  };

  const handleTaskClick = (task) => {
    navigate(`/projects/${projectId}/tasks/${task.id}`);
  };

  const handleDeleteTask = async (e, taskId, taskTitle) => {
    e.stopPropagation(); // タスククリックを防ぐ
    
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
        const updatedTasks = allTasks.filter(task => task.id !== taskId);
        setAllTasks(updatedTasks);
        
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

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setProgressFilter('all');
    setLevelFilter('all');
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
          onClick={() => navigate(`/projects/${projectId}/tasks`)}
          startIcon={<BackIcon />}
        >
          タスク一覧に戻る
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
            onClick={() => navigate(`/projects/${projectId}/tasks`)}
            sx={{ mr: 2 }}
          >
            <BackIcon />
          </IconButton>
          <SearchIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {project?.name || 'プロジェクト'} - 検索
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* 検索・フィルタエリア */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            {/* 検索バー */}
            <Box sx={{ mb: 3 }}>
              <TextField
                fullWidth
                placeholder="タスクのタイトルや説明を検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery && (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setSearchQuery('')} size="small">
                        <ClearIcon />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                sx={{ mb: 2 }}
              />
            </Box>

            <Divider sx={{ mb: 3 }} />

            {/* フィルタ */}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <FilterIcon sx={{ mr: 1 }} />
              <Typography variant="h6">フィルタ</Typography>
              <Box sx={{ flexGrow: 1 }} />
              <Button size="small" onClick={clearAllFilters}>
                すべてクリア
              </Button>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>ステータス</InputLabel>
                  <Select
                    value={statusFilter}
                    label="ステータス"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="all">すべて</MenuItem>
                    <MenuItem value="todo">未着手</MenuItem>
                    <MenuItem value="in_progress">進行中</MenuItem>
                    <MenuItem value="completed">完了</MenuItem>
                    <MenuItem value="blocked">ブロック中</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>進捗状況</InputLabel>
                  <Select
                    value={progressFilter}
                    label="進捗状況"
                    onChange={(e) => setProgressFilter(e.target.value)}
                  >
                    <MenuItem value="all">すべて</MenuItem>
                    <MenuItem value="not_started">未開始 (0%)</MenuItem>
                    <MenuItem value="in_progress">進行中 (1-99%)</MenuItem>
                    <MenuItem value="completed">完了 (100%)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>レベル</InputLabel>
                  <Select
                    value={levelFilter}
                    label="レベル"
                    onChange={(e) => setLevelFilter(e.target.value)}
                  >
                    <MenuItem value="all">すべて</MenuItem>
                    <MenuItem value="0">メインタスク</MenuItem>
                    <MenuItem value="1">サブタスク</MenuItem>
                    <MenuItem value="2">サブサブタスク</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* 検索結果 */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            検索結果
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip 
              label={`全体: ${allTasks.length}件`} 
              color="primary" 
              variant="outlined"
            />
            <Chip 
              label={`検索結果: ${filteredTasks.length}件`} 
              color="secondary"
            />
          </Box>
        </Box>

        {searching && <LinearProgress sx={{ mb: 2 }} />}

        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <SearchIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                検索結果が見つかりません
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                検索条件を変更して再度お試しください
              </Typography>
              <Button variant="outlined" onClick={clearAllFilters}>
                フィルタをクリア
              </Button>
            </CardContent>
          </Card>
        ) : (
          <List>
            {filteredTasks.map((task) => (
              <Card key={task.id} sx={{ mb: 1 }}>
                <ListItem 
                  sx={{ py: 2, cursor: 'pointer', display: 'flex', alignItems: 'flex-start' }}
                  onClick={() => handleTaskClick(task)}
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
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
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
                        <Chip 
                          label={`Level ${task.level}`} 
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={
                      <>
                        {task.description && (
                          <Typography variant="body2" paragraph sx={{ mt: 1 }}>
                            {task.description}
                          </Typography>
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

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TimeIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                            <Typography variant="caption" color="text.secondary">
                              作成: {new Date(task.created_at).toLocaleDateString('ja-JP')}
                            </Typography>
                          </Box>
                          {task.metadata?.estimated_hours && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <ProgressIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                              <Typography variant="caption" color="text.secondary">
                                見積: {task.metadata.estimated_hours}時間
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </>
                    }
                    />
                  </Box>
                  
                  {/* 削除ボタン（開発モードのみ） */}
                  {(import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true') && (
                    <Box sx={{ ml: 2 }}>
                      <IconButton
                        onClick={(e) => handleDeleteTask(e, task.id, task.title)}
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
      </Container>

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
    </Box>
  );
};

export default TaskSearchPage;