import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
  Box,
  Chip
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import { getCurrentUser, setCurrentUser } from '../utils/userUtils';

const UserSettings = ({ open, onClose }) => {
  const [currentUser, setCurrentUserState] = useState(null);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (open) {
      const user = getCurrentUser();
      setCurrentUserState(user);
      setNewName(user.name);
    }
  }, [open]);

  const handleSave = () => {
    if (newName.trim()) {
      const updatedUser = setCurrentUser(newName.trim());
      setCurrentUserState(updatedUser);
      onClose();
      // ページをリロードして変更を反映
      window.location.reload();
    }
  };

  if (!currentUser) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <PersonIcon />
          ユーザー設定
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Box mb={3}>
          <Typography variant="h6" gutterBottom>
            現在のユーザー情報
          </Typography>
          <Box display="flex" gap={1} mb={2}>
            <Chip label={`名前: ${currentUser.name}`} color="primary" />
            <Chip label={`デバイス: ${currentUser.device}`} variant="outlined" />
          </Box>
          <Typography variant="body2" color="text.secondary">
            ID: {currentUser.id}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            作成日時: {new Date(currentUser.created_at).toLocaleString()}
          </Typography>
        </Box>

        <TextField
          fullWidth
          label="ユーザー名を変更"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="例: 田中太郎"
          helperText="コメントや進捗更新時に表示される名前です"
          margin="normal"
        />

        <Box mt={2}>
          <Typography variant="body2" color="text.secondary">
            💡 この名前は今後のコメントや進捗更新時に記録されます
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          キャンセル
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained"
          disabled={!newName.trim()}
        >
          保存
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default UserSettings;