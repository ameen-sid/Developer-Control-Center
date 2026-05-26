import { useState, useEffect, useCallback } from 'react'
import { TodoTask, TodoProject } from '../types/todo'
import { v4 as uuidv4 } from 'uuid'

export const useTodo = () => {
  const [tasks, setTasks] = useState<TodoTask[]>([])
  const [projects, setProjects] = useState<TodoProject[]>([])
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      console.log('[useTodo] window.ipc defined:', !!window.ipc)
      if (!window.ipc) return
      try {
        const storedProjects = await window.ipc.getTodoProjects()
        const storedTasks = await window.ipc.getTodos()
        setProjects(storedProjects || [])
        setTasks(storedTasks || [])
        if (storedProjects && storedProjects.length > 0) {
          setActiveProjectId(storedProjects[0].id)
        }
      } catch (error) {
        console.error('Failed to load todo data:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  useEffect(() => {
    if (!window.ipc?.onTodoUpdated) return
    const unsub = window.ipc.onTodoUpdated((updatedTask: TodoTask) => {
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
    })
    return () => unsub?.()
  }, [])

  useEffect(() => {
    if (!window.ipc?.onTodoProjectsUpdated) return
    const unsub = window.ipc.onTodoProjectsUpdated((updatedProjects: TodoProject[]) => {
      setProjects(updatedProjects)
    })
    return () => unsub?.()
  }, [])

  const saveTasks = useCallback(async (newTasks: TodoTask[]) => {
    if (!window.ipc) return
    try {
      await window.ipc.saveTodos(newTasks)
      setTasks(newTasks)
    } catch (error) {
      console.error('Failed to save tasks:', error)
    }
  }, [])

  const saveProjects = useCallback(async (newProjects: TodoProject[]) => {
    if (!window.ipc) return
    try {
      await window.ipc.saveTodoProjects(newProjects)
      setProjects(newProjects)
    } catch (error) {
      console.error('Failed to save projects:', error)
    }
  }, [])

  const addProject = useCallback(async (name: string, description: string, color?: string) => {
    const newProj: TodoProject = {
      id: uuidv4(),
      name,
      description,
      color: color || '#3b82f6',
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    const newProjects = [...projects, newProj]
    await saveProjects(newProjects)
    setActiveProjectId(newProj.id)
    return newProj
  }, [projects, saveProjects])

  const deleteProject = useCallback(async (projectId: string) => {
    const newProjects = projects.filter(p => p.id !== projectId)
    await saveProjects(newProjects)
    
    const newTasks = tasks.filter(t => t.projectId !== projectId)
    await saveTasks(newTasks)

    if (activeProjectId === projectId) {
      setActiveProjectId(newProjects.length > 0 ? newProjects[0].id : null)
    }
  }, [projects, tasks, activeProjectId, saveProjects, saveTasks])

  const addTask = useCallback(async (task: Omit<TodoTask, 'id' | 'createdAt' | 'updatedAt' | 'progress' | 'projectId'>) => {
    if (!activeProjectId) {
      throw new Error("No active project to add task to")
    }
    const now = Date.now()
    const newTask: TodoTask = {
      ...task,
      id: uuidv4(),
      projectId: activeProjectId,
      createdAt: now,
      updatedAt: now,
      progress: 0,
      subtasks: task.subtasks || [],
      tags: task.tags || [],
      notes: task.notes || [],
    }
    const newTasks = [...tasks, newTask]
    await saveTasks(newTasks)
    return newTask
  }, [tasks, activeProjectId, saveTasks])

  const updateTask = useCallback(async (updatedTask: TodoTask) => {
    const now = Date.now()
    const finalTask = { ...updatedTask, updatedAt: now }
    
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? finalTask : t))
    
    if (window.ipc?.updateTodo) {
      await window.ipc.updateTodo(finalTask)
    }
  }, [])

  const deleteTask = useCallback(async (taskId: string) => {
    const newTasks = tasks.filter(t => t.id !== taskId)
    await saveTasks(newTasks)
  }, [tasks, saveTasks])

  const toggleTaskStatus = useCallback(async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return

    const newStatus = task.status === 'completed' ? 'pending' : 'completed'
    const finalTask = { ...task, status: newStatus as any, updatedAt: Date.now() }
    
    await updateTask(finalTask)
  }, [tasks, updateTask])

  return {
    tasks,
    projects,
    activeProjectId,
    setActiveProjectId,
    addProject,
    deleteProject,
    loading,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    refreshTasks: async () => {
      if (!window.ipc) return
      const storedTasks = await window.ipc.getTodos()
      const storedProjects = await window.ipc.getTodoProjects()
      setTasks(storedTasks || [])
      setProjects(storedProjects || [])
    }
  }
}
