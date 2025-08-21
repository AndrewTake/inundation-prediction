import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { apiClient } from '../api/client';

// アプリケーション状態の定義
const initialState = {
  // プロジェクト関連
  projects: [],
  currentProject: null,
  
  // タスク関連
  tasks: {},
  currentTask: null,
  
  // UI状態
  loading: false,
  error: null,
  
  // ユーザー情報
  user: null,
  isAuthenticated: false
};

// アクションタイプ定義
const ActionTypes = {
  // プロジェクト
  SET_PROJECTS: 'SET_PROJECTS',
  SET_CURRENT_PROJECT: 'SET_CURRENT_PROJECT',
  ADD_PROJECT: 'ADD_PROJECT',
  UPDATE_PROJECT: 'UPDATE_PROJECT',
  DELETE_PROJECT: 'DELETE_PROJECT',
  
  // タスク
  SET_TASKS: 'SET_TASKS',
  SET_CURRENT_TASK: 'SET_CURRENT_TASK',
  ADD_TASK: 'ADD_TASK',
  UPDATE_TASK: 'UPDATE_TASK',
  DELETE_TASK: 'DELETE_TASK',
  
  // UI
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  
  // ユーザー
  SET_USER: 'SET_USER',
  SET_AUTHENTICATED: 'SET_AUTHENTICATED'
};

// リデューサー関数
const appReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_PROJECTS:
      return { ...state, projects: action.payload };
    
    case ActionTypes.SET_CURRENT_PROJECT:
      return { ...state, currentProject: action.payload };
    
    case ActionTypes.ADD_PROJECT:
      return { 
        ...state, 
        projects: [...state.projects, action.payload] 
      };
    
    case ActionTypes.UPDATE_PROJECT:
      return {
        ...state,
        projects: state.projects.map(project => 
          project.id === action.payload.id ? action.payload : project
        )
      };
    
    case ActionTypes.DELETE_PROJECT:
      return {
        ...state,
        projects: state.projects.filter(project => project.id !== action.payload)
      };
    
    case ActionTypes.SET_TASKS:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.projectId]: action.payload
        }
      };
    
    case ActionTypes.ADD_TASK:
      const projectTasks = state.tasks[action.projectId] || [];
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.projectId]: [...projectTasks, action.payload]
        }
      };
    
    case ActionTypes.UPDATE_TASK:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.projectId]: state.tasks[action.projectId].map(task =>
            task.id === action.payload.id ? action.payload : task
          )
        }
      };
    
    case ActionTypes.DELETE_TASK:
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [action.projectId]: state.tasks[action.projectId].filter(
            task => task.id !== action.payload
          )
        }
      };
    
    case ActionTypes.SET_LOADING:
      return { ...state, loading: action.payload };
    
    case ActionTypes.SET_ERROR:
      return { ...state, error: action.payload };
    
    case ActionTypes.CLEAR_ERROR:
      return { ...state, error: null };
    
    case ActionTypes.SET_USER:
      return { ...state, user: action.payload };
    
    case ActionTypes.SET_AUTHENTICATED:
      return { ...state, isAuthenticated: action.payload };
    
    default:
      return state;
  }
};

// Context作成
const AppContext = createContext();

// Provider コンポーネント
export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // アクション関数群
  const actions = {
    // プロジェクト操作
    async loadProjects() {
      dispatch({ type: ActionTypes.SET_LOADING, payload: true });
      try {
        const projects = await apiClient.getProjects();
        dispatch({ type: ActionTypes.SET_PROJECTS, payload: projects });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
      } finally {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    },

    async createProject(projectData) {
      try {
        const newProject = await apiClient.createProject(projectData);
        dispatch({ type: ActionTypes.ADD_PROJECT, payload: newProject });
        return newProject;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    async updateProject(projectId, updateData) {
      try {
        const updatedProject = await apiClient.updateProject(projectId, updateData);
        dispatch({ type: ActionTypes.UPDATE_PROJECT, payload: updatedProject });
        return updatedProject;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    async deleteProject(projectId) {
      try {
        await apiClient.deleteProject(projectId);
        dispatch({ type: ActionTypes.DELETE_PROJECT, payload: projectId });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    // タスク操作
    async loadTasks(projectId) {
      dispatch({ type: ActionTypes.SET_LOADING, payload: true });
      try {
        const tasks = await apiClient.getTasks(projectId);
        dispatch({ 
          type: ActionTypes.SET_TASKS, 
          projectId: projectId,
          payload: tasks 
        });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
      } finally {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    },

    async createTask(projectId, taskData) {
      try {
        const newTask = await apiClient.createTask(projectId, taskData);
        dispatch({ 
          type: ActionTypes.ADD_TASK, 
          projectId: projectId,
          payload: newTask 
        });
        return newTask;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    async updateTask(projectId, taskId, updateData) {
      try {
        const updatedTask = await apiClient.updateTask(projectId, taskId, updateData);
        dispatch({ 
          type: ActionTypes.UPDATE_TASK, 
          projectId: projectId,
          payload: updatedTask 
        });
        return updatedTask;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    async deleteTask(projectId, taskId) {
      try {
        await apiClient.deleteTask(projectId, taskId);
        dispatch({ 
          type: ActionTypes.DELETE_TASK, 
          projectId: projectId,
          payload: taskId 
        });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    // UI操作
    setCurrentProject(project) {
      dispatch({ type: ActionTypes.SET_CURRENT_PROJECT, payload: project });
    },

    setCurrentTask(task) {
      dispatch({ type: ActionTypes.SET_CURRENT_TASK, payload: task });
    },

    clearError() {
      dispatch({ type: ActionTypes.CLEAR_ERROR });
    }
  };

  // 初回ロード
  useEffect(() => {
    actions.loadProjects();
  }, []);

  return (
    <AppContext.Provider value={{ state, actions }}>
      {children}
    </AppContext.Provider>
  );
};

// カスタムフック
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

// 便利なセレクタフック
export const useProjects = () => {
  const { state } = useApp();
  return state.projects;
};

export const useCurrentProject = () => {
  const { state } = useApp();
  return state.currentProject;
};

export const useTasks = (projectId) => {
  const { state } = useApp();
  return state.tasks[projectId] || [];
};

export const useLoading = () => {
  const { state } = useApp();
  return state.loading;
};

export const useError = () => {
  const { state } = useApp();
  return state.error;
};