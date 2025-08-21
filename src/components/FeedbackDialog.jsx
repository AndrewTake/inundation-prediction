import React, { useEffect, useMemo, useRef, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import apiClient from '../api/client';

const FeedbackDialog = ({ open, onClose, projectId = null, context = 'general' }) => {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [messages, setMessages] = useState([]);
  const scrollRef = useRef(null);

  const storageKey = useMemo(() => {
    const pid = projectId ?? 'none';
    return `feedback:thread:${pid}:${context}`;
  }, [projectId, context]);

  const loadThread = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      const list = raw ? JSON.parse(raw) : [];
      setMessages(Array.isArray(list) ? list : []);
    } catch {
      setMessages([]);
    }
  };

  const saveThread = (list) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(list));
    } catch {
      // no-op
    }
  };

  useEffect(() => {
    if (open) {
      loadThread();
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    const payload = {
      message: text.trim(),
      projectId,
      context,
      timestamp: new Date().toISOString()
    };
    try {
      try {
        await apiClient.sendFeedback(payload);
      } catch (e) {
        const fallbackKey = 'local:feedback';
        const list = JSON.parse(localStorage.getItem(fallbackKey) || '[]');
        list.push(payload);
        localStorage.setItem(fallbackKey, JSON.stringify(list));
      }
      // ローカルのスレッドにも追記
      const next = [...messages, { ...payload, author: 'me' }];
      setMessages(next);
      saveThread(next);
      setText('');
      onClose?.();
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) onClose?.();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>機能に関する意見を送る</DialogTitle>
      <DialogContent>
        {/* ログ表示 */}
        <Box ref={scrollRef} sx={{ maxHeight: 280, overflowY: 'auto', mb: 2, pr: 1 }}>
          {messages.length === 0 ? (
            <Typography variant="body2" color="text.secondary">まだメッセージはありません。</Typography>
          ) : (
            messages.map((m, idx) => (
              <Box key={idx} sx={{ mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {new Date(m.timestamp).toLocaleString()} {m.author ? `- ${m.author}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{m.message}</Typography>
              </Box>
            ))
          )}
        </Box>
        {/* 入力欄 */}
        <TextField
          autoFocus
          margin="dense"
          label="ご意見・ご要望"
          fullWidth
          multiline
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>キャンセル</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={submitting || !text.trim()}>
          {submitting ? '送信中...' : '送信'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FeedbackDialog;



