import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  LinearProgress,
  TextField,
  Button,
  Modal,
  Fade,
  Backdrop,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Collapse,
} from '@mui/material';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import LinkIcon from '@mui/icons-material/Link';
import { apiClient } from '../api/client';
import { useTemplate, useTheme, useHierarchyStyles } from '../templates/TemplateEngine';

/**
 * BFF構成対応タスクカード（FastAPI専用）
 * 全ての操作をFastAPI経由で実行
 */
const BFFTaskCard = ({ task, onTaskClick, currentTaskPath, user, level = 0 }) => {
  const theme = useTheme();
  const hierarchyStyles = useHierarchyStyles(level);
  
  const [hasSubtasks, setHasSubtasks] = useState(task.metadata?.has_subtasks || false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(task.metadata?.completion_percentage || 0);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [isLinksModalOpen, setIsLinksModalOpen] = useState(false);
  const [isCommentsModalOpen, setIsCommentsModalOpen] = useState(false);
  const [isVersionControlOpen, setIsVersionControlOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [filePath, setFilePath] = useState('');

  // タスククリックハンドラー
  const handleClick = async () => {
    if (!loading && hasSubtasks) {
      onTaskClick(task);
    }
  };

  // 進捗更新（FastAPI経由）
  const handleUpdateProgress = async () => {
    if (progress < 0 || progress > 100) {
      alert("進捗度は0から100の間で入力してください。");
      return;
    }
    
    try {
      setLoading(true);
      
      // FastAPI経由で進捗を更新
      await apiClient.updateTask(
        currentTaskPath.projectId, 
        task.id, 
        { 
          progress: progress,
          completion_percentage: progress
        },
        currentTaskPath.path
      );
      
      // ログも FastAPI 経由で追加
      if (comment.trim()) {
        await apiClient.addTaskLog(
          currentTaskPath.projectId,
          task.id,
          {
            action: 'progress_update',
            old_value: task.metadata?.completion_percentage || 0,
            new_value: progress,
            comment: comment,
            updated_by: user?.displayName || "匿名ユーザー"
          },
          currentTaskPath.path
        );
      }

      setComment('');
      console.log("進捗が更新されました:", progress);
    } catch (error) {
      console.error("進捗の更新に失敗しました: ", error);
      alert("進捗の更新に失敗しました");
    } finally {
      setLoading(false);
    }
  };
  
  // リンク追加（FastAPI経由）
  const handleAddLink = async () => {
    if (linkName.trim() === '' && linkUrl.trim() === '' && filePath.trim() === '') {
      alert("リンク名、URL、またはファイルパスを入力してください。");
      return;
    }
    
    try {
      setLoading(true);
      
      // FastAPI経由でリンクを追加
      await apiClient.addTaskLink(
        currentTaskPath.projectId,
        task.id,
        {
          name: linkName,
          url: linkUrl,
          file_path: filePath,
          updated_by: user?.displayName || "匿名ユーザー"
        },
        currentTaskPath.path
      );
      
      setLinkName('');
      setLinkUrl('');
      setFilePath('');
      console.log("リンクが追加されました");
    } catch (error) {
      console.error("リンクの追加に失敗しました:", error);
      alert("リンクの追加に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  // ステータス色の取得
  const getStatusColor = (status) => {
    const statusColors = {
      'todo': theme.colors.info,
      'in_progress': theme.colors.warning, 
      'completed': theme.colors.success,
      'on_hold': theme.colors.error
    };
    return statusColors[status] || theme.colors.info;
  };

  return (
    <>
      <Card 
        sx={{ 
          mb: 2, 
          borderRadius: 2, 
          boxShadow: 3,
          marginLeft: `${level * 16}px`,
          border: `1px solid ${hierarchyStyles.borderColor}`,
          backgroundColor: hierarchyStyles.backgroundColor,
          '&:hover': {
            boxShadow: theme.shadows.sm,
            transform: 'translateY(-1px)'
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '4px',
            backgroundColor: hierarchyStyles.primaryColor,
            borderRadius: `${theme.borderRadius.sm} 0 0 ${theme.borderRadius.sm}`
          }
        }}
      >
        <CardContent sx={{ cursor: hasSubtasks ? 'pointer' : 'default', p: 2, '&:last-child': { pb: 2 } }}>
          {/* タスクタイトル */}
          <Typography 
            variant="h6" 
            component="h3" 
            sx={{ 
              mb: 1, 
              fontSize: level > 2 ? '0.95rem' : '1rem',
              color: hierarchyStyles.primaryColor,
              fontWeight: 500
            }} 
            onClick={handleClick}
          >
            {task.title}
            {loading && <CircularProgress size={12} sx={{ ml: 1 }} />}
          </Typography>
          
          {/* 説明 */}
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mb: 1, 
              fontSize: level > 2 ? '0.75rem' : '0.8rem' 
            }}
          >
            {task.description}
          </Typography>

          {/* ステータスとレベル情報 */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Chip
              label={task.status?.replace('_', ' ') || 'todo'}
              size="small"
              sx={{
                backgroundColor: getStatusColor(task.status),
                color: '#ffffff',
                fontSize: '0.7rem',
                height: '20px'
              }}
            />
            
            <Chip
              label={`Level ${level}`}
              size="small"
              variant="outlined"
              sx={{
                borderColor: hierarchyStyles.borderColor,
                color: hierarchyStyles.primaryColor,
                fontSize: '0.65rem',
                height: '20px'
              }}
            />
            
            {task.metadata?.subtask_count > 0 && (
              <Chip
                label={`${task.metadata.subtask_count} subtasks`}
                size="small"
                variant="outlined"
                sx={{
                  borderColor: hierarchyStyles.borderColor,
                  color: hierarchyStyles.primaryColor,
                  fontSize: '0.65rem',
                  height: '20px'
                }}
              />
            )}
          </Box>

          {/* 進捗バー */}
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', mt: 1 }}>
            <LinearProgress 
              variant="determinate" 
              value={progress} 
              sx={{ 
                flexGrow: 1, 
                mr: 1, 
                height: 6,
                backgroundColor: hierarchyStyles.backgroundColor,
                '& .MuiLinearProgress-bar': {
                  backgroundColor: hierarchyStyles.primaryColor
                }
              }} 
            />
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
              {progress}%
            </Typography>
          </Box>

          {/* 進捗更新UI */}
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
            <TextField
              label="進捗度 (%)"
              type="number"
              variant="outlined"
              size="small"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              sx={{ mr: 1, flexGrow: 1 }}
              inputProps={{ min: 0, max: 100, style: { fontSize: '0.75rem', padding: '6px' } }}
              InputLabelProps={{ style: { fontSize: '0.75rem' } }}
              onClick={(e) => e.stopPropagation()}
            />
            <Button
              variant="contained"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateProgress();
              }}
              size="small"
              disabled={loading}
              sx={{
                backgroundColor: hierarchyStyles.primaryColor,
                fontSize: '0.75rem',
                minWidth: 80
              }}
            >
              {loading ? '更新中...' : '更新'}
            </Button>
          </Box>

          {/* コメント入力 */}
          <TextField
            label="コメント"
            variant="outlined"
            fullWidth
            multiline
            rows={1}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            sx={{ mt: 1 }}
            inputProps={{ style: { fontSize: '0.75rem', padding: '6px' } }}
            InputLabelProps={{ style: { fontSize: '0.75rem' } }}
            onClick={(e) => e.stopPropagation()}
          />

          {/* アクションボタン */}
          <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Button size="small" onClick={() => setIsLogsModalOpen(true)} sx={{ fontSize: '0.7rem' }}>
                ログを見る
              </Button>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip
                icon={<AssignmentIndIcon />}
                label="担当者"
                size="small"
                color="primary"
                sx={{ fontSize: '0.65rem', height: 18 }}
              />
              <Chip
                icon={<AccessTimeIcon />}
                label="期限"
                size="small"
                color="secondary"
                sx={{ fontSize: '0.65rem', height: 18 }}
              />
            </Box>
          </Box>

          {/* バージョン管理セクション */}
          <Box sx={{ mt: 2 }}>
            <Box 
              sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} 
              onClick={() => setIsVersionControlOpen(!isVersionControlOpen)}
            >
              <Typography variant="body2" component="span" sx={{ fontWeight: 'bold', fontSize: '0.8rem' }}>
                バージョン管理
              </Typography>
              <IconButton size="small">
                {isVersionControlOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
              </IconButton>
            </Box>
            
            <Collapse in={isVersionControlOpen} timeout="auto" unmountOnExit>
              <Box sx={{ mt: 1 }}>
                <Button 
                  size="small" 
                  sx={{ mb: 1, fontSize: '0.7rem' }} 
                  onClick={() => setIsLinksModalOpen(true)} 
                  startIcon={<LinkIcon />}
                >
                  リンクのログを見る
                </Button>
                
                <TextField
                  label="リンク名"
                  variant="outlined"
                  size="small"
                  fullWidth
                  value={linkName}
                  onChange={(e) => setLinkName(e.target.value)}
                  sx={{ mt: 1 }}
                  inputProps={{ style: { fontSize: '0.75rem', padding: '6px' } }}
                  InputLabelProps={{ style: { fontSize: '0.75rem' } }}
                />
                
                <TextField
                  label="URL"
                  variant="outlined"
                  size="small"
                  fullWidth
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  sx={{ mt: 1 }}
                  inputProps={{ style: { fontSize: '0.75rem', padding: '6px' } }}
                  InputLabelProps={{ style: { fontSize: '0.75rem' } }}
                />
                
                <TextField
                  label="ファイルパス"
                  variant="outlined"
                  size="small"
                  fullWidth
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  sx={{ mt: 1 }}
                  inputProps={{ style: { fontSize: '0.75rem', padding: '6px' } }}
                  InputLabelProps={{ style: { fontSize: '0.75rem' } }}
                />
                
                <Button
                  variant="outlined"
                  onClick={handleAddLink}
                  size="small"
                  fullWidth
                  disabled={loading}
                  sx={{ 
                    mt: 1,
                    borderColor: hierarchyStyles.borderColor,
                    color: hierarchyStyles.primaryColor
                  }}
                >
                  {loading ? 'リンク追加中...' : 'リンクを追加'}
                </Button>
              </Box>
            </Collapse>
          </Box>

          {/* コメント表示ボタン */}
          <Box sx={{ mt: 2 }}>
            <Button size="small" onClick={() => setIsCommentsModalOpen(true)} sx={{ fontSize: '0.7rem' }}>
              コメントを見る
            </Button>
          </Box>
        </CardContent>
      </Card>
      
      {/* 各種モーダル（実装は省略 - 必要に応じてFastAPI対応版を実装） */}
      {/* ログモーダル、リンクモーダル、コメントモーダルなど */}
    </>
  );
};

export default BFFTaskCard;