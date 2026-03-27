export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in-progress' | 'done';
  createdAt: number;
  deadline?: number;
}

export interface AIInsight {
  type: 'tip' | 'warning' | 'encouragement';
  content: string;
}
