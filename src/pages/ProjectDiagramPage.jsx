import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Toolbar,
  IconButton,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  ArrowBack,
  Refresh,
  Fullscreen,
  FullscreenExit,
  FilterList,
  Settings
} from '@mui/icons-material';
import TaskDiagram from '../components/TaskDiagram';
import apiClient from '../api/client';
import urlMapper from '../utils/urlMapping';
import FeedbackDialog from '../components/FeedbackDialog';

const ProjectDiagramPage = () => {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [project, setProject] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  
  // フィルター設定
  const [maxLevel, setMaxLevel] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCompleted, setShowCompleted] = useState(true);
  const [diagramKey, setDiagramKey] = useState(0);

  useEffect(() => {
    if (projectId) {
      loadProjectDiagram();
    }
  }, [projectId]);

  useEffect(() => {
    // フィルターが変更されたときに表示タスクを更新
    applyFilters();
  }, [allTasks, maxLevel, statusFilter, showCompleted]);

  // React Flowのコントロールボタンのスタイルを設定
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .custom-controls .react-flow__controls-button {
        background-color: rgba(255,255,255,0.1) !important;
        border: 1px solid rgba(255,255,255,0.3) !important;
        color: #fff !important;
        fill: #fff !important;
      }
      .custom-controls .react-flow__controls-button:hover {
        background-color: rgba(255,255,255,0.2) !important;
        transform: scale(1.05) !important;
      }
      .custom-controls .react-flow__controls-button svg {
        fill: #fff !important;
        color: #fff !important;
      }
      .react-flow__minimap {
        background-color: #1976d2 !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    };
  }, []);

  const loadProjectDiagram = async () => {
    try {
      setLoading(true);
      setError(null);

      // プロジェクト情報を取得
      const projectResponse = await apiClient.getProject(projectId);
      setProject(projectResponse);

      // 全タスクを取得（階層構造を含む）
      console.log('Loading tasks for project:', projectId);
      let tasks = [];
      try {
        const tasksResponse = await apiClient.getAllTasksHierarchy(projectId);
        console.log('Tasks response:', tasksResponse);
        tasks = tasksResponse.tasks || [];
      } catch (error) {
        console.warn('階層取得失敗、フォールバックを使用:', error);
        // フォールバック: 基本的なタスク一覧のみ取得
        const fallbackResponse = await apiClient.getTasks(projectId);
        tasks = fallbackResponse.tasks || [];
        console.log('Fallback tasks:', tasks);
      }
      console.log('Final tasks for diagram:', tasks);

      // タスクを階層順でソート
      const sortedTasks = tasks.sort((a, b) => {
        if (a.level !== b.level) return a.level - b.level;
        return a.order - b.order;
      });

      setAllTasks(sortedTasks);
      
      // 初期表示用にフィルタリングも実行
      const initialFiltered = sortedTasks.filter(task => {
        if (maxLevel < 10 && task.level > maxLevel) return false;
        if (statusFilter !== 'all' && task.status !== statusFilter) return false;
        if (!showCompleted && task.status === 'completed') return false;
        return true;
      });
      setFilteredTasks(initialFiltered);

    } catch (err) {
      console.error('プロジェクトダイアグラム読み込みエラー:', err);
      setError('ダイアグラムの読み込みに失敗しました: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = allTasks;

    // レベルフィルター
    if (maxLevel < 10) {
      filtered = filtered.filter(task => task.level <= maxLevel);
    }

    // ステータスフィルター
    if (statusFilter !== 'all') {
      filtered = filtered.filter(task => task.status === statusFilter);
    }

    // 完了済みタスクの表示/非表示
    if (!showCompleted) {
      filtered = filtered.filter(task => task.status !== 'completed');
    }

    setFilteredTasks(filtered);
  };

  const handleTaskView = (taskId) => {
    // シンプルパス形式でタスク詳細に遷移
    navigate(`/projects/${projectId}/tasks/${taskId}`);
  };

  const handleTaskEdit = (taskId) => {
    // 編集機能は後で実装
    console.log('Edit task:', taskId);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const refreshDiagram = () => {
    loadProjectDiagram();
  };

  const resetLayout = () => {
    if (!projectId) return;
    try {
      localStorage.removeItem(`diagram:positions:${projectId}`);
      localStorage.removeItem(`diagram:viewport:${projectId}`);
    } catch {}
    // 再マウントして初期レイアウトを再計算
    setDiagramKey(prev => prev + 1);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>ダイアグラムを読み込み中...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={loadProjectDiagram}>
          再試行
        </Button>
      </Box>
    );
  }

  const diagramHeight = isFullscreen ? '90vh' : '70vh';
  const focusId = new URLSearchParams(location.search).get('focus');

  return (
    <Box sx={{ 
      p: isFullscreen ? 1 : 3,
      height: isFullscreen ? '100vh' : 'auto',
      position: isFullscreen ? 'fixed' : 'relative',
      top: isFullscreen ? 0 : 'auto',
      left: isFullscreen ? 0 : 'auto',
      right: isFullscreen ? 0 : 'auto',
      bottom: isFullscreen ? 0 : 'auto',
      zIndex: isFullscreen ? 9999 : 'auto',
      backgroundColor: isFullscreen ? 'background.default' : 'transparent'
    }}>
      {/* ヘッダー */}
      <Paper sx={{ mb: 2, p: 2 }}>
        <Toolbar sx={{ minHeight: '48px !important', px: '0 !important' }}>
          <IconButton onClick={() => navigate(`/projects/${projectId}/tasks`)}>
            <ArrowBack />
          </IconButton>
          
          <Box sx={{ ml: 2, flexGrow: 1 }}>
            <Typography variant="h6">
              {project?.name} - タスクダイアグラム
            </Typography>
            <Typography variant="caption" color="text.secondary">
              全 {allTasks.length} タスク (表示: {filteredTasks.length})
            </Typography>
          </Box>

          {/* フィルターコントロール */}
          <FormControl size="small" sx={{ minWidth: 120, mr: 1 }}>
            <InputLabel>最大レベル</InputLabel>
            <Select
              value={maxLevel}
              label="最大レベル"
              onChange={(e) => setMaxLevel(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 10].map(level => (
                <MenuItem key={level} value={level}>
                  Level {level === 10 ? '全て' : level}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 100, mr: 1 }}>
            <InputLabel>ステータス</InputLabel>
            <Select
              value={statusFilter}
              label="ステータス"
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">全て</MenuItem>
              <MenuItem value="todo">未着手</MenuItem>
              <MenuItem value="in_progress">進行中</MenuItem>
              <MenuItem value="completed">完了</MenuItem>
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Switch
                checked={showCompleted}
                onChange={(e) => setShowCompleted(e.target.checked)}
                size="small"
              />
            }
            label="完了済み"
            sx={{ mr: 1 }}
          />

          <Tooltip title="更新">
            <IconButton onClick={refreshDiagram}>
              <Refresh />
            </IconButton>
          </Tooltip>

          <Tooltip title={isFullscreen ? "全画面を終了" : "全画面表示"}>
            <IconButton onClick={toggleFullscreen}>
              {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
            </IconButton>
          </Tooltip>
          <Button variant="contained" size="small" sx={{ ml: 1 }} onClick={() => setFeedbackOpen(true)}>
            機能に関する意見
          </Button>
        </Toolbar>
      </Paper>

      {/* ダイアグラム */}
      <TaskDiagram
        key={diagramKey}
        tasks={filteredTasks}
        project={project}
        onTaskView={handleTaskView}
        onTaskEdit={handleTaskEdit}
        width="100%"
        height={diagramHeight}
        focusNodeId={focusId}
      />

      {/* フッター情報 */}
      {!isFullscreen && (
        <Paper sx={{ mt: 2, p: 2 }}>
          <Typography variant="body2" color="text.secondary">
            <strong>操作方法:</strong> 
            ノードをドラッグして移動 | マウスホイールでズーム | 
            右下のコントロールでナビゲーション | 
            ノード内のアイコンでタスク操作
          </Typography>
          <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
            <Button size="small" variant="outlined" onClick={refreshDiagram}>再読み込み</Button>
            <Button size="small" color="warning" variant="outlined" onClick={resetLayout}>レイアウトをリセット</Button>
          </Box>
        </Paper>
      )}

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} projectId={projectId} context="diagram-page" />
    </Box>
  );
};

export default ProjectDiagramPage;