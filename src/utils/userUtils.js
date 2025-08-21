// シンプルなユーザー識別システム（認証なし）

export const getCurrentUser = () => {
  // 1. 設定済みユーザー情報を取得
  const savedUser = localStorage.getItem('current_user');
  if (savedUser) {
    try {
      return JSON.parse(savedUser);
    } catch (e) {
      // 古い形式の場合（文字列のみ）
      return {
        id: generateUserId(),
        name: savedUser,
        device: navigator.platform,
        created_at: new Date().toISOString()
      };
    }
  }

  // 2. 初回起動時：デフォルトユーザーを作成
  const defaultUser = {
    id: generateUserId(),
    name: 'デフォルトユーザー', // ユーザーが後で変更可能
    device: navigator.platform,
    created_at: new Date().toISOString()
  };

  localStorage.setItem('current_user', JSON.stringify(defaultUser));
  return defaultUser;
};

export const setCurrentUser = (name) => {
  const existingUser = getCurrentUser();
  const updatedUser = {
    ...existingUser,
    name: name,
    updated_at: new Date().toISOString()
  };

  localStorage.setItem('current_user', JSON.stringify(updatedUser));
  return updatedUser;
};

export const generateUserId = () => {
  // ブラウザ固有の簡易ID生成
  const existing = localStorage.getItem('user_id');
  if (existing) return existing;

  const id = 'user_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  localStorage.setItem('user_id', id);
  return id;
};

// アクティビティログ用
export const createActivityLog = (action, details = {}) => {
  const user = getCurrentUser();
  return {
    user_id: user.id,
    user_name: user.name,
    action: action, // 'comment_added', 'progress_updated', 'task_created' など
    details: details,
    timestamp: new Date().toISOString(),
    device: navigator.platform,
    user_agent: navigator.userAgent.substr(0, 100) // 短縮
  };
};