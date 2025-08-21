/**
 * Firebase階層構造パス管理クラス（完全汎用化版）
 * 無制限の深度 projects/projectId/tasks/taskId/subtasks/subtaskId/subtasks_2/.../subtasks_N に対応
 */
class PathManager {
  constructor() {
    // 深度制限なし - 動的に拡張可能
    this.COLLECTION_PATTERNS = {
      ROOT: 'projects',
      TASKS: 'tasks',
      SUBTASKS: 'subtasks',
      SUBTASKS_NUMBERED: /^subtasks_(\d+)$/,
      LOGS: 'logs',
      COMMENTS: 'comments',
      LINKS_LOG: 'links_log'
    };
  }

  /**
   * パス文字列を構造化オブジェクトに変換
   */
  parsePath(pathString) {
    if (!pathString) return this.createEmptyStructure();
    
    const segments = pathString.split('/').filter(segment => segment.length > 0);
    const structure = this.createEmptyStructure();

    try {
      // projects/{projectId}
      if (segments.length >= 2 && segments[0] === this.COLLECTION_PATTERNS.ROOT) {
        structure.projectId = segments[1];
        
        let currentIndex = 2;
        let currentDepth = 0;
        
        // 動的に階層を解析
        while (currentIndex < segments.length - 1) {
          const collection = segments[currentIndex];
          const documentId = segments[currentIndex + 1];
          
          if (this.isTaskCollection(collection)) {
            structure.hierarchy.push({
              collection,
              documentId,
              depth: currentDepth,
              level: this.getCollectionLevel(collection),
              fullPath: segments.slice(0, currentIndex + 2).join('/'),
              parentPath: currentIndex > 2 ? segments.slice(0, currentIndex).join('/') : null
            });
            
            currentDepth++;
            currentIndex += 2;
          } else {
            // logs, comments, links_log などの子コレクション
            structure.pathType = collection;
            if (structure.hierarchy.length > 0) {
              structure.hierarchy[structure.hierarchy.length - 1].childCollection = collection;
            }
            break;
          }
        }
        
        structure.depth = currentDepth;
        structure.maxLevel = this.getMaxLevelFromHierarchy(structure.hierarchy);
        structure.isValid = structure.hierarchy.length > 0;
      }
      
    } catch (error) {
      console.error('Path parsing error:', error);
      structure.isValid = false;
    }
    
    return structure;
  }

  /**
   * 空の構造オブジェクトを作成
   */
  createEmptyStructure() {
    return {
      projectId: null,
      hierarchy: [],
      depth: 0,
      maxLevel: 0,
      isValid: false,
      pathType: 'unknown'
    };
  }

  /**
   * 階層からの最大レベルを取得
   */
  getMaxLevelFromHierarchy(hierarchy) {
    return hierarchy.reduce((max, level) => {
      return Math.max(max, level.level);
    }, 0);
  }

  /**
   * コレクション名からレベル番号を取得
   */
  getCollectionLevel(collection) {
    if (collection === this.COLLECTION_PATTERNS.TASKS) return 0;
    if (collection === this.COLLECTION_PATTERNS.SUBTASKS) return 1;
    
    const match = collection.match(this.COLLECTION_PATTERNS.SUBTASKS_NUMBERED);
    if (match) {
      return parseInt(match[1]);
    }
    
    return 0;
  }

  /**
   * 構造化オブジェクトからパス文字列を生成
   */
  buildPath(structure) {
    if (!structure.isValid || !structure.projectId) {
      return null;
    }

    let pathSegments = [this.COLLECTION_PATTERNS.ROOT, structure.projectId];
    
    structure.hierarchy.forEach(level => {
      pathSegments.push(level.collection, level.documentId);
    });

    // 子コレクションがある場合
    const lastLevel = structure.hierarchy[structure.hierarchy.length - 1];
    if (lastLevel && lastLevel.childCollection) {
      pathSegments.push(lastLevel.childCollection);
    }

    return pathSegments.join('/');
  }

  /**
   * 次の階層のコレクション名を取得（動的生成）
   */
  getNextCollectionName(currentPath) {
    const structure = this.parsePath(currentPath);
    if (!structure.isValid) return null;

    const lastLevel = structure.hierarchy[structure.hierarchy.length - 1];
    if (!lastLevel) return this.COLLECTION_PATTERNS.TASKS;

    const collection = lastLevel.collection;
    
    if (collection === this.COLLECTION_PATTERNS.TASKS) {
      return this.COLLECTION_PATTERNS.SUBTASKS;
    }
    
    if (collection === this.COLLECTION_PATTERNS.SUBTASKS) {
      return 'subtasks_2';
    }
    
    const match = collection.match(this.COLLECTION_PATTERNS.SUBTASKS_NUMBERED);
    if (match) {
      const currentNumber = parseInt(match[1]);
      return `subtasks_${currentNumber + 1}`;
    }
    
    return null;
  }

  /**
   * 特定のレベルのコレクション名を生成
   */
  getCollectionNameByLevel(level) {
    if (level === 0) return this.COLLECTION_PATTERNS.TASKS;
    if (level === 1) return this.COLLECTION_PATTERNS.SUBTASKS;
    return `subtasks_${level}`;
  }

  /**
   * 親階層のパスを取得
   */
  getParentPath(currentPath) {
    const structure = this.parsePath(currentPath);
    if (!structure.isValid || structure.hierarchy.length === 0) {
      return null;
    }

    const parentStructure = { ...structure };
    parentStructure.hierarchy = parentStructure.hierarchy.slice(0, -1);
    parentStructure.depth = parentStructure.hierarchy.length;
    parentStructure.maxLevel = this.getMaxLevelFromHierarchy(parentStructure.hierarchy);
    
    if (parentStructure.hierarchy.length === 0) {
      return `${this.COLLECTION_PATTERNS.ROOT}/${structure.projectId}`;
    }
    
    return this.buildPath(parentStructure);
  }

  /**
   * 子階層のパスを生成
   */
  getChildPath(parentPath, documentId, childCollection = null) {
    const structure = this.parsePath(parentPath);
    if (!structure.isValid) return null;

    const childStructure = { ...structure };
    
    if (childCollection) {
      // 特定の子コレクション
      const lastLevel = childStructure.hierarchy[childStructure.hierarchy.length - 1];
      if (lastLevel) {
        lastLevel.childCollection = childCollection;
      }
    } else {
      // 次の階層のタスクコレクション
      const nextCollection = this.getNextCollectionName(parentPath);
      if (!nextCollection) return null;
      
      const nextLevel = this.getCollectionLevel(nextCollection);
      const fullPath = `${parentPath}/${nextCollection}/${documentId}`;
      
      childStructure.hierarchy.push({
        collection: nextCollection,
        documentId,
        depth: structure.depth,
        level: nextLevel,
        fullPath,
        parentPath
      });
      childStructure.depth++;
      childStructure.maxLevel = Math.max(childStructure.maxLevel, nextLevel);
    }

    return this.buildPath(childStructure);
  }

  /**
   * パンくずリスト生成（動的階層対応）
   */
  generateBreadcrumbs(currentPath, projectData = null, taskDataMap = null) {
    const structure = this.parsePath(currentPath);
    if (!structure.isValid) return [];

    const breadcrumbs = [];
    
    // プロジェクトレベル
    breadcrumbs.push({
      label: projectData?.name || `Project ${structure.projectId}`,
      path: `${this.COLLECTION_PATTERNS.ROOT}/${structure.projectId}`,
      level: -1,
      type: 'project',
      collection: 'projects'
    });

    // 各階層レベル（動的に生成）
    structure.hierarchy.forEach((hierarchyLevel, index) => {
      const taskData = taskDataMap?.[hierarchyLevel.documentId];
      const levelName = this.getCollectionDisplayName(hierarchyLevel.collection, hierarchyLevel.level);
      const taskTitle = taskData?.title || `${levelName} ${hierarchyLevel.documentId}`;
      
      breadcrumbs.push({
        label: taskTitle,
        path: hierarchyLevel.fullPath,
        level: hierarchyLevel.level,
        depth: index,
        type: 'task',
        collection: hierarchyLevel.collection,
        documentId: hierarchyLevel.documentId
      });
    });

    return breadcrumbs;
  }

  /**
   * コレクション表示名を取得（レベル対応）
   */
  getCollectionDisplayName(collection, level = null) {
    if (collection === this.COLLECTION_PATTERNS.TASKS) return 'Task';
    if (collection === this.COLLECTION_PATTERNS.SUBTASKS) return 'Subtask';
    
    if (collection.startsWith('subtasks_')) {
      const match = collection.match(this.COLLECTION_PATTERNS.SUBTASKS_NUMBERED);
      if (match) {
        const levelNum = parseInt(match[1]);
        return `Level ${levelNum} Task`;
      }
    }
    
    return level !== null ? `Level ${level} Task` : collection;
  }

