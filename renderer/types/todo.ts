export type TodoStatus = 'pending' | 'in-progress' | 'completed' | 'on-hold' | 'suspended' | 'cancelled' | 'archived'
export type TodoPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface SubTask {
  id: string
  title: string
  completed: boolean
  createdAt: number
}

export interface TodoProject {
  id: string
  name: string
  description: string
  color?: string
  createdAt: number
  updatedAt: number
}

export interface TodoTask {
  id: string
  projectId: string // Associated todo project
  title: string
  description: string
  status: TodoStatus
  priority: TodoPriority
  dueDate?: number
  createdAt: number
  updatedAt: number
  tags: string[]
  notes: string[]
  subtasks: SubTask[]
  progress: number // 0 to 100
}

export interface TodoData {
  tasks: TodoTask[]
  projects: TodoProject[]
}
