/**
 * 階層タスクテンプレートシステム
 * 複雑なプロジェクト構造を簡単に生成
 */

// ソフトウェア開発プロジェクト用テンプレート
export const SOFTWARE_DEVELOPMENT_TEMPLATE = {
  id: 'software-dev',
  name: 'ソフトウェア開発プロジェクト',
  description: 'フルスタックWeb開発の標準的な構造',
  maxDepth: 5,
  structure: [
    {
      title: '要件定義・設計',
      level: 0,
      extensions: ['description', 'links', 'schedule'],
      children: [
        {
          title: '要件分析',
          level: 1,
          extensions: ['description', 'checklist'],
          children: [
            { title: 'ユーザーストーリー作成', level: 2 },
            { title: '機能要件定義', level: 2 },
            { title: '非機能要件定義', level: 2 }
          ]
        },
        {
          title: 'システム設計',
          level: 1,
          extensions: ['description', 'links'],
          children: [
            { title: 'アーキテクチャ設計', level: 2 },
            { title: 'データベース設計', level: 2 },
            { title: 'API設計', level: 2 }
          ]
        }
      ]
    },
    {
      title: 'フロントエンド開発',
      level: 0,
      extensions: ['description', 'bugs', 'testing'],
      children: [
        {
          title: 'UI/UX設計',
          level: 1,
          children: [
            { title: 'ワイヤーフレーム作成', level: 2 },
            { title: 'デザインシステム構築', level: 2 },
            { title: 'プロトタイプ作成', level: 2 }
          ]
        },
        {
          title: 'コンポーネント開発',
          level: 1,
          extensions: ['checklist', 'testing'],
          children: [
            { title: '共通コンポーネント', level: 2 },
            { title: 'ページコンポーネント', level: 2 },
            { title: '状態管理実装', level: 2 }
          ]
        }
      ]
    },
    {
      title: 'バックエンド開発',
      level: 0,
      extensions: ['description', 'bugs', 'testing'],
      children: [
        {
          title: 'API開発',
          level: 1,
          extensions: ['testing', 'description'],
          children: [
            { title: 'REST API実装', level: 2 },
            { title: '認証・認可システム', level: 2 },
            { title: 'データ処理ロジック', level: 2 }
          ]
        },
        {
          title: 'データベース構築',
          level: 1,
          children: [
            { title: 'マイグレーション作成', level: 2 },
            { title: 'シードデータ作成', level: 2 },
            { title: 'インデックス最適化', level: 2 }
          ]
        }
      ]
    },
    {
      title: 'テスト・品質管理',
      level: 0,
      extensions: ['testing', 'bugs', 'checklist'],
      children: [
        {
          title: '単体テスト',
          level: 1,
          extensions: ['testing'],
          children: [
            { title: 'フロントエンドテスト', level: 2 },
            { title: 'バックエンドテスト', level: 2 },
            { title: 'カバレッジ測定', level: 2 }
          ]
        },
        {
          title: '結合テスト',
          level: 1,
          extensions: ['testing', 'bugs'],
          children: [
            { title: 'API結合テスト', level: 2 },
            { title: 'E2Eテスト', level: 2 },
            { title: 'パフォーマンステスト', level: 2 }
          ]
        }
      ]
    },
    {
      title: 'デプロイ・運用',
      level: 0,
      extensions: ['description', 'schedule', 'checklist'],
      children: [
        {
          title: 'デプロイ準備',
          level: 1,
          extensions: ['checklist'],
          children: [
            { title: '環境設定', level: 2 },
            { title: 'CI/CDパイプライン', level: 2 },
            { title: 'セキュリティ設定', level: 2 }
          ]
        },
        {
          title: '運用・監視',
          level: 1,
          children: [
            { title: 'ログ監視設定', level: 2 },
            { title: 'メトリクス収集', level: 2 },
            { title: 'アラート設定', level: 2 }
          ]
        }
      ]
    }
  ]
};

// 研究プロジェクト用テンプレート
export const RESEARCH_PROJECT_TEMPLATE = {
  id: 'research',
  name: '研究プロジェクト',
  description: '学術研究・調査プロジェクトの標準構造',
  maxDepth: 4,
  structure: [
    {
      title: '文献調査・先行研究',
      level: 0,
      extensions: ['links', 'description'],
      children: [
        { title: '関連研究の調査', level: 1 },
        { title: '理論的背景の整理', level: 1 },
        { title: 'ギャップ分析', level: 1 }
      ]
    },
    {
      title: '研究計画・設計',
      level: 0,
      extensions: ['description', 'schedule'],
      children: [
        { title: '研究仮説の設定', level: 1 },
        { title: '実験設計', level: 1 },
        { title: 'データ収集計画', level: 1 }
      ]
    },
    {
      title: 'データ収集・実験',
      level: 0,
      extensions: ['schedule', 'checklist'],
      children: [
        { title: '実験実施', level: 1 },
        { title: 'データ品質管理', level: 1 },
        { title: '予備分析', level: 1 }
      ]
    },
    {
      title: 'データ分析・考察',
      level: 0,
      extensions: ['description', 'links'],
      children: [
        { title: '統計解析', level: 1 },
        { title: '結果の解釈', level: 1 },
        { title: '考察・議論', level: 1 }
      ]
    },
    {
      title: '論文執筆・発表',
      level: 0,
      extensions: ['checklist', 'schedule'],
      children: [
        { title: '論文執筆', level: 1 },
        { title: '査読対応', level: 1 },
        { title: '学会発表準備', level: 1 }
      ]
    }
  ]
};

// マーケティングキャンペーン用テンプレート
export const MARKETING_CAMPAIGN_TEMPLATE = {
  id: 'marketing',
  name: 'マーケティングキャンペーン',
  description: 'デジタルマーケティング施策の標準構造',
  maxDepth: 4,
  structure: [
    {
      title: '市場調査・分析',
      level: 0,
      extensions: ['description', 'links'],
      children: [
        { title: 'ターゲット分析', level: 1 },
        { title: '競合分析', level: 1 },
        { title: '市場規模調査', level: 1 }
      ]
    },
    {
      title: '戦略・企画',
      level: 0,
      extensions: ['description', 'schedule'],
      children: [
        { title: 'マーケティング戦略策定', level: 1 },
        { title: 'クリエイティブ企画', level: 1 },
        { title: '予算配分計画', level: 1 }
      ]
    },
    {
      title: 'コンテンツ制作',
      level: 0,
      extensions: ['checklist', 'schedule'],
      children: [
        { title: '広告クリエイティブ', level: 1 },
        { title: 'Webコンテンツ', level: 1 },
        { title: 'SNSコンテンツ', level: 1 }
      ]
    },
    {
      title: 'キャンペーン実施',
      level: 0,
      extensions: ['schedule', 'timeline'],
      children: [
        { title: 'プロモーション開始', level: 1 },
        { title: 'パフォーマンス監視', level: 1 },
        { title: '最適化・改善', level: 1 }
      ]
    },
    {
      title: '効果測定・分析',
      level: 0,
      extensions: ['description', 'links'],
      children: [
        { title: 'KPI測定', level: 1 },
        { title: 'ROI分析', level: 1 },
        { title: 'レポート作成', level: 1 }
      ]
    }
  ]
};

// テンプレート管理クラス
export class HierarchyTemplateManager {
  constructor() {
    this.templates = new Map([
      [SOFTWARE_DEVELOPMENT_TEMPLATE.id, SOFTWARE_DEVELOPMENT_TEMPLATE],
      [RESEARCH_PROJECT_TEMPLATE.id, RESEARCH_PROJECT_TEMPLATE],
      [MARKETING_CAMPAIGN_TEMPLATE.id, MARKETING_CAMPAIGN_TEMPLATE]
    ]);
  }

  // 利用可能なテンプレート一覧を取得
  getAvailableTemplates() {
    return Array.from(this.templates.values());
  }

  // テンプレートを取得
  getTemplate(templateId) {
    return this.templates.get(templateId);
  }

  // テンプレートからタスク構造を生成
  generateTaskStructure(templateId, projectId) {
    const template = this.getTemplate(templateId);
    if (!template) {
      throw new Error(`Template not found: ${templateId}`);
    }

    const generateTasks = (structure, parentId = null, pathPrefix = '') => {
      return structure.map((taskDef, index) => {
        const taskId = `${projectId}_${pathPrefix}${index}`;
        const task = {
          id: taskId,
          title: taskDef.title,
          description: '',
          level: taskDef.level,
          project_id: projectId,
          parent_id: parentId,
          extensions: taskDef.extensions || [],
          order: index,
          status: 'todo',
          completion_percentage: 0
        };

        // 子タスクがある場合は再帰的に生成
        if (taskDef.children && taskDef.children.length > 0) {
          task.subtasks = generateTasks(
            taskDef.children, 
            taskId, 
            `${pathPrefix}${index}_`
          );
        }

        return task;
      });
    };

    return generateTasks(template.structure);
  }

  // カスタムテンプレートを追加
  addCustomTemplate(template) {
    if (!template.id || !template.name || !template.structure) {
      throw new Error('Invalid template format');
    }
    this.templates.set(template.id, template);
  }

  // テンプレートを削除
  removeTemplate(templateId) {
    return this.templates.delete(templateId);
  }
}

// シングルトンインスタンス
export const templateManager = new HierarchyTemplateManager();