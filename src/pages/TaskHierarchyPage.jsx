import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Breadcrumbs,
  Link,
  Tooltip,
  Snackbar
} from '@mui/material';
import {
  ExpandMore,
  ChevronRight,
  Assignment,
  AssignmentTurnedIn,
  Schedule,
  CheckCircle,
  RadioButtonUnchecked,
  Home,
  ArrowForward,
  AccountTree,
  Delete
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';

const TaskHierarchyPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [project, setProject] = useState(null);
  const [hierarchyData, setHierarchyData] = useState([]);
  const [expandedTasks, setExpandedTasks] = useState(new Set());
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    if (projectId) {
      loadHierarchyData();
    }
  }, [projectId]);

  const loadHierarchyData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // プロジェクト情報とタスク階層を並行取得
      const [projectResponse, hierarchyResponse] = await Promise.all([
        apiClient.getProject(projectId),
        buildTaskHierarchy()
      ]);
      
      setProject(projectResponse);
      setHierarchyData(hierarchyResponse);
    } catch (err) {
      console.error('階層データ読み込みエラー:', err);
      setError('階層データの読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const buildTaskHierarchy = async () => {
    try {
      // メインタスク（ルート）を取得
      const mainTasksResponse = await apiClient.getTasks(projectId);
      const mainTasks = mainTasksResponse.tasks || [];

      // 各メインタスクのサブタスクを再帰的に取得
      const buildSubtaskHierarchy = async (task) => {
        try {
          // 新しいサブタスクAPIを試行
          let subtasks = [];
          try {
            const subtasksResponse = await apiClient.getSubtasks(projectId, task.id);
            subtasks = subtasksResponse.subtasks || [];
          } catch (err) {
            console.warn('新しいサブタスクAPI失敗、フォールバックを使用:', err);
            // フォールバック: 旧APIを使用してすべてのタスクから子タスクをフィルタ
            const allTasksResponse = await apiClient.getTasks(projectId);
            const allTasks = allTasksResponse.tasks || [];
            subtasks = allTasks.filter(t => t.parent_id === task.id);
          }
          
          // 各サブタスクに対して再帰的にサブタスクを取得
          const subtasksWithChildren = await Promise.all(
            subtasks.map(async (subtask) => {
              const subtaskWithChildren = { ...subtask, children: [] };
              try {
                const childSubtasks = await buildSubtaskHierarchy(subtaskWithChildren);
                subtaskWithChildren.children = childSubtasks;
              } catch (err) {
                // サブタスクが存在しない場合は空配列
                subtaskWithChildren.children = [];
              }
              return subtaskWithChildren;
            })
          );

          return subtasksWithChildren.sort((a, b) => a.order - b.order);
        } catch (err) {
          // サブタスクが存在しない場合は空配列を返す
          return [];
        }
      };

      // 各メインタスクのサブタスク階層を構築
      const tasksWithHierarchy = await Promise.all(
        mainTasks.map(async (task) => {
          const taskWithChildren = { ...task, children: [] };
          taskWithChildren.children = await buildSubtaskHierarchy(taskWithChildren);
          return taskWithChildren;
        })
      );

      return tasksWithHierarchy.sort((a, b) => a.order - b.order);
    } catch (err) {
      console.error('階層構築エラー:', err);
      throw err;
    }
  };

  const toggleExpanded = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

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
        
        // 階層データを再読み込み
        await loadHierarchyData();
        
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

  const buildHierarchyPath = (task, level) => {
    const levelIndicators = Array.from({ length: level }, (_, i) => `L${i + 1}`);
    return levelIndicators.join(' → ');
  };

  const getHierarchicalPath = (path, level) => {
    if (!path) return '';
    
    // プロジェクトプレフィックスを削除
    const cleanPath = path.replace(`projects/${projectId}/`, '');
    
    // 新しい階層構造では既に正しいフォーマットになっている
    // 例: tasks/{id} または tasks/{parent}/subtasks/{id} または tasks/{root}/subtasks/{parent}/subtasks/{id}
    
    // サブタスクの深度を視覚的に表示
    const subtaskCount = (cleanPath.match(/\/subtasks\//g) || []).length;
    if (subtaskCount > 0) {
      const subtaskIndicator = '→'.repeat(subtaskCount);
      return `${subtaskIndicator} ${cleanPath}`;
    }
    
    return cleanPath;
  };

  const renderTaskNode = (task, level = 0) => {
    const isExpanded = expandedTasks.has(task.id);
    const hasChildren = task.children && task.children.length > 0;
    const indentWidth = level * 24;

    return (
      <Box key={task.id} sx={{ mb: 1 }}>
        {/* タスクノード */}
        <Paper
          elevation={1}
          sx={{
            p: 2,
            ml: `${indentWidth}px`,
            position: 'relative',
            '&:hover': {
              backgroundColor: 'grey.50'
            }
          }}
        >
          {/* 階層線と接続線 */}
          {level > 0 && (
            <>
              {/* 垂直線 */}
              <Box
                sx={{
                  position: 'absolute',
                  left: -12,
                  top: 0,
                  bottom: '50%',
                  width: 2,
                  backgroundColor: 'grey.400'
                }}
              />
              {/* 水平線 */}
              <Box
                sx={{
                  position: 'absolute',
                  left: -12,
                  top: '50%',
                  width: 12,
                  height: 2,
                  backgroundColor: 'grey.400'
                }}
              />
              {/* 深いレベルの場合、上位レベルの垂直線も表示 */}
              {Array.from({ length: level - 1 }, (_, i) => (
                <Box
                  key={i}
                  sx={{
                    position: 'absolute',
                    left: -12 - (24 * (i + 1)),
                    top: 0,
                    bottom: 0,
                    width: 2,
                    backgroundColor: 'grey.300',
                    opacity: 0.5
                  }}
                />
              ))}
            </>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {/* 展開/折りたたみボタン */}
            {hasChildren ? (
              <IconButton
                size="small"
                onClick={() => toggleExpanded(task.id)}
                sx={{ p: 0.5 }}
              >
                {isExpanded ? <ExpandMore /> : <ChevronRight />}
              </IconButton>
            ) : (
              <Box sx={{ width: 32 }} />
            )}

            {/* ステータスアイコン */}
            <Tooltip title={`Status: ${task.status}`}>
              {getStatusIcon(task.status)}
            </Tooltip>

            {/* タスク情報 */}
            <Box 
              sx={{ 
                flexGrow: 1, 
                minWidth: 0,
                cursor: 'pointer',
                '&:hover': {
                  '& .task-title': {
                    textDecoration: 'underline'
                  }
                }
              }}
              onClick={() => navigate(`/projects/${projectId}/tasks/${task.id}`)}
            >
              <Typography
                className="task-title"
                variant="subtitle1"
                sx={{
                  fontWeight: task.status === 'completed' ? 400 : 500,
                  textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                  color: task.status === 'completed' ? 'text.secondary' : 'text.primary'
                }}
              >
                {task.title}
              </Typography>
              {task.description && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 0.5,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {task.description}
                </Typography>
              )}
            </Box>

            {/* 削除ボタン（開発モードのみ） */}
            {(import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true') && (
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
                <Delete fontSize="small" />
              </IconButton>
            )}

            {/* タスクメタデータ */}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                label={task.status}
                size="small"
                color={getStatusColor(task.status)}
                variant="outlined"
              />
              <Chip
                label={`Level ${task.level}`}
                size="small"
                variant="outlined"
                color="primary"
              />
              {task.parent_id && (
                <Chip
                  label="Subtask"
                  size="small"
                  variant="outlined"
                  color="secondary"
                />
              )}
              {hasChildren && (
                <Chip
                  label={`${task.children.length} subtasks`}
                  size="small"
                  variant="outlined"
                  color="info"
                />
              )}
              {task.path && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                  Path: {getHierarchicalPath(task.path, level)}
                </Typography>
              )}
              {/* 階層の親子関係を明示 */}
              {task.parent_id && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem', fontStyle: 'italic' }}>
                  Parent: {task.parent_id.substring(0, 8)}...
                </Typography>
              )}
              {/* 階層表示パス */}
              {level > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem' }}>
                    Hierarchy: {buildHierarchyPath(task, level)}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          {/* 進捗バー */}
          {task.completion_percentage > 0 && (
            <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ flexGrow: 1, height: 4, backgroundColor: 'grey.200', borderRadius: 2 }}>
                <Box
                  sx={{
                    height: '100%',
                    backgroundColor: task.completion_percentage === 100 ? 'success.main' : 'primary.main',
                    borderRadius: 2,
                    width: `${task.completion_percentage}%`,
                    transition: 'width 0.3s ease'
                  }}
                />
              </Box>
              <Typography variant="caption" color="text.secondary">
                {task.completion_percentage}%
              </Typography>
            </Box>
          )}
        </Paper>

        {/* 子タスク */}
        {hasChildren && isExpanded && (
          <Box sx={{ mt: 1 }}>
            {task.children.map(child => renderTaskNode(child, level + 1))}
          </Box>
        )}
      </Box>
    );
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

  return (
    <Box sx={{ p: 3 }}>
      {/* ヘッダー */}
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
          <Typography color="text.primary">Task Hierarchy</Typography>
        </Breadcrumbs>

        <Typography variant="h4" component="h1" gutterBottom>
          Task Hierarchy View
        </Typography>
        <Typography variant="body1" color="text.secondary">
          プロジェクト内のタスクを階層構造で表示します
        </Typography>
      </Box>

      {/* 統計情報 */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Project Statistics
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Chip
            icon={<Assignment />}
            label={`Total Tasks: ${hierarchyData.reduce((count, task) => count + countAllTasks(task), 0)}`}
            variant="outlined"
          />
          <Chip
            icon={<AssignmentTurnedIn />}
            label={`Completed: ${hierarchyData.reduce((count, task) => count + countCompletedTasks(task), 0)}`}
            color="success"
            variant="outlined"
          />
          <Chip
            label={`Root Tasks: ${hierarchyData.length}`}
            color="primary"
            variant="outlined"
          />
        </Box>
      </Paper>

      {/* 階層ツリー */}
      <Paper sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            Task Hierarchy Tree
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <IconButton
              size="small"
              onClick={() => setExpandedTasks(new Set(getAllTaskIds(hierarchyData)))}
              title="Expand All"
            >
              <ExpandMore />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => setExpandedTasks(new Set())}
              title="Collapse All"
            >
              <ChevronRight />
            </IconButton>
          </Box>
        </Box>

        {hierarchyData.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">
              No tasks found in this project
            </Typography>
          </Box>
        ) : (
          <Box>
            {hierarchyData.map(task => renderTaskNode(task))}
          </Box>
        )}
      </Paper>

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

// ヘルパー関数
const countAllTasks = (task) => {
  let count = 1;
  if (task.children) {
    count += task.children.reduce((sum, child) => sum + countAllTasks(child), 0);
  }
  return count;
};

const countCompletedTasks = (task) => {
  let count = task.status === 'completed' ? 1 : 0;
  if (task.children) {
    count += task.children.reduce((sum, child) => sum + countCompletedTasks(child), 0);
  }
  return count;
};

const getAllTaskIds = (tasks) => {
  const ids = [];
  tasks.forEach(task => {
    ids.push(task.id);
    if (task.children) {
      ids.push(...getAllTaskIds(task.children));
    }
  });
  return ids;
};

export default TaskHierarchyPage;