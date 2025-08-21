const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

console.log('API Client: Simple mode - no authentication');
console.log('API_BASE_URL:', API_BASE_URL);

class ApiClient {
  async getHeaders() {
    return {
      'Content-Type': 'application/json'
    };
  }

  async request(endpoint, options = {}) {
    try {
      const headers = await this.getHeaders();
      const config = {
        ...options,
        headers: {
          ...headers,
          ...options.headers
        }
      };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // プロジェクト関連のメソッド
  async getProjects() {
    return this.request('/projects/');
  }

  async getProject(projectId) {
    return this.request(`/projects/${projectId}`);
  }

  async createProject(projectData) {
    return this.request('/projects/', {
      method: 'POST',
      body: JSON.stringify(projectData)
    });
  }

  async updateProject(projectId, projectData) {
    return this.request(`/projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(projectData)
    });
  }

  async deleteProject(projectId) {
    return this.request(`/projects/${projectId}`, {
      method: 'DELETE'
    });
  }

  // タスク関連のメソッド（メインタスクのみ）
  async getTasks(projectId, level = null) {
    const params = new URLSearchParams();
    if (level !== null) {
      params.append('level', level);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${query}`);
  }

  async getTask(projectId, taskId) {
    return this.request(`/projects/${projectId}/tasks/${taskId}`);
  }

  async createTask(projectId, taskData) {
    return this.request(`/projects/${projectId}/tasks/`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  }

  // サブタスク関連のメソッド（階層構造）
  async getSubtasks(projectId, parentTaskId) {
    return this.request(`/projects/${projectId}/tasks/${parentTaskId}/subtasks`);
  }

  async getSubtask(projectId, parentTaskId, subtaskId) {
    return this.request(`/projects/${projectId}/tasks/${parentTaskId}/subtasks/${subtaskId}`);
  }

  async createSubtask(projectId, parentTaskId, subtaskData) {
    return this.request(`/projects/${projectId}/tasks/${parentTaskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify(subtaskData)
    });
  }

  async updateSubtask(projectId, parentTaskId, subtaskId, subtaskData) {
    return this.request(`/projects/${projectId}/tasks/${parentTaskId}/subtasks/${subtaskId}`, {
      method: 'PUT',
      body: JSON.stringify(subtaskData)
    });
  }

  async deleteSubtask(projectId, parentTaskId, subtaskId) {
    return this.request(`/projects/${projectId}/tasks/${parentTaskId}/subtasks/${subtaskId}`, {
      method: 'DELETE'
    });
  }

  // パンくずリスト取得
  async getTaskBreadcrumbs(projectId, taskId) {
    return this.request(`/projects/${projectId}/tasks/${taskId}/breadcrumbs`);
  }

  async updateTask(projectId, taskId, taskData, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) {
      params.append('task_path', taskPath);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}${query}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });
  }

  async deleteTask(projectId, taskId, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) {
      params.append('task_path', taskPath);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}${query}`, {
      method: 'DELETE'
    });
  }

  async searchTasks(projectId, query) {
    const params = new URLSearchParams();
    params.append('q', query);
    return this.request(`/projects/${projectId}/tasks/search?${params.toString()}`);
  }

  // 全階層タスクを再帰的に取得
  async getAllTasksHierarchy(projectId) {
    try {
      console.log('Getting all tasks hierarchy for project:', projectId);
      // メインタスクを取得
      const mainTasksResponse = await this.getTasks(projectId);
      console.log('Main tasks response:', mainTasksResponse);
      const allTasks = [...(mainTasksResponse.tasks || [])];
      
      // 各タスクのサブタスクを再帰的に取得
      const getSubtasksRecursively = async (taskId) => {
        try {
          const subtasksResponse = await this.getSubtasks(projectId, taskId);
          const subtasks = subtasksResponse.subtasks || [];
          
          for (const subtask of subtasks) {
            allTasks.push(subtask);
            // さらに深いサブタスクを取得
            await getSubtasksRecursively(subtask.id);
          }
        } catch (error) {
          // サブタスクがない場合は無視
          console.debug(`No subtasks for task ${taskId}:`, error.message);
        }
      };
      
      // 各メインタスクについてサブタスクを再帰取得
      for (const task of mainTasksResponse.tasks || []) {
        await getSubtasksRecursively(task.id);
      }
      
      console.log('Final all tasks hierarchy result:', allTasks);
      return { tasks: allTasks, count: allTasks.length };
    } catch (error) {
      console.error('Failed to get all tasks hierarchy:', error);
      throw error;
    }
  }

  // 階層構造タスク専用メソッド
  async getHierarchyTasks(projectId, options = {}) {
    const params = new URLSearchParams();
    
    if (options.path) params.append('path', options.path);
    if (options.level !== undefined) params.append('level', options.level);
    if (options.include_children) params.append('include_children', 'true');
    if (options.include_metadata) params.append('include_metadata', 'true');
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/hierarchy/tasks/${projectId}${query}`);
  }

  async getHierarchyBreadcrumbs(projectId, path = null) {
    const params = new URLSearchParams();
    if (path) params.append('path', path);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/hierarchy/breadcrumbs/${projectId}${query}`);
  }

  async getHierarchyTree(projectId, maxDepth = 3) {
    const params = new URLSearchParams();
    params.append('max_depth', maxDepth.toString());
    
    return this.request(`/hierarchy/tree/${projectId}?${params.toString()}`);
  }

  // BFF専用メソッド（タスク操作）
  async addTaskLog(projectId, taskId, logData, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/logs${query}`, {
      method: 'POST',
      body: JSON.stringify(logData)
    });
  }

  async addTaskLink(projectId, taskId, linkData, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/links${query}`, {
      method: 'POST',
      body: JSON.stringify(linkData)
    });
  }

  async getTaskLogs(projectId, taskId, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/logs${query}`);
  }

  async getTaskLinks(projectId, taskId, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/links${query}`);
  }

  async getTaskComments(projectId, taskId, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/comments${query}`);
  }

  async addTaskComment(projectId, taskId, commentData, taskPath = null) {
    const params = new URLSearchParams();
    if (taskPath) params.append('task_path', taskPath);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/projects/${projectId}/tasks/${taskId}/comments${query}`, {
      method: 'POST',
      body: JSON.stringify(commentData)
    });
  }

  // フィードバック送信（存在しない場合は呼び出し側でフォールバック）
  async sendFeedback(feedbackData) {
    return this.request(`/feedback`, {
      method: 'POST',
      body: JSON.stringify(feedbackData)
    });
  }


  // 認証関連メソッドは削除済み（シンプルモード）
}

// シングルトンインスタンスをエクスポート
export const apiClient = new ApiClient();
export default apiClient;