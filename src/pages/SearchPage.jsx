import React, { useState, useEffect } from 'react';
import { Container, Box, TextField, List, ListItem, ListItemText, Typography, Button } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
// import { useAuth } from '../hooks/useAuth'; // 認証なしモードで無効化
import { apiClient } from '../api/client';

const SearchPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  // const { logout } = useAuth(); // 認証なしモードで無効化
  const [searchTerm, setSearchTerm] = useState('');
  const [allTasks, setAllTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);

  useEffect(() => {
    if (!projectId) return;

    const fetchProject = async () => {
      try {
        const projectData = await apiClient.getProject(projectId);
        setCurrentProject(projectData);
      } catch (error) {
        console.error('Error loading project:', error);
        setCurrentProject(null);
      }
    };

    fetchProject();
  }, [projectId]);

  useEffect(() => {
    const performSearch = async () => {
      if (!searchTerm.trim()) {
        setFilteredTasks([]);
        return;
      }

      try {
        const searchResponse = await apiClient.searchTasks(projectId, searchTerm);
        setFilteredTasks(searchResponse.tasks || []);
      } catch (error) {
        console.error('Error searching tasks:', error);
        setFilteredTasks([]);
      }
    };

    // デバウンス：入力停止後500msで検索実行
    const timeoutId = setTimeout(performSearch, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, projectId]);


  const handleTaskClick = (task) => {
    const taskPathSegments = task.path.replace(`projects/${projectId}/tasks`, '');
    if (taskPathSegments) {
      navigate(`/projects/${projectId}/tasks${taskPathSegments}`);
    } else {
      navigate(`/projects/${projectId}/tasks`);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">{currentProject?.name} - 検索</Typography>
        <Box>
          <Button variant="outlined" onClick={() => navigate(`/projects/${projectId}/tasks`)} sx={{ mr: 1 }}>タスクボード</Button>
          <Button variant="contained" onClick={() => navigate(`/projects/${projectId}/diagram`)} sx={{ mr: 1 }}>ダイアグラム</Button>
          <Button variant="outlined" onClick={() => navigate(`/projects/${projectId}/hierarchy`)} sx={{ mr: 1 }}>階層表示</Button>
          <Button variant="outlined" onClick={() => navigate('/projects')} sx={{ mr: 1 }}>プロジェクト一覧</Button>
          <Button variant="outlined" onClick={() => logout()}>ログアウト</Button>
        </Box>
      </Box>
      
      <TextField
        label="タスクを検索"
        variant="outlined"
        fullWidth
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 2 }}
      />
      <List>
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => (
            <ListItem key={task.id} button onClick={() => handleTaskClick(task)}>
              <ListItemText
                primary={task.title}
                secondary={`ステータス: ${task.status} | パス: ${task.path}`}
              />
            </ListItem>
          ))
        ) : searchTerm.trim() ? (
          <Typography variant="body2" color="text.secondary">
            検索結果はありません。
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary">
            検索語を入力してください。
          </Typography>
        )}
      </List>
    </Container>
  );
};

export default SearchPage;