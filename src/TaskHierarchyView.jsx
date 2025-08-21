// src/TaskHierarchyView.jsx

import React from 'react';
import { ReactFlow, MiniMap, Controls, Background } from '@xyflow/react';
import { Box } from '@mui/material';

// @xyflow/react のスタイルをインポート
import '@xyflow/react/dist/style.css';


const flowStyles = {
  width: '100%',
  height: '70vh',
};

const TaskHierarchyView = ({ nodes, edges }) => {
  return (
    <Box sx={{
      width: '100%',
      height: '70vh',
      mb: 4,
      '& .react-flow__controls-button': {
        backgroundColor: '#2196F3',
        color: '#fff',
        borderBottom: '1px solid #ffffff',
        '&:hover': {
          backgroundColor: '#1E88E5',
        }
      },
      '& .react-flow__controls-button:last-child': {
        borderBottom: 'none',
      },
      '& .react-flow__minimap-mask': {
        fill: 'rgba(255, 255, 255, 0.2)',
      },
      '& .react-flow__minimap': {
        backgroundColor: 'transparent',
      }
    }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        style={{
          backgroundColor: '#121212',
        }}
      >
        <MiniMap
          nodeColor={(n) => {
            if (n.type === 'input') return '#2196F3';
            return '#4db6ac';
          }}
        />
        <Controls />
      </ReactFlow>
    </Box>
  );
};

export default TaskHierarchyView;

