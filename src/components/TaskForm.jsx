import React, { useState } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  Button, 
  Box,
  Typography,
  Chip
} from '@mui/material';
import { useTheme } from '../templates/TemplateEngine';

/**
 * タスク作成フォーム（FastAPI対応）
 * テンプレートエンジン統合
 */
const TaskForm = ({ 
  open, 
  onClose, 
  onSubmit, 
  level = 0, 
  collectionName = 'tasks'
}) => {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'todo'
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.title.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        ...formData,
        level,
        collection: collectionName,
        created_at: new Date().toISOString(),
        order: Date.now()
      });
      
      // フォームリセット
      setFormData({
        title: '',
        description: '',
        status: 'todo'
      });
    } catch (error) {
      console.error('Error creating task:', error);
    } finally {
      setLoading(false);
    }
  };

  const levelName = level === 0 ? 'Task' : 
                   level === 1 ? 'Subtask' : 
                   `Level ${level} Task`;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.borderRadius.lg
        }
      }}
    >
      <DialogTitle sx={{ 
        backgroundColor: theme.colors.primary,
        color: '#ffffff',
        mb: 2
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6">
            Add New {levelName}
          </Typography>
          <Chip 
            label={`Level ${level}`}
            size="small"
            sx={{
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              color: '#ffffff'
            }}
          />
        </Box>
      </DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 0 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.md }}>
            <TextField
              autoFocus
              required
              label={`${levelName} Title`}
              fullWidth
              value={formData.title}
              onChange={handleInputChange('title')}
              placeholder={`Enter ${levelName.toLowerCase()} title...`}
              variant="outlined"
              sx={{
                '& .MuiInputBase-root': {
                  backgroundColor: theme.colors.background
                }
              }}
            />
            
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={formData.description}
              onChange={handleInputChange('description')}
              placeholder={`Describe this ${levelName.toLowerCase()}...`}
              variant="outlined"
              sx={{
                '& .MuiInputBase-root': {
                  backgroundColor: theme.colors.background
                }
              }}
            />

            {/* メタ情報表示 */}
            <Box sx={{ 
              p: theme.spacing.sm,
              backgroundColor: theme.colors.background,
              borderRadius: theme.borderRadius.sm,
              border: `1px solid ${theme.colors.divider}`
            }}>
              <Typography variant="caption" color="text.secondary">
                Collection: {collectionName} • Level: {level} • Status: {formData.status}
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: theme.spacing.md }}>
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained"
            disabled={loading || !formData.title.trim()}
            sx={{
              backgroundColor: theme.colors.primary,
              minWidth: 120
            }}
          >
            {loading ? 'Creating...' : `Create ${levelName}`}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default TaskForm;