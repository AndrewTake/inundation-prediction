import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  ConnectionLineType,
  MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Box,
  Paper,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  LinearProgress
} from '@mui/material';
import {
  CheckCircle,
  Schedule,
  RadioButtonUnchecked,
  Visibility,
  Edit
} from '@mui/icons-material';

// プロジェクトノードコンポーネント
const ProjectNode = ({ data }) => {
  const projectStyle = {
    background: 'linear-gradient(145deg, rgba(255, 215, 0, 0.95) 0%, rgba(255, 193, 7, 0.9) 100%)',
    border: '3px solid rgba(255, 215, 0, 0.6)',
    borderRadius: '25px',
    padding: '20px',
    minWidth: '200px',
    maxWidth: '280px',
    minHeight: '100px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(15px)',
    boxShadow: '0 12px 35px rgba(255, 193, 7, 0.4), 0 0 30px rgba(255, 215, 0, 0.3)',
    transition: 'all 0.3s ease',
    '&:hover': {
      transform: 'translateY(-8px) scale(1.02)',
      boxShadow: '0 20px 45px rgba(255, 193, 7, 0.6)'
    }
  };

  return (
    <Box sx={projectStyle}>
      <Handle type="source" position={Position.Bottom} />
      
      <Typography 
        variant="h5" 
        sx={{ 
          fontWeight: 'bold', 
          color: '#1565c0',
          textAlign: 'center',
          mb: 1,
          textShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}
      >
        📊 {data.name}
      </Typography>
      
      <Typography 
        variant="body2" 
        sx={{ 
          color: '#424242',
          textAlign: 'center',
          fontStyle: 'italic'
        }}
      >
        プロジェクト
      </Typography>

      {data.description && (
        <Typography 
          variant="caption" 
          sx={{ 
            color: '#666', 
            textAlign: 'center',
            mt: 1,
            lineHeight: 1.2
          }}
        >
          {data.description.length > 80 
            ? `${data.description.substring(0, 80)}...` 
            : data.description}
        </Typography>
      )}
    </Box>
  );
};

// カスタムノードコンポーネント
const TaskNode = ({ data }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle sx={{ color: 'success.main', fontSize: 16 }} />;
      case 'in_progress':
        return <Schedule sx={{ color: 'warning.main', fontSize: 16 }} />;
      case 'todo':
      default:
        return <RadioButtonUnchecked sx={{ color: '#424242', fontSize: 16 }} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'todo':
      default:
        return 'secondary';
    }
  };

  const getNodeStyle = (level) => {
    const baseStyle = {
      background: 'rgba(255, 255, 255, 0.9)',
      border: '2px solid rgba(255, 255, 255, 0.4)',
      borderRadius: '20px',
      padding: '16px',
      minWidth: '160px',
      maxWidth: '200px',
      minHeight: '180px',
      display: 'flex',
      flexDirection: 'column',
      backdropFilter: 'blur(10px)',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-5px)',
        boxShadow: '0 15px 35px rgba(0, 123, 191, 0.4)'
      }
    };

    switch (level) {
      case 0:
        return { 
          ...baseStyle, 
          background: 'linear-gradient(145deg, rgba(224, 247, 250, 0.95) 0%, rgba(178, 235, 242, 0.9) 100%)', 
          boxShadow: '0 8px 25px rgba(0, 188, 212, 0.25), 0 0 20px rgba(129, 212, 250, 0.15)',
          border: '2px solid rgba(129, 212, 250, 0.3)'
        };
      case 1:
        return { 
          ...baseStyle, 
          background: 'linear-gradient(145deg, rgba(232, 245, 233, 0.95) 0%, rgba(200, 230, 201, 0.9) 100%)', 
          boxShadow: '0 8px 25px rgba(76, 175, 80, 0.25), 0 0 20px rgba(165, 214, 167, 0.15)',
          border: '2px solid rgba(165, 214, 167, 0.3)'
        };
      case 2:
        return { 
          ...baseStyle, 
          background: 'linear-gradient(145deg, rgba(255, 248, 225, 0.95) 0%, rgba(255, 224, 178, 0.9) 100%)', 
          boxShadow: '0 8px 25px rgba(255, 193, 7, 0.25), 0 0 20px rgba(255, 224, 130, 0.15)',
          border: '2px solid rgba(255, 224, 130, 0.3)'
        };
      case 3:
        return { 
          ...baseStyle, 
          background: 'linear-gradient(145deg, rgba(248, 187, 208, 0.95) 0%, rgba(240, 98, 146, 0.9) 100%)', 
          boxShadow: '0 8px 25px rgba(233, 30, 99, 0.25), 0 0 20px rgba(248, 187, 208, 0.15)',
          border: '2px solid rgba(248, 187, 208, 0.3)'
        };
      default:
        return { 
          ...baseStyle, 
          background: 'linear-gradient(145deg, rgba(255, 245, 238, 0.95) 0%, rgba(255, 204, 188, 0.9) 100%)', 
          boxShadow: '0 8px 25px rgba(255, 87, 34, 0.25), 0 0 20px rgba(255, 204, 188, 0.15)',
          border: '2px solid rgba(255, 204, 188, 0.3)'
        };
    }
  };

  return (
    <Box sx={getNodeStyle(data.level)}>
        <Handle type="target" position={Position.Top} />
      
      {/* ヘッダー部分 */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {getStatusIcon(data.status)}
          <Typography variant="caption" sx={{ ml: 0.5, fontWeight: 'bold', color: '#666' }}>
            L{data.level}
          </Typography>
        </Box>
        <Chip 
          label={data.status} 
          size="small" 
          color={getStatusColor(data.status)}
          sx={{ height: 20, fontSize: '0.6rem' }}
        />
      </Box>
      
      {/* タスクタイトル */}
      <Typography 
        variant="body2" 
        sx={{ 
          fontWeight: 'bold', 
          mb: 1, 
          color: '#000',
          lineHeight: 1.3,
          flexGrow: 1,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        {data.title}
      </Typography>
      
      {/* 説明文 */}
      {data.description && (
        <Typography 
          variant="caption" 
          sx={{ 
            color: '#555', 
            mb: 1.5, 
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            lineHeight: 1.2,
            minHeight: '36px'
          }}
        >
          {data.description}
        </Typography>
      )}

      {/* 進捗バー */}
      <Box sx={{ mt: 'auto' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
          <Typography variant="caption" sx={{ color: '#666', fontSize: '0.65rem' }}>
            進捗
          </Typography>
          <Typography variant="caption" sx={{ color: '#000', fontWeight: 'bold', fontSize: '0.7rem' }}>
            {data.completion_percentage || 0}%
          </Typography>
        </Box>
        <LinearProgress 
          variant="determinate" 
          value={data.completion_percentage || 0}
          sx={{ 
            height: 8, 
            borderRadius: 4,
            backgroundColor: 'rgba(0,0,0,0.08)',
            '& .MuiLinearProgress-bar': {
              borderRadius: 4,
              backgroundColor: data.completion_percentage >= 100 
                ? '#4caf50' 
                : data.completion_percentage >= 50 
                ? '#2196f3' 
                : '#ff9800'
            }
          }}
        />
      </Box>
      
      {/* アクションボタン */}
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, mt: 1 }}>
        <Tooltip title="詳細を表示">
          <IconButton 
            size="small" 
            onClick={() => data.onView?.(data.id)}
            sx={{ 
              backgroundColor: 'rgba(33, 150, 243, 0.1)',
              color: '#2196f3',
              p: 0.5,
              '&:hover': {
                backgroundColor: 'rgba(33, 150, 243, 0.2)',
                transform: 'scale(1.05)'
              },
              transition: 'all 0.2s'
            }}
          >
            <Visibility sx={{ fontSize: 16 }} />
          </IconButton>
          </Tooltip>
        <Tooltip title="編集">
          <IconButton 
            size="small" 
            onClick={() => data.onEdit?.(data.id)}
            sx={{ 
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              color: '#4caf50',
              p: 0.5,
              '&:hover': {
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                transform: 'scale(1.05)'
              },
              transition: 'all 0.2s'
            }}
          >
            <Edit sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Box>
      
      <Handle type="source" position={Position.Bottom} />
    </Box>
  );
};

const TaskDiagram = ({ 
  tasks = [], 
  project = null,
  onTaskView, 
  onTaskEdit,
  width = '100%',
  height = '600px',
  focusNodeId = null
}) => {
  // 位置保存/復元ユーティリティ
  const getPositionsStorageKey = useCallback((projectId) => `diagram:positions:${projectId}`, []);
  const loadSavedPositions = useCallback((projectId) => {
    if (!projectId) return {};
    try {
      const raw = localStorage.getItem(getPositionsStorageKey(projectId));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, [getPositionsStorageKey]);

  const saveTimerRef = useRef(null);
  const scheduleSavePositions = useCallback((projectId, positionsObject) => {
    if (!projectId) return;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(getPositionsStorageKey(projectId), JSON.stringify(positionsObject));
      } catch {
        // no-op
      }
    }, 300);
  }, [getPositionsStorageKey]);

  // ビューポート保存/復元ユーティリティ（ズーム/パン）
  const getViewportStorageKey = useCallback((projectId) => `diagram:viewport:${projectId}`, []);
  const loadSavedViewport = useCallback((projectId) => {
    if (!projectId) return null;
    try {
      const raw = localStorage.getItem(getViewportStorageKey(projectId));
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number' && typeof parsed.zoom === 'number') {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [getViewportStorageKey]);

  const saveViewportTimerRef = useRef(null);
  const scheduleSaveViewport = useCallback((projectId, viewport) => {
    if (!projectId || !viewport) return;
    if (saveViewportTimerRef.current) {
      clearTimeout(saveViewportTimerRef.current);
    }
    saveViewportTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(getViewportStorageKey(projectId), JSON.stringify(viewport));
      } catch {
        // no-op
      }
    }, 200);
  }, [getViewportStorageKey]);

  // ノードタイプの定義（useMemoでメモ化）
  const nodeTypes = useMemo(() => ({
    taskNode: TaskNode,
    projectNode: ProjectNode,
  }), []);
  // タスク階層をReact Flowのノードとエッジに変換
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    console.log('TaskDiagram received tasks:', tasks);
    console.log('TaskDiagram received project:', project);
    
    let nodes = [];
    let edges = [];

    const savedPositions = project ? loadSavedPositions(project.id) : {};

    // プロジェクトノードを作成（最上位）
    if (project) {
      const projectNodeId = `project-${project.id}`;
      nodes.push({
        id: projectNodeId,
        type: 'projectNode',
        position: savedPositions[projectNodeId] || { x: 0, y: 0 }, // 保存済みがあれば優先
        data: {
          ...project,
          onView: () => {}, // プロジェクト用の空の関数
          onEdit: () => {}
        },
        draggable: true,
        style: {
          cursor: 'grab'
        }
      });
    }

    if (!tasks || tasks.length === 0) {
      console.log('No tasks to display');
      return { nodes, edges };
    }

    // レベル別にタスクをグループ化
    const levelGroups = {};
    tasks.forEach(t => {
      if (!levelGroups[t.level]) levelGroups[t.level] = [];
      levelGroups[t.level].push(t);
    });

    // 親子関係を考慮したツリーレイアウトアルゴリズム
    const buildTree = () => {
      // ルートタスク（parent_idがnullまたは未定義）を見つける
      const rootTasks = tasks.filter(task => !task.parent_id);
      const taskMap = new Map(tasks.map(task => [task.id, task]));
      
      // 各タスクの子タスクを計算
      const childrenMap = new Map();
      tasks.forEach(task => {
        if (task.parent_id && taskMap.has(task.parent_id)) {
          if (!childrenMap.has(task.parent_id)) {
            childrenMap.set(task.parent_id, []);
          }
          childrenMap.get(task.parent_id).push(task);
        }
      });

      // ツリー構造を構築
      const buildNodeTree = (task, level = 0) => {
        const children = childrenMap.get(task.id) || [];
        return {
          ...task,
          level,
          children: children.map(child => buildNodeTree(child, level + 1))
        };
      };

      return rootTasks.map(root => buildNodeTree(root));
    };

    const treeStructure = buildTree();

    // 改良型円形レイアウト（確実なノード配置）
    const calculateBalancedCircularPositions = (trees) => {
      const positions = new Map();

      // レベル別の半径を計算
      const getLevelRadius = (level) => {
        const baseRadius = 500; // Level 0の基本半径を大きめに
        const radiusIncrement = 350; // レベル間の距離も大きめに
        return baseRadius + (level * radiusIncrement);
      };

      // 各レベルでのノード配置角度を計算
      const positionNodesByLevel = (trees) => {
        if (trees.length === 0) return;

        // Level 0 (ルートタスク) を配置
        trees.forEach((tree, rootIndex) => {
          const rootAngle = (2 * Math.PI * rootIndex) / trees.length;
          const rootRadius = getLevelRadius(0);
          const rootX = Math.cos(rootAngle) * rootRadius;
          const rootY = Math.sin(rootAngle) * rootRadius;
          
          positions.set(tree.id, { x: rootX, y: rootY });
          
          // 各ルートタスクに割り当てられたセクター内で子ノードを配置
          positionChildNodes(tree, 0, rootAngle, (2 * Math.PI) / trees.length);
        });
      };

      const positionChildNodes = (parentNode, parentLevel, centerAngle, sectorWidth) => {
        if (!parentNode.children || parentNode.children.length === 0) return;

        const childLevel = parentLevel + 1;
        const childRadius = getLevelRadius(childLevel);
        const childCount = parentNode.children.length;
        
        // 子ノードの配置角度を計算（親の周りに均等分散）
        parentNode.children.forEach((child, childIndex) => {
          // セクター内で均等分散
          const angleSpread = Math.min(sectorWidth * 0.8, Math.PI); // セクター幅の80%以内、最大180度
          const startAngle = centerAngle - angleSpread / 2;
          
          let childAngle;
          if (childCount === 1) {
            // 子が一つの場合は親と同じ角度
            childAngle = centerAngle;
          } else {
            // 複数の子がある場合は均等分散
            childAngle = startAngle + (angleSpread * childIndex) / (childCount - 1);
          }
          
          // 角度の正規化
          childAngle = ((childAngle % (2 * Math.PI)) + (2 * Math.PI)) % (2 * Math.PI);
          
          const x = Math.cos(childAngle) * childRadius;
          const y = Math.sin(childAngle) * childRadius;
          
          // ノード位置を確実に設定
          positions.set(child.id, { x, y });
          
          // 次のレベルの子ノードも再帰的に配置
          const nextSectorWidth = sectorWidth / Math.max(childCount, 1) * 0.9;
          positionChildNodes(child, childLevel, childAngle, nextSectorWidth);
        });
      };

      positionNodesByLevel(trees);
      return positions;
    };

    const positions = calculateBalancedCircularPositions(treeStructure);

    // タスクノードの生成
    const taskNodes = tasks.map((task, index) => {
      const calculated = positions.get(task.id) || { 
        x: (index % 5 - 2) * 300, 
        y: task.level * 300 + 300 
      };
      const pos = savedPositions[task.id] || calculated;
      
      return {
        id: task.id,
        type: 'taskNode',
        position: pos,
        data: {
          ...task,
          onView: onTaskView,
          onEdit: onTaskEdit
        },
        draggable: true,
        style: {
          cursor: 'grab'
        }
      };
    });

    nodes = [...nodes, ...taskNodes];

    // プロジェクトノードを中央に配置
    if (project) {
      const projectNodeIndex = nodes.findIndex(node => node.id === `project-${project.id}`);
      if (projectNodeIndex !== -1) {
        nodes[projectNodeIndex].position = { x: 0, y: 0 }; // 中央配置
      }
    }

    // エッジの生成
    // 1. プロジェクトからルートタスクへのエッジ
    if (project) {
      const rootTasks = tasks.filter(task => !task.parent_id);
      rootTasks.forEach(task => {
        edges.push({
          id: `project-${project.id}-${task.id}`,
          source: `project-${project.id}`,
          target: task.id,
          type: 'smoothstep',
          animated: true,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
            color: 'rgba(255, 255, 255, 0.8)'
          },
          style: {
            strokeWidth: 3,
            stroke: 'rgba(255, 255, 255, 0.6)',
            filter: 'drop-shadow(0 0 8px rgba(135, 206, 235, 0.4))'
          }
        });
      });
    }

    // 2. タスク間の親子関係エッジ
    const taskEdges = tasks
      .filter(task => task.parent_id)
      .map(task => ({
        id: `${task.parent_id}-${task.id}`,
        source: task.parent_id,
        target: task.id,
        type: 'smoothstep',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: 'rgba(255, 255, 255, 0.7)'
        },
        style: {
          strokeWidth: 2,
          stroke: 'rgba(255, 255, 255, 0.5)',
          filter: 'drop-shadow(0 0 6px rgba(135, 206, 235, 0.3))'
        }
      }));

    edges = [...edges, ...taskEdges];

    return { nodes, edges };
  }, [tasks, project, onTaskView, onTaskEdit]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 親子関係マップを構築
  const parentChildMap = useMemo(() => {
    const map = new Map();
    
    // プロジェクトノードの子（ルートタスク）を追加
    if (project) {
      const rootTasks = tasks.filter(task => !task.parent_id);
      map.set(`project-${project.id}`, rootTasks.map(task => task.id));
    }
    
    // タスクの親子関係を追加
    tasks.forEach(task => {
      if (task.parent_id) {
        if (!map.has(task.parent_id)) {
          map.set(task.parent_id, []);
        }
        map.get(task.parent_id).push(task.id);
      }
    });
    
    return map;
  }, [tasks, project]);

  // 再帰的に全ての子孫ノードを取得
  const getAllDescendants = useCallback((nodeId, visited = new Set()) => {
    if (visited.has(nodeId)) return [];
    visited.add(nodeId);
    
    const directChildren = parentChildMap.get(nodeId) || [];
    const allDescendants = [...directChildren];
    
    directChildren.forEach(childId => {
      allDescendants.push(...getAllDescendants(childId, visited));
    });
    
    return allDescendants;
  }, [parentChildMap]);

  // カスタムノード変更ハンドラー（親子連動移動）
  const handleNodesChange = useCallback((changes) => {
    const positionChanges = changes.filter(change => 
      change.type === 'position' && change.dragging
    );
    
    if (positionChanges.length > 0) {
      setNodes((prevNodes) => {
        const nodeMap = new Map(prevNodes.map(node => [node.id, node]));
        const updatedNodes = [...prevNodes];
        
        positionChanges.forEach(change => {
          const parentId = change.id;
          const parentNode = nodeMap.get(parentId);
          
          if (!parentNode || !change.position) return;
          
          // 親ノードの移動量を計算
          const deltaX = change.position.x - parentNode.position.x;
          const deltaY = change.position.y - parentNode.position.y;
          
          // 全ての子孫ノードを取得
          const descendants = getAllDescendants(parentId);
          
          // 親ノードを更新
          const parentIndex = updatedNodes.findIndex(node => node.id === parentId);
          if (parentIndex !== -1) {
            updatedNodes[parentIndex] = {
              ...updatedNodes[parentIndex],
              position: change.position
            };
          }
          
          // 子孫ノードを一体移動
          descendants.forEach(childId => {
            const childIndex = updatedNodes.findIndex(node => node.id === childId);
            if (childIndex !== -1) {
              const currentChild = updatedNodes[childIndex];
              updatedNodes[childIndex] = {
                ...currentChild,
                position: {
                  x: currentChild.position.x + deltaX,
                  y: currentChild.position.y + deltaY
                }
              };
            }
          });
        });
        // 位置の保存（デバウンス）
        const positionsObject = updatedNodes.reduce((acc, n) => {
          if (n && n.id && n.position) {
            acc[n.id] = { x: n.position.x, y: n.position.y };
          }
          return acc;
        }, {});
        scheduleSavePositions(project?.id, positionsObject);
        return updatedNodes;
      });
    } else {
      // 位置変更以外の変更は通常通り処理
      onNodesChange(changes);
    }
  }, [getAllDescendants, onNodesChange, scheduleSavePositions, setNodes, project?.id]);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const savedViewport = project ? loadSavedViewport(project.id) : null;
  const handleMoveEnd = useCallback((event, viewport) => {
    if (!project?.id) return;
    if (viewport && typeof viewport.x === 'number' && typeof viewport.y === 'number' && typeof viewport.zoom === 'number') {
      scheduleSaveViewport(project.id, viewport);
    }
  }, [project?.id, scheduleSaveViewport]);

  // フォーカスノードへセンタリング（初回）
  const initialViewport = useMemo(() => {
    if (!savedViewport && focusNodeId && initialNodes && initialNodes.length > 0) {
      const target = initialNodes.find(n => n.id === focusNodeId);
      if (target && target.position) {
        // React FlowのdefaultViewportはキャンバス座標。ここでは簡易的にターゲット中心へ。
        return { x: -target.position.x, y: -target.position.y, zoom: 0.5 };
      }
    }
    return savedViewport || { x: 0, y: 0, zoom: 0.01 };
  }, [savedViewport, focusNodeId, initialNodes]);


  if (!tasks || tasks.length === 0) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center', height }}>
        <Typography variant="h6" color="text.secondary">
          表示するタスクがありません
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          タスクを作成してダイアグラムを表示してください
        </Typography>
      </Paper>
    );
  }

  return (
    <Box sx={{ 
      width, 
      height, 
      background: 'linear-gradient(180deg, #87CEEB 0%, #4682B4 50%, #191970 100%)',
      borderRadius: 2,
      overflow: 'hidden',
      position: 'relative',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.1) 2px, transparent 2px), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.08) 1px, transparent 1px), radial-gradient(circle at 40% 90%, rgba(255,255,255,0.06) 3px, transparent 3px)',
        pointerEvents: 'none'
      }
    }}>
      <style>
        {`
          .task-node:hover, .project-node:hover {
            cursor: grab !important;
          }
          
          .task-node:active, .project-node:active {
            cursor: grabbing !important;
          }
          
          .react-flow__node.dragging {
            box-shadow: 0 10px 30px rgba(0,0,0,0.3) !important;
          }
        `}
      </style>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        connectionLineType={ConnectionLineType.SmoothStep}
        fitView={false}
        maxZoom={2.0}
        minZoom={0.001}
        defaultViewport={initialViewport}
        onMoveEnd={handleMoveEnd}
        nodeOrigin={[0.5, 0.5]}
        preventScrolling={false}
        attributionPosition="bottom-left"
      >
        <MiniMap 
          nodeStrokeColor="rgba(255,255,255,0.6)"
          nodeColor="rgba(135, 206, 235, 0.8)"
          nodeBorderRadius={12}
          maskColor="rgba(25, 25, 112, 0.3)"
          style={{
            backgroundColor: 'rgba(70, 130, 180, 0.9)',
            border: '2px solid rgba(255,255,255,0.3)',
            borderRadius: '16px',
            boxShadow: '0 8px 20px rgba(25, 25, 112, 0.3)',
            backdropFilter: 'blur(10px)'
          }}
        />
        <Controls 
          className="custom-controls"
          style={{
            backgroundColor: 'rgba(70, 130, 180, 0.9)',
            border: '2px solid rgba(255,255,255,0.3)',
            borderRadius: '16px',
            boxShadow: '0 8px 20px rgba(25, 25, 112, 0.3)',
            padding: '8px',
            backdropFilter: 'blur(10px)'
          }}
          showZoom={true}
          showFitView={true}
          showInteractive={true}
        />
        <Background 
          variant="dots" 
          gap={30} 
          size={1.5} 
          color="rgba(255, 255, 255, 0.15)" 
          style={{ 
            opacity: 0.4
          }}
        />
      </ReactFlow>
    </Box>
  );
};

export default TaskDiagram;