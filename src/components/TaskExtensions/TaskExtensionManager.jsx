import React, { useState } from 'react';
import { 
  Box, 
  Tabs, 
  Tab, 
  Card, 
  CardContent, 
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip
} from '@mui/material';
import {
  Description as DescriptionIcon,
  Link as LinkIcon,
  Comment as CommentIcon,
  Timeline as TimelineIcon,
  Assignment as AssignmentIcon,
  BugReport as BugIcon,
  CheckCircle as CheckIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';

// 拡張機能の定義
const TASK_EXTENSIONS = {
  description: {
    id: 'description',
    name: '詳細説明',
    icon: DescriptionIcon,
    description: 'タスクの詳細な説明・仕様書を追加',
    component: 'TaskDescription'
  },
  links: {
    id: 'links',
    name: '関連リンク',
    icon: LinkIcon,
    description: '外部リンク・参考資料を管理',
    component: 'TaskLinks'
  },
  comments: {
    id: 'comments',
    name: 'コメント',
    icon: CommentIcon,
    description: 'チーム内でのコメント・議論',
    component: 'TaskComments'
  },
  timeline: {
    id: 'timeline',
    name: 'タイムライン',
    icon: TimelineIcon,
    description: '作業履歴・変更ログを追跡',
    component: 'TaskTimeline'
  },
  checklist: {
    id: 'checklist',
    name: 'チェックリスト',
    icon: AssignmentIcon,
    description: '細かいタスクをチェックリスト化',
    component: 'TaskChecklist'
  },
  bugs: {
    id: 'bugs',
    name: 'バグトラッカー',
    icon: BugIcon,
    description: 'バグ報告・修正状況を管理',
    component: 'TaskBugs'
  },
  testing: {
    id: 'testing',
    name: 'テスト管理',
    icon: CheckIcon,
    description: 'テストケース・結果を管理',
    component: 'TaskTesting'
  },
  schedule: {
    id: 'schedule',
    name: 'スケジュール',
    icon: ScheduleIcon,
    description: '期限・マイルストーンを設定',
    component: 'TaskSchedule'
  }
};

const TaskExtensionManager = ({ task, onAddExtension, onRemoveExtension }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // タスクに追加済みの拡張機能
  const activeExtensions = task.extensions || [];

  // 利用可能な拡張機能（未追加のもの）
  const availableExtensions = Object.values(TASK_EXTENSIONS).filter(
    ext => !activeExtensions.includes(ext.id)
  );

  const handleAddExtension = (extensionId) => {
    onAddExtension(task.id, extensionId);
    setDialogOpen(false);
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <Box>
      {/* アクティブな拡張機能のタブ */}
      {activeExtensions.length > 0 && (
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            {activeExtensions.map((extId, index) => {
              const extension = TASK_EXTENSIONS[extId];
              const Icon = extension.icon;
              return (
                <Tab
                  key={extId}
                  label={extension.name}
                  icon={<Icon />}
                  iconPosition="start"
                />
              );
            })}
          </Tabs>
        </Box>
      )}

      {/* アクティブな拡張機能のコンテンツ */}
      {activeExtensions.length > 0 && (
        <Box sx={{ mb: 2 }}>
          {activeExtensions.map((extId, index) => {
            const extension = TASK_EXTENSIONS[extId];
            return (
              <Box
                key={extId}
                role="tabpanel"
                hidden={activeTab !== index}
              >
                {activeTab === index && (
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                        <Typography variant="h6">{extension.name}</Typography>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => onRemoveExtension(task.id, extId)}
                        >
                          削除
                        </Button>
                      </Box>
                      {/* ここに各拡張機能のコンポーネントを動的に読み込み */}
                      <ExtensionRenderer 
                        extension={extension}
                        task={task}
                      />
                    </CardContent>
                  </Card>
                )}
              </Box>
            );
          })}
        </Box>
      )}

      {/* 拡張機能追加ボタン */}
      <Button
        variant="outlined"
        onClick={() => setDialogOpen(true)}
        disabled={availableExtensions.length === 0}
      >
        機能を追加
      </Button>

      {/* 拡張機能選択ダイアログ */}
      <Dialog 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>タスクに機能を追加</DialogTitle>
        <DialogContent>
          <List>
            {availableExtensions.map(extension => {
              const Icon = extension.icon;
              return (
                <ListItem
                  key={extension.id}
                  button
                  onClick={() => handleAddExtension(extension.id)}
                >
                  <ListItemIcon>
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={extension.name}
                    secondary={extension.description}
                  />
                </ListItem>
              );
            })}
          </List>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

// 拡張機能コンポーネントの動的レンダラー
const ExtensionRenderer = ({ extension, task }) => {
  // 実際の実装では動的インポートを使用
  switch (extension.id) {
    case 'description':
      return <TaskDescriptionComponent task={task} />;
    case 'links':
      return <TaskLinksComponent task={task} />;
    case 'comments':
      return <TaskCommentsComponent task={task} />;
    case 'timeline':
      return <TaskTimelineComponent task={task} />;
    case 'checklist':
      return <TaskChecklistComponent task={task} />;
    case 'bugs':
      return <TaskBugsComponent task={task} />;
    case 'testing':
      return <TaskTestingComponent task={task} />;
    case 'schedule':
      return <TaskScheduleComponent task={task} />;
    default:
      return <Typography>機能を読み込んでいます...</Typography>;
  }
};

// プレースホルダーコンポーネント（実際の実装で個別ファイルに分離）
const TaskDescriptionComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      詳細説明機能
    </Typography>
    <Typography>
      ここにタスクの詳細説明・仕様書エディターが表示されます
    </Typography>
  </Box>
);

const TaskLinksComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      関連リンク管理
    </Typography>
    <Typography>
      外部リンク・参考資料の管理機能が表示されます
    </Typography>
  </Box>
);

const TaskCommentsComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      コメント機能
    </Typography>
    <Typography>
      チームメンバーとのコメント・議論機能が表示されます
    </Typography>
  </Box>
);

const TaskTimelineComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      タイムライン
    </Typography>
    <Typography>
      作業履歴・変更ログのタイムラインが表示されます
    </Typography>
  </Box>
);

const TaskChecklistComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      チェックリスト
    </Typography>
    <Typography>
      細かいタスクのチェックリスト機能が表示されます
    </Typography>
  </Box>
);

const TaskBugsComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      バグトラッカー
    </Typography>
    <Typography>
      バグ報告・修正状況の管理機能が表示されます
    </Typography>
  </Box>
);

const TaskTestingComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      テスト管理
    </Typography>
    <Typography>
      テストケース・テスト結果の管理機能が表示されます
    </Typography>
  </Box>
);

const TaskScheduleComponent = ({ task }) => (
  <Box>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      スケジュール管理
    </Typography>
    <Typography>
      期限・マイルストーンの設定機能が表示されます
    </Typography>
  </Box>
);

export default TaskExtensionManager;