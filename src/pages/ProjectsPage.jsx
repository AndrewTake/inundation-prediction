import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Grid,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import {
  Add as AddIcon,
  Folder as FolderIcon,
  Timeline as TimelineIcon,
  Search as SearchIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useTemplate, useTheme } from '../templates/TemplateEngine';
import { apiClient } from '../api/client';
import UserSettings from '../components/UserSettings';
import { getCurrentUser } from '../utils/userUtils';

/**
 * プロジェクト一覧ページ（FastAPI専用）
 */
const ProjectsPage = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  
  // テンプレート取得
  const layoutTemplate = useTemplate('layout', 'default');
  const cardTemplate = useTemplate('hierarchyCard', 0, 'default');
  const buttonTemplate = useTemplate('button', 'contained', 'medium', 'primary');
  
  // 状態管理
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // プロジェクト作成ダイアログの状態
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    description: ''
  });
  const [creating, setCreating] = useState(false);

  // ユーザー設定の状態
  const [userSettingsOpen, setUserSettingsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // 初期化
  useEffect(() => {
    // ユーザー情報を初期化
    const user = getCurrentUser();
    setCurrentUser(user);
  }, []);

  // プロジェクトデータ取得
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getProjects();
        setProjects(response.projects || []);
      } catch (err) {
        console.error('Error fetching projects:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // プロジェクト選択
  const handleProjectClick = (project) => {
    navigate(`/projects/${project.id}/tasks`);
  };

  // 階層ビューへ
  const handleHierarchyView = (project) => {
    navigate(`/projects/${project.id}/hierarchy`);
  };

  // 検索ページへ
  const handleSearch = (project) => {
    navigate(`/projects/${project.id}/search`);
  };

  // プロジェクト作成処理
  const handleCreateProject = async () => {
    if (!createForm.name.trim()) {
      alert('プロジェクト名を入力してください');
      return;
    }

    try {
      setCreating(true);
      const newProject = await apiClient.createProject({
        name: createForm.name.trim(),
        description: createForm.description.trim()
      });
      
      // プロジェクト一覧に追加
      setProjects(prev => [newProject, ...prev]);
      
      // ダイアログを閉じる
      setCreateDialogOpen(false);
      setCreateForm({ name: '', description: '' });
      
      // 成功メッセージ（オプション）
      console.log('プロジェクトが正常に作成されました:', newProject);
      
    } catch (err) {
      console.error('プロジェクト作成エラー:', err);
      alert('プロジェクトの作成に失敗しました: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  // フォーム入力処理
  const handleFormChange = (field, value) => {
    setCreateForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // プロジェクト削除機能（開発モードのみ）
  const handleDeleteProject = async (projectId, projectName) => {
    // 開発モードのみで削除可能
    const isDevelopment = import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true';
    if (!isDevelopment) {
      alert('削除機能は開発モードでのみ利用可能です');
      return;
    }

    if (window.confirm(`プロジェクト「${projectName}」を削除しますか？\n※このプロジェクトのすべてのタスクも削除されます。\n※この操作は取り消せません。`)) {
      try {
        await apiClient.deleteProject(projectId);
        
        // プロジェクト一覧から削除
        setProjects(prev => prev.filter(project => project.id !== projectId));
        
        console.log('プロジェクトが削除されました:', projectName);
      } catch (err) {
        console.error('プロジェクト削除エラー:', err);
        alert('プロジェクトの削除に失敗しました: ' + err.message);
      }
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading projects...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">
          Error loading projects: {error}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      {/* ヘッダー */}
      <Box sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 4
      }}>
        <Typography variant="h3" component="h1" sx={{
          color: theme.colors.primary,
          fontWeight: 600
        }}>
          洪水予測システム - プロジェクト一覧
        </Typography>
        
        {/* ユーザー情報とアクションボタン */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {currentUser && (
            <Chip
              icon={<PersonIcon />}
              label={currentUser.name}
              color="primary"
              onClick={() => setUserSettingsOpen(true)}
              sx={{ cursor: 'pointer' }}
            />
          )}
          
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          sx={{
            ...buttonTemplate,
            backgroundColor: theme.colors.primary
          }}
          onClick={() => setCreateDialogOpen(true)}
        >
          新規プロジェクト
        </Button>
        </Box>
      </Box>

      {/* プロジェクト一覧 */}
      <Grid container spacing={3}>
        {projects.map((project) => (
          <Grid item xs={12} md={6} lg={4} key={project.id}>
            <Card
              sx={{
                ...cardTemplate,
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: theme.shadows.md
                }
              }}
              onClick={() => handleProjectClick(project)}
            >
              <CardContent sx={{ p: theme.spacing.lg }}>
                {/* プロジェクトヘッダー */}
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <FolderIcon sx={{
                    color: theme.colors.primary,
                    fontSize: '2rem',
                    mr: 2
                  }} />
                  <Typography variant="h5" component="h2" sx={{
                    color: theme.colors.text.primary,
                    fontWeight: 600,
                    flex: 1
                  }}>
                    {project.name}
                  </Typography>
                </Box>

                {/* 説明 */}
                <Typography variant="body2" color="text.secondary" sx={{
                  mb: 3,
                  minHeight: '40px',
                  lineHeight: 1.5
                }}>
                  {project.description}
                </Typography>

                {/* メタデータ */}
                <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                  <Chip
                    label="アクティブ"
                    size="small"
                    color="success"
                    sx={{ fontSize: '0.75rem' }}
                  />
                  {project.created_at && (
                    <Chip
                      label={`作成: ${new Date(project.created_at).toLocaleDateString()}`}
                      size="small"
                      variant="outlined"
                      sx={{ fontSize: '0.7rem' }}
                    />
                  )}
                </Box>

                {/* アクションボタン */}
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 2,
                  pt: 2,
                  borderTop: `1px solid ${theme.colors.divider}`
                }}>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProjectClick(project);
                    }}
                    sx={{
                      backgroundColor: theme.colors.primary,
                      fontSize: '0.8rem'
                    }}
                  >
                    タスクを開く
                  </Button>
                  
                  <Box>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleHierarchyView(project);
                      }}
                      sx={{
                        color: theme.colors.info,
                        mr: 1
                      }}
                    >
                      <TimelineIcon fontSize="small" />
                    </IconButton>
                    
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSearch(project);
                      }}
                      sx={{
                        color: theme.colors.secondary,
                        mr: 1
                      }}
                    >
                      <SearchIcon fontSize="small" />
                    </IconButton>
                    
                    {/* 削除ボタン（開発モードのみ） */}
                    {(import.meta.env.DEV || import.meta.env.VITE_DEV_MODE === 'true') && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProject(project.id, project.name);
                        }}
                        sx={{
                          color: 'error.main',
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
                    )}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {projects.length === 0 && (
        <Box sx={{
          textAlign: 'center',
          py: 8,
          color: theme.colors.text.secondary
        }}>
          <FolderIcon sx={{ fontSize: '4rem', color: theme.colors.divider, mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            プロジェクトがありません
          </Typography>
          <Typography variant="body2">
            最初のプロジェクトを作成して、洪水予測システムの開発を開始しましょう
          </Typography>
        </Box>
      )}

      {/* 説明文 */}
      <Box sx={{
        mt: 6,
        p: 3,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.md,
        border: `1px solid ${theme.colors.divider}`
      }}>
        <Typography variant="h6" gutterBottom sx={{
          color: theme.colors.primary,
          fontWeight: 600
        }}>
          洪水予測システムについて
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
          このシステムは、AI技術を活用した洪水予測・警戒システムです。
          気象データと地形データを統合分析し、リアルタイムで洪水リスクを予測します。
          階層構造でプロジェクトを管理し、効率的な開発プロセスを実現します。
        </Typography>
      </Box>

      {/* プロジェクト作成ダイアログ */}
      <Dialog 
        open={createDialogOpen} 
        onClose={() => !creating && setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>新規プロジェクト作成</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              autoFocus
              label="プロジェクト名"
              fullWidth
              variant="outlined"
              value={createForm.name}
              onChange={(e) => handleFormChange('name', e.target.value)}
              sx={{ mb: 3 }}
              placeholder="例: Webアプリケーション開発"
              required
            />
            
            <TextField
              label="説明"
              fullWidth
              multiline
              rows={4}
              variant="outlined"
              value={createForm.description}
              onChange={(e) => handleFormChange('description', e.target.value)}
              placeholder="プロジェクトの詳細説明を入力してください..."
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 2 }}>
          <Button 
            onClick={() => setCreateDialogOpen(false)}
            disabled={creating}
          >
            キャンセル
          </Button>
          <Button 
            variant="contained" 
            onClick={handleCreateProject}
            disabled={creating || !createForm.name.trim()}
            sx={{ minWidth: 120 }}
          >
            {creating ? <CircularProgress size={20} color="inherit" /> : 'プロジェクトを作成'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ユーザー設定ダイアログ */}
      <UserSettings 
        open={userSettingsOpen}
        onClose={() => setUserSettingsOpen(false)}
      />
    </Container>
  );
};

export default ProjectsPage;