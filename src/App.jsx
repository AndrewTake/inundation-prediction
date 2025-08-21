import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProjectsPage from './pages/ProjectsPage';
import SimpleTaskPage from './pages/SimpleTaskPage';
import TaskSearchPage from './pages/TaskSearchPage';
import HierarchyPage from './pages/HierarchyPage';
import TaskHierarchyPage from './pages/TaskHierarchyPage';
import HierarchicalTaskPage from './pages/HierarchicalTaskPage';
import TaskDetailPage from './pages/TaskDetailPage';
import ProjectDiagramPage from './pages/ProjectDiagramPage';

console.log('App: Simple mode - no authentication required');

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:projectId/tasks" element={<SimpleTaskPage />} />
      <Route path="/projects/:projectId/tasks/*" element={<TaskDetailPage />} />
      <Route path="/projects/:projectId/diagram" element={<ProjectDiagramPage />} />
      <Route path="/projects/:projectId/hierarchy" element={<HierarchyPage />} />
      <Route path="/projects/:projectId/task-hierarchy" element={<TaskHierarchyPage />} />
      <Route path="/projects/:projectId/search" element={<TaskSearchPage />} />
    </Routes>
  );
}

export default App;