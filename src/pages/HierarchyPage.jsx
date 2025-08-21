import React, { useState, useEffect, useMemo } from 'react';
import { Container, Typography, Button, Box } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
// import { useAuth } from '../hooks/useAuth'; // 認証なしモードで無効化
import TaskHierarchyView from '../TaskHierarchyView';
import { apiClient } from '../api/client';

const HierarchyPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  // const { logout } = useAuth(); // 認証なしモードで無効化
  const [allTasks, setAllTasks] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);

  useEffect(() => {
    if (!projectId) return;

    const fetchProjectAndAllTasks = async () => {
      try {
        // プロジェクト情報を取得
        const projectData = await apiClient.getProject(projectId);
        setCurrentProject(projectData);

        // 全タスクを検索で取得（階層表示用）
        const searchResponse = await apiClient.searchTasks(projectId, '');
        setAllTasks(searchResponse.tasks || []);
      } catch (error) {
        console.error('Error loading hierarchy data:', error);
        setCurrentProject(null);
        setAllTasks([]);
      }
    };

    fetchProjectAndAllTasks();
  }, [projectId]);


  const convertTasksToFlowData = (tasks, projectId, currentProjectName) => {
    const nodes = [];
    const edges = [];

    const rootNodeId = `project-${projectId}`;
    nodes.push({
      id: rootNodeId,
      data: { label: currentProjectName },
      position: { x: 500, y: 50 },
      type: 'input',
      style: { background: '#2979ff', color: '#fff', padding: '10px', borderRadius: '8px', border: 'none' }
    });
    
    const levelCounts = {};
    let yOffset = 150;
    let xOffset = 250;

    tasks.forEach(task => {
      const segments = task.path.split('/');
      const parentId = segments.length > 4 ? segments[segments.length - 3] : rootNodeId;
      const level = (segments.length - 3) / 2;
      
      if (!levelCounts[level]) levelCounts[level] = 0;

      nodes.push({
        id: task.id,
        data: { label: task.title },
        position: { x: levelCounts[level] * xOffset, y: level * yOffset },
        style: { background: '#424242', color: '#fff', border: '1px solid #64b5f6', padding: '10px', borderRadius: '8px' }
      });

      edges.push({
        id: `e-${parentId}-${task.id}`,
        source: parentId,
        target: task.id,
        animated: true,
        style: { stroke: '#4db6ac' }
      });
      
      levelCounts[level]++;
    });

    return { nodes, edges };
  };

  const { nodes, edges } = useMemo(() => {
    if (!allTasks.length || !projectId) return { nodes: [], edges: [] };
    return convertTasksToFlowData(allTasks, projectId, currentProject?.name);
  }, [allTasks, projectId, currentProject]);

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">{currentProject?.name} - 階層表示</Typography>
        <Box>
          <Button variant="outlined" onClick={() => navigate(`/projects/${projectId}/tasks`)} sx={{ mr: 1 }}>タスクボード</Button>
          <Button variant="contained" onClick={() => navigate(`/projects/${projectId}/diagram`)} sx={{ mr: 1 }}>ダイアグラム</Button>
          <Button variant="outlined" onClick={() => navigate(`/projects/${projectId}/search`)} sx={{ mr: 1 }}>検索</Button>
          <Button variant="outlined" onClick={() => navigate('/projects')} sx={{ mr: 1 }}>プロジェクト一覧</Button>
          <Button variant="outlined" onClick={() => logout()}>ログアウト</Button>
        </Box>
      </Box>
      <TaskHierarchyView nodes={nodes} edges={edges} />
    </Container>
  );
};

export default HierarchyPage;