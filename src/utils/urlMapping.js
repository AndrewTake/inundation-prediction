import apiClient from '../api/client';

/**
 * URLマッピングユーティリティ
 * シンプルURL ↔ 内部階層構造の変換を行う
 */

class URLMapper {
  constructor() {
    // タスク階層情報のキャッシュ
    this.hierarchyCache = new Map();
  }

  /**
   * シンプルURL（/projects/123/tasks/456/789/101）から階層情報を取得
   * @param {string} projectId 
   * @param {string} simplePath - "456/789/101" 形式
   * @returns {Promise<Object>} { taskIds: ['456', '789', '101'], currentTask: taskData, hierarchy: [...] }
   */
  async parseSimplePath(projectId, simplePath) {
    const taskIds = simplePath.split('/').filter(Boolean);
    if (taskIds.length === 0) return null;

    const currentTaskId = taskIds[taskIds.length - 1];
    const cacheKey = `${projectId}:${currentTaskId}`;

    // キャッシュをチェック
    if (this.hierarchyCache.has(cacheKey)) {
      return this.hierarchyCache.get(cacheKey);
    }

    try {
      // パンくずリストAPIで階層情報を取得
      const breadcrumbsResponse = await apiClient.getTaskBreadcrumbs(projectId, currentTaskId);
      const hierarchy = breadcrumbsResponse.breadcrumbs || [];
      
      // 現在のタスク情報を取得
      const currentTask = await apiClient.getTask(projectId, currentTaskId);

      const result = {
        taskIds,
        currentTaskId,
        currentTask,
        hierarchy,
        projectId
      };

      // キャッシュに保存（5分間）
      this.hierarchyCache.set(cacheKey, result);
      setTimeout(() => this.hierarchyCache.delete(cacheKey), 5 * 60 * 1000);

      return result;
    } catch (error) {
      console.error('階層情報の取得に失敗:', error);
      return null;
    }
  }

  /**
   * 階層情報からシンプルURLパスを生成
   * @param {Array} hierarchy - パンくずリスト配列
   * @returns {string} "456/789/101" 形式のパス
   */
  buildSimplePath(hierarchy) {
    return hierarchy.map(item => item.id).join('/');
  }

  /**
   * 現在のパスに新しいタスクIDを追加したシンプルパスを生成
   * @param {string} currentSimplePath - "456/789" 形式
   * @param {string} newTaskId - 追加するタスクID
   * @returns {string} "456/789/101" 形式のパス
   */
  appendToPath(currentSimplePath, newTaskId) {
    const cleanPath = currentSimplePath.replace(/^\/+|\/+$/g, '');
    return cleanPath ? `${cleanPath}/${newTaskId}` : newTaskId;
  }

  /**
   * シンプルパスからフル階層URLを構築
   * @param {string} projectId 
   * @param {string} simplePath 
   * @returns {string} フルURL
   */
  buildFullURL(projectId, simplePath) {
    return `/projects/${projectId}/tasks/${simplePath}`;
  }

  /**
   * 現在のタスクの親タスクIDを取得
   * @param {Object} hierarchyInfo - parseSimplePathの戻り値
   * @returns {string|null} 親タスクID
   */
  getParentTaskId(hierarchyInfo) {
    if (!hierarchyInfo || !hierarchyInfo.hierarchy) return null;
    
    const hierarchy = hierarchyInfo.hierarchy;
    if (hierarchy.length <= 1) return null;
    
    // 現在のタスクの一つ前が親
    return hierarchy[hierarchy.length - 2].id;
  }

  /**
   * キャッシュをクリア
   */
  clearCache() {
    this.hierarchyCache.clear();
  }
}

// シングルトンインスタンス
export const urlMapper = new URLMapper();
export default urlMapper;