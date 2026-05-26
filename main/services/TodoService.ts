import Store from 'electron-store'
import { TodoTask, TodoProject } from '../../renderer/types/todo'

const schema: any = {
  tasks: {
    type: 'array',
    default: []
  },
  projects: {
    type: 'array',
    default: []
  }
}

export class TodoService {
  private static store = new Store({ schema, name: 'todos' })

  public static getTasks(): TodoTask[] {
    return this.store.get('tasks') as TodoTask[] || []
  }

  public static saveTasks(tasks: TodoTask[]): void {
    const sanitized = JSON.parse(JSON.stringify(tasks || []))
    this.store.set('tasks', sanitized)
  }

  public static addTask(task: TodoTask): void {
    const tasks = this.getTasks()
    tasks.push(task)
    this.saveTasks(tasks)
  }

  public static updateTask(updatedTask: TodoTask): void {
    const tasks = this.getTasks()
    const index = tasks.findIndex(t => t.id === updatedTask.id)
    if (index !== -1) {
      tasks[index] = updatedTask
      this.saveTasks(tasks)
    }
  }

  public static deleteTask(taskId: string): void {
    const tasks = this.getTasks().filter(t => t.id !== taskId)
    this.saveTasks(tasks)
  }

  public static getProjects(): TodoProject[] {
    return this.store.get('projects') as TodoProject[] || []
  }

  public static saveProjects(projects: TodoProject[]): void {
    const sanitized = JSON.parse(JSON.stringify(projects || []))
    this.store.set('projects', sanitized)
  }
}