  /**
   * タスクコレクションかどうかを判定
   */
  isTaskCollection(collectionName) {
    return collectionName === this.COLLECTION_PATTERNS.TASKS ||
           collectionName === this.COLLECTION_PATTERNS.SUBTASKS ||
           this.COLLECTION_PATTERNS.SUBTASKS_NUMBERED.test(collectionName);
  }

  /**
   * 階層の深度情報を取得
   */
  getHierarchyInfo(currentPath) {
    const structure = this.parsePath(currentPath);
    if (!structure.isValid) return null;

    return {
      currentDepth: structure.depth,
      maxLevel: structure.maxLevel,
      canAddSubtask: true, // 制限なし
      nextCollectionName: this.getNextCollectionName(currentPath),
      hierarchyChain: structure.hierarchy.map(h => ({
        collection: h.collection,
        level: h.level,
        documentId: h.documentId
      }))
    };
  }

  /**
   * URL パスからFirebase パスに変換
   */
  urlToFirebasePath(urlPath, projectId) {
    if (!urlPath || !projectId) return null;
    
    const cleanPath = urlPath.replace(/^\/+|\/+$/g, '');
    const segments = cleanPath.split('/').filter(s => s.length > 0);
    
    if (segments.length >= 3 && segments[0] === 'projects' && segments[1] === projectId) {
      return segments.join('/');
    }
    
    return null;
  }

  /**
   * Firebase パスからURL パスに変換
   */
  firebaseToUrlPath(firebasePath) {
    if (!firebasePath) return null;
    return `/${firebasePath}`;
  }

  /**
   * 階層レベル間の関係を分析
   */
  analyzeHierarchyRelations(currentPath) {
    const structure = this.parsePath(currentPath);
    if (!structure.isValid) return null;

    const relations = {
      ancestors: [],
      descendants: [],
      siblings: [],
      currentLevel: structure.hierarchy[structure.hierarchy.length - 1]
    };

    // 祖先（親、祖父母など）
    for (let i = 0; i < structure.hierarchy.length - 1; i++) {
      relations.ancestors.push(structure.hierarchy[i]);
    }

    // 同レベル（兄弟）の推定パス生成
    const currentLevel = relations.currentLevel;
    if (currentLevel && currentLevel.parentPath) {
      relations.siblingCollectionPath = currentLevel.parentPath;
    }

    return relations;
  }

  /**
   * パフォーマンス最適化用のパス予測
   */
  predictCommonPaths(basePath) {
    const structure = this.parsePath(basePath);
    if (!structure.isValid) return [];

    const predictions = [];
    
    // 子コレクションの予測
    const childCollections = [
      this.COLLECTION_PATTERNS.LOGS,
      this.COLLECTION_PATTERNS.COMMENTS,
      this.COLLECTION_PATTERNS.LINKS_LOG
    ];

    childCollections.forEach(childCollection => {
      predictions.push({
        path: `${basePath}/${childCollection}`,
        type: childCollection,
        preloadPriority: 'high'
      });
    });

    // 次の階層レベルの予測
    const nextCollection = this.getNextCollectionName(basePath);
    if (nextCollection) {
      predictions.push({
        path: `${basePath}/${nextCollection}`,
        type: 'next_level',
        preloadPriority: 'medium'
      });
    }

    return predictions;
  }
}

// シングルトンインスタンス
export const pathManager = new PathManager();

// React フック
import { useMemo } from 'react';
import { useLocation, useParams } from 'react-router-dom';

export const usePathStructure = () => {
  const location = useLocation();
  const params = useParams();
  
  return useMemo(() => {
    const firebasePath = pathManager.urlToFirebasePath(location.pathname, params.projectId);
    return pathManager.parsePath(firebasePath);
  }, [location.pathname, params.projectId]);
};

export const useBreadcrumbs = (projectData = null, taskDataMap = null) => {
  const location = useLocation();
  const params = useParams();
  
  return useMemo(() => {
    const firebasePath = pathManager.urlToFirebasePath(location.pathname, params.projectId);
    return pathManager.generateBreadcrumbs(firebasePath, projectData, taskDataMap);
  }, [location.pathname, params.projectId, projectData, taskDataMap]);
};

export const useHierarchyInfo = () => {
  const location = useLocation();
  const params = useParams();
  
  return useMemo(() => {
    const firebasePath = pathManager.urlToFirebasePath(location.pathname, params.projectId);
    return pathManager.getHierarchyInfo(firebasePath);
  }, [location.pathname, params.projectId]);
};

export default PathManager;