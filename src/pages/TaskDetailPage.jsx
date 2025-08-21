import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  CircularProgress,
  Alert,
  Button,
  IconButton,
  Breadcrumbs,
  Link,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
  Fab
} from '@mui/material';
import {
  ArrowBack,
  Edit,
  Add,
  Assignment,
  Home,
  CheckCircle,
  Schedule,
  RadioButtonUnchecked,
  ExpandMore,
  ChevronRight,
  AccountTree
} from '@mui/icons-material';
import TaskDetail from '../components/TaskDetail';
import apiClient from '../api/client';
import urlMapper from '../utils/urlMapping';
import FeedbackDialog from '../components/FeedbackDialog';

const TaskDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // シンプルパスから階層情報を取得
  const getHierarchyInfo = () => {
    const pathParts = location.pathname.split('/');
    const tasksIndex = pathParts.findIndex(part => part === 'tasks');
    
    if (tasksIndex !== -1 && pathParts.length > tasksIndex + 1) {
      // /projects/{projectId}/tasks/{id1}/{id2}/{id3}/... から {id1}/{id2}/{id3} を抽出
      const simplePath = pathParts.slice(tasksIndex + 1).join('/');
      return { simplePath, projectId };
    }
    return { simplePath: null, projectId };
  };
  
  const { simplePath } = getHierarchyInfo();
  const [hierarchyInfo, setHierarchyInfo] = useState(null);
  const [taskId, setTaskId] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [subtasks, setSubtasks] = useState([]);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [subtaskForm, setSubtaskForm] = useState({
    title: '',
    description: '',
    status: 'todo',
    order: 0
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    if (projectId && simplePath) {
      loadTaskDetailFromSimplePath();
    }
  }, [projectId, simplePath]);

  const loadSubtasks = async (currentTaskId) => {
    try {
      const subtasksResponse = await apiClient.getSubtasks(projectId, currentTaskId);
      setSubtasks(subtasksResponse.subtasks || []);
    } catch (err) {
      console.warn('サブタスク取得失敗、フォールバック:', err);
      // フォールバック: 旧APIを使用
      try {
        const fallbackResponse = await apiClient.getTasks(projectId);
        const allTasks = fallbackResponse.tasks || [];
        const taskSubtasks = allTasks.filter(t => t.parent_id === currentTaskId);
        setSubtasks(taskSubtasks);
      } catch (fallbackErr) {
        console.error('フォールバックも失敗:', fallbackErr);
        setSubtasks([]);
      }
    }
  };

  const loadTaskDetailFromSimplePath = async () => {
    try {
      setLoading(true);
      setError(null);

      // URLマッピングを使用して階層情報を取得
      const info = await urlMapper.parseSimplePath(projectId, simplePath);
      if (!info) {
        setError('タスクが見つかりません');
        return;
      }

      setHierarchyInfo(info);
      setTaskId(info.currentTaskId);
      setTask(info.currentTask);
      setBreadcrumbs(info.hierarchy);

      // プロジェクト情報を取得
      const projectResponse = await apiClient.getProject(projectId);
      setProject(projectResponse);

      // サブタスクを取得（既存の内部APIを使用）
      await loadSubtasks(info.currentTaskId);

    } catch (err) {
      console.error('タスク詳細読み込みエラー:', err);
      setError('タスク詳細の読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadTaskDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      // プロジェクト、タスク詳細を取得
      const [projectResponse, taskResponse] = await Promise.all([
        apiClient.getProject(projectId),
        apiClient.getTask(projectId, taskId)
      ]);

      setProject(projectResponse);
      setTask(taskResponse);

      // サブタスクとパンくずリストを順次取得（新しいエンドポイントが利用可能になったら並行処理に戻す）
      try {
        const subtasksResponse = await apiClient.getSubtasks(projectId, taskId);
        setSubtasks(subtasksResponse.subtasks || []);
      } catch (err) {
        console.warn('サブタスク取得失敗、フォールバック:', err);
        // フォールバック: 旧APIを使用
        try {
          const fallbackResponse = await apiClient.getTasks(projectId);
          const allTasks = fallbackResponse.tasks || [];
          const taskSubtasks = allTasks.filter(t => t.parent_id === taskId);
          setSubtasks(taskSubtasks);
        } catch (fallbackErr) {
          console.error('フォールバックも失敗:', fallbackErr);
          setSubtasks([]);
        }
      }

      try {
        const breadcrumbsResponse = await apiClient.getTaskBreadcrumbs(projectId, taskId);
        setBreadcrumbs(breadcrumbsResponse.breadcrumbs || []);
      } catch (err) {
        console.warn('パンくずリスト取得失敗:', err);
        // パンくずリストが取得できない場合は空配列
        setBreadcrumbs([]);
      }
    } catch (err) {
      console.error('タスク詳細読み込みエラー:', err);
      setError('タスク詳細の読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle sx={{ color: 'success.main' }} />;
      case 'in_progress':
        return <Schedule sx={{ color: 'warning.main' }} />;
      case 'todo':
      default:
        return <RadioButtonUnchecked sx={{ color: 'grey.500' }} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'todo':
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      todo: '未着手',
      in_progress: '進行中',
      completed: '完了'
    };
    return labels[status] || status;
  };

  const handleSubtaskFormChange = (field, value) => {
    setSubtaskForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCreateSubtask = async () => {
    if (!subtaskForm.title.trim()) {
      alert('タスクタイトルを入力してください');
      return;
    }

    try {
      setSubmitting(true);
      
      const subtaskData = {
        title: subtaskForm.title.trim(),
        description: subtaskForm.description.trim(),
        status: subtaskForm.status,
        order: subtasks.length,
        parent_id: taskId,
        level: (task.level || 0) + 1
      };

      // 新しいサブタスクAPIを試行、失敗時は旧APIにフォールバック
      let newSubtask;
      try {
        newSubtask = await apiClient.createSubtask(projectId, taskId, subtaskData);
      } catch (err) {
        console.warn('新しいサブタスクAPI失敗、旧APIを使用:', err);
        // フォールバック: 旧APIを使用
        newSubtask = await apiClient.createTask(projectId, subtaskData);
      }
      
      // サブタスクリストを更新
      setSubtasks(prev => [...prev, newSubtask]);
      
      // フォームをリセット
      setSubtaskForm({
        title: '',
        description: '',
        status: 'todo',
        order: 0
      });
      setShowSubtaskForm(false);
      
      alert('サブタスクが正常に作成されました');
    } catch (err) {
      console.error('サブタスク作成エラー:', err);
      alert('サブタスクの作成に失敗しました: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubtaskClick = (subtask) => {
    // シンプルパス形式でナビゲーション: /projects/{projectId}/tasks/{id1}/{id2}/{id3}...
    const newSimplePath = urlMapper.appendToPath(simplePath, subtask.id);
    const newURL = urlMapper.buildFullURL(projectId, newSimplePath);
    navigate(newURL);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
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

  if (!task) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">タスクが見つかりません</Alert>
      </Box>
    );
  }

  const handleTaskUpdate = (updatedTask) => {
    setTask(updatedTask);
    // 必要に応じて親コンポーネントに更新を通知
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* ナビゲーション */}
      <Box sx={{ mb: 3 }}>
        <Breadcrumbs sx={{ mb: 2 }}>
          <Link
            component="button"
            variant="body1"
            onClick={() => navigate('/projects')}
            sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            <Home fontSize="small" />
            Projects
          </Link>
          <Link
            component="button"
            variant="body1"
            onClick={() => navigate(`/projects/${projectId}/tasks`)}
          >
            {project?.name || 'Project'}
          </Link>
          {/* タスク階層のパンくずリスト */}
          {breadcrumbs.map((breadcrumb, index) => (
            <React.Fragment key={breadcrumb.id}>
              {index < breadcrumbs.length - 1 ? (
                <Link
                  component="button"
                  variant="body1"
                  onClick={() => navigate(`/projects/${projectId}/tasks/${breadcrumb.id}`)}
                  sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 0.5,
                    opacity: 0.7 
                  }}
                >
                  <Assignment fontSize="small" />
                  {breadcrumb.title} (L{breadcrumb.level})
                </Link>
              ) : (
                <Typography 
                  color="text.primary"
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  <Assignment fontSize="small" />
                  {breadcrumb.title} (L{breadcrumb.level})
                </Typography>
              )}
            </React.Fragment>
          ))}
        </Breadcrumbs>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2 }}>
          <IconButton
            onClick={() => {
              // 一層上へ戻る: パンくずがあれば直前のIDへ、なければルートへ
              if (breadcrumbs.length > 1) {
                const parentId = breadcrumbs[breadcrumbs.length - 2].id;
                navigate(`/projects/${projectId}/tasks/${parentId}`);
              } else {
                navigate(`/projects/${projectId}/tasks`);
              }
            }}
          >
            <ArrowBack />
          </IconButton>
          <Typography variant="h4" component="h1">
            タスク詳細
          </Typography>
          {breadcrumbs.length > 1 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
              <Button variant="outlined" size="small" onClick={() => navigate(`/projects/${projectId}/diagram?focus=${taskId}`)}>ダイアグラム</Button>
              <Button variant="outlined" size="small" onClick={() => navigate(`/projects/${projectId}/search`)}>検索</Button>
              <Button variant="contained" size="small" onClick={() => setFeedbackOpen(true)}>機能に関する意見</Button>
            </Box>
          )}
        </Box>
      </Box>

      {/* 新しいTaskDetailコンポーネントを使用 */}
      <TaskDetail
        projectId={projectId}
        taskId={taskId}
        taskPath={hierarchyInfo?.taskPath}
        onTaskUpdate={handleTaskUpdate}
        onClose={() => navigate(`/projects/${projectId}/tasks`)}
      />

      {/* サブタスク一覧（既存の機能を保持） */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            サブタスク ({subtasks.length})
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setShowSubtaskForm(true)}
            size="small"
          >
            サブタスク追加
          </Button>
        </Box>

        {subtasks.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">
              サブタスクはありません
            </Typography>
          </Box>
        ) : (
          <List>
            {subtasks.map((subtask, index) => (
              <React.Fragment key={subtask.id}>
                <ListItem
                  button
                  onClick={() => handleSubtaskClick(subtask)}
                  sx={{
                    border: 1,
                    borderColor: 'grey.200',
                    borderRadius: 1,
                    mb: 1,
                    '&:hover': {
                      backgroundColor: 'grey.50'
                    }
                  }}
                >
                  <ListItemIcon>
                    {getStatusIcon(subtask.status)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography
                          sx={{
                            textDecoration: subtask.status === 'completed' ? 'line-through' : 'none',
                            color: subtask.status === 'completed' ? 'text.secondary' : 'text.primary'
                          }}
                        >
                          {subtask.title}
                        </Typography>
                        <Chip
                          label={getStatusLabel(subtask.status)}
                          size="small"
                          color={getStatusColor(subtask.status)}
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={subtask.description}
                  />
                  <ChevronRight />
                </ListItem>
                {index < subtasks.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>

      {/* サブタスク作成ダイアログ */}
      <Dialog
        open={showSubtaskForm}
        onClose={() => setShowSubtaskForm(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>サブタスク作成</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="タイトル *"
            fullWidth
            variant="outlined"
            value={subtaskForm.title}
            onChange={(e) => handleSubtaskFormChange('title', e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="説明"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={subtaskForm.description}
            onChange={(e) => handleSubtaskFormChange('description', e.target.value)}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth variant="outlined">
            <InputLabel>ステータス</InputLabel>
            <Select
              value={subtaskForm.status}
              onChange={(e) => handleSubtaskFormChange('status', e.target.value)}
              label="ステータス"
            >
              <MenuItem value="todo">未着手</MenuItem>
              <MenuItem value="in_progress">進行中</MenuItem>
              <MenuItem value="completed">完了</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowSubtaskForm(false)}>
            キャンセル
          </Button>
          <Button 
            onClick={handleCreateSubtask}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? '作成中...' : '作成'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* フローティングアクションボタン */}
      <Fab
        color="primary"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setShowSubtaskForm(true)}
      >
        <Add />
      </Fab>
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} projectId={projectId} context="task-detail" />
    </Box>
  );
};

export default TaskDetailPage;