import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Container, Box, Typography, Fab, Breadcrumbs, Link, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import FolderIcon from '@mui/icons-material/Folder';
import TaskIcon from '@mui/icons-material/Assignment';
import { useTemplate, useTheme, useHierarchyStyles } from '../templates/TemplateEngine';
import { usePathStructure, useBreadcrumbs, useHierarchyInfo } from '../utils/PathManager';
import { apiClient } from '../api/client';
import BFFTaskCard from '../components/BFFTaskCard';
import TaskForm from '../components/TaskForm';
import LoadingSpinner from '../components/LoadingSpinner';

/**
 * 階層構造タスクページ
 * テンプレートエンジンを使用した統一感のあるUI
 */
const HierarchicalTaskPage = ({ pathStructure, level, hierarchyInfo }) => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  
  // テンプレート取得
  const layoutTemplate = useTemplate('layout', 'hierarchical');
  const cardTemplate = useTemplate('hierarchyCard', level, 'default');
  const navigationTemplate = useTemplate('navigation', 'breadcrumb');
  const buttonTemplate = useTemplate('button', 'contained', 'medium', 'primary');
  
  // パス情報
  const currentPathStructure = pathStructure || usePathStructure();
  const breadcrumbs = useBreadcrumbs();
  const currentHierarchyInfo = hierarchyInfo || useHierarchyInfo();
  const hierarchyStyles = useHierarchyStyles(level || 0);
  
  // 状態管理
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [projectData, setProjectData] = useState(null);

  // データ取得
  useEffect(() => {
    const fetchData = async () => {
      if (!projectId || !currentPathStructure?.isValid) return;
      
      setLoading(true);
      try {
        // プロジェクト情報取得
        const project = await apiClient.getProject(projectId);
        setProjectData(project);
        
        // FastAPI階層API経由でタスク取得
        const hierarchyOptions = {
          path: currentPathStructure.hierarchy.length > 0 
            ? currentPathStructure.hierarchy[currentPathStructure.hierarchy.length - 1].fullPath
            : null,
          include_children: true,
          include_metadata: true
        };
        
        const hierarchyResponse = await apiClient.getHierarchyTasks(projectId, hierarchyOptions);
        setTasks(hierarchyResponse.tasks || []);
        
      } catch (err) {
        console.error('Error fetching hierarchical data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [projectId, currentPathStructure, location.pathname]);

  // 階層レベル情報
  const levelInfo = useMemo(() => {
    const currentLevel = currentPathStructure?.depth || 0;
    const maxLevel = currentHierarchyInfo?.maxLevel || 0;
    
    return {
      currentLevel,
      maxLevel,
      canAddSubtask: currentHierarchyInfo?.canAddSubtask,
      levelName: currentLevel === 0 ? 'Tasks' : 
                currentLevel === 1 ? 'Subtasks' : 
                `Level ${currentLevel} Tasks`,
      nextCollectionName: currentHierarchyInfo?.nextCollectionName
    };
  }, [currentPathStructure, currentHierarchyInfo]);

  // ナビゲーション
  const handleTaskClick = (task) => {
    const taskPath = `${location.pathname}/${task.id}`;
    navigate(taskPath);
  };

  const handleSubtaskClick = (task) => {
    if (levelInfo.canAddSubtask && levelInfo.nextCollectionName) {
      const subtaskPath = `${location.pathname}/${task.id}/${levelInfo.nextCollectionName}`;
      navigate(subtaskPath);
    }
  };

  const handleBreadcrumbClick = (breadcrumb) => {
    const urlPath = breadcrumb.path.replace('projects/', '/projects/');
    navigate(urlPath);
  };

  // 新しいタスク追加
  const handleAddTask = async (taskData) => {
    try {
      const currentPath = currentPathStructure.hierarchy.length > 0 
        ? currentPathStructure.hierarchy[currentPathStructure.hierarchy.length - 1].fullPath
        : `projects/${projectId}/tasks`;
        
      const newTask = await apiClient.createTask(projectId, taskData, currentPath);
      setTasks(prev => [...prev, newTask]);
      setShowTaskForm(false);
    } catch (err) {
      console.error('Error creating task:', err);
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div>Error: {error}</div>;

  return (
    <Box sx={layoutTemplate.container}>
      {/* パンくずナビゲーション */}
      <Box sx={{ ...navigationTemplate.container, ...layoutTemplate.breadcrumb }}>
        <Breadcrumbs sx={navigationTemplate.container}>
          {breadcrumbs.map((breadcrumb, index) => (
            <Box key={breadcrumb.path} sx={{ display: 'flex', alignItems: 'center' }}>
              {breadcrumb.type === 'project' ? (
                <FolderIcon sx={{ mr: 1, fontSize: '1.2rem', color: hierarchyStyles.primaryColor }} />
              ) : (
                <TaskIcon sx={{ mr: 1, fontSize: '1.2rem', color: hierarchyStyles.primaryColor }} />
              )}
              {index === breadcrumbs.length - 1 ? (
                <Typography sx={navigationTemplate.activeItem}>
                  {breadcrumb.label}
                </Typography>
              ) : (
                <Link 
                  component="button"
                  onClick={() => handleBreadcrumbClick(breadcrumb)}
                  sx={navigationTemplate.item}
                >
                  {breadcrumb.label}
                </Link>
              )}
            </Box>
          ))}
        </Breadcrumbs>
        
        {/* レベル情報 */}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Chip 
            label={`${levelInfo.levelName} (Level ${levelInfo.currentLevel})`}
            size="small"
            sx={{ 
              backgroundColor: hierarchyStyles.backgroundColor,
              color: hierarchyStyles.primaryColor,
              borderColor: hierarchyStyles.borderColor
            }}
          />
          <Chip 
            label={`${tasks.length} items`}
            size="small"
            variant="outlined"
          />
        </Box>
      </Box>

      {/* コンテンツエリア */}
      <Box sx={layoutTemplate.content}>
        {/* ヘッダー */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          mb: 3 
        }}>
          <Typography variant="h4" sx={{ 
            color: hierarchyStyles.primaryColor,
            fontWeight: 600
          }}>
            {levelInfo.levelName}
          </Typography>
          
          {/* アクションボタン */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Fab
              size="medium"
              onClick={() => setShowTaskForm(true)}
              sx={{
                ...buttonTemplate,
                backgroundColor: hierarchyStyles.primaryColor
              }}
            >
              <AddIcon />
            </Fab>
          </Box>
        </Box>

        {/* タスクリスト */}
        <Box>
          {tasks.length === 0 ? (
            <Box sx={{
              textAlign: 'center',
              py: 4,
              color: theme.colors.text.secondary
            }}>
              <Typography variant="h6" gutterBottom>
                No {levelInfo.levelName.toLowerCase()} found
              </Typography>
              <Typography variant="body2">
                Create your first {levelInfo.levelName.toLowerCase().slice(0, -1)} to get started
              </Typography>
            </Box>
          ) : (
            tasks.map((task, index) => (
              <BFFTaskCard
                key={task.id}
                task={task}
                level={levelInfo.currentLevel}
                onTaskClick={() => handleTaskClick(task)}
                currentTaskPath={{ 
                  projectId: projectId,
                  path: currentPathStructure?.hierarchy?.length > 0 
                    ? currentPathStructure.hierarchy[currentPathStructure.hierarchy.length - 1].fullPath
                    : `projects/${projectId}/tasks`
                }}
                user={{ displayName: 'Demo User' }} // TODO: 実際のユーザー情報
              />
            ))
          )}
        </Box>

        {/* タスク作成フォーム */}
        {showTaskForm && (
          <TaskForm
            open={showTaskForm}
            onClose={() => setShowTaskForm(false)}
            onSubmit={handleAddTask}
            level={levelInfo.currentLevel}
            collectionName={levelInfo.nextCollectionName}
          />
        )}
      </Box>
    </Box>
  );
};

export default HierarchicalTaskPage;