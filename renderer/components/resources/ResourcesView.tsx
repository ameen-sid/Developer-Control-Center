import React, { useState, useEffect, useCallback } from 'react'
import { Project, ProcessState, ProcessStats, PortInfo } from '../../../common/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card'
import { Progress } from '../ui/progress'
import { Button } from '../ui/button'
import { Activity, Cpu, HardDrive, Hash, AlertCircle, RefreshCw, Layers } from 'lucide-react'
import { ScrollArea } from '../ui/scroll-area'
import { Badge } from '../ui/badge'

interface ResourcesViewProps {
  projects: Project[]
  processStates: Record<string, ProcessState>
  processStats: Record<string, ProcessStats>
}

interface ExternalService {
  pid: number
  port: number
  processName: string
  language: string
  cpu: number
  memory: number
  timestamp: number
}

export const ResourcesView: React.FC<ResourcesViewProps> = ({ projects, processStates, processStats }) => {
  const [externalServices, setExternalServices] = useState<ExternalService[]>([])
  const [loading, setLoading] = useState(false)

  // Map a process executable name to a friendly development language/server badge
  const detectLanguage = (processName: string): string => {
    const name = processName.toLowerCase()
    if (name.includes('node')) return 'Node.js'
    if (name.includes('python') || name.includes('py.')) return 'Python'
    if (name.includes('deno')) return 'Deno'
    if (name.includes('go')) return 'Go / Gin'
    if (name.includes('rust') || name.includes('cargo')) return 'Rust / Actix'
    if (name.includes('ruby')) return 'Ruby / Rails'
    if (name.includes('java')) return 'Java / Spring'
    if (name.includes('php')) return 'PHP / Laravel'
    if (name.includes('dotnet') || name.includes('aspnet')) return '.NET Core'
    return 'Web Server'
  }

  // Fetch all active localhost ports and measure resource usage for external development services
  const refreshExternalServices = useCallback(async () => {
    setLoading(true)
    try {
      const activePorts = await window.ipc.getActivePorts()
      
      // Filter to external ports only (not spawned directly by DCC projects)
      const externalPorts = activePorts.filter(port => {
        // Must have a process name and NOT have an active DCC project ID
        return port.processName && !port.projectId
      })

      // Group by PID to prevent showing multiple ports of the same multi-port process as separate cards
      const uniqueServicesMap = new Map<number, PortInfo>()
      for (const p of externalPorts) {
        if (!uniqueServicesMap.has(p.pid)) {
          uniqueServicesMap.set(p.pid, p)
        }
      }

      const uniqueServices = Array.from(uniqueServicesMap.values())

      // Query real-time CPU and Memory for each external process PID
      const servicesData = await Promise.all(
        uniqueServices.map(async (port) => {
          try {
            const stats = await window.ipc.getProcessStats(port.pid)
            return {
              pid: port.pid,
              port: port.port,
              processName: port.processName || 'dev-process',
              language: detectLanguage(port.processName || ''),
              cpu: stats?.cpu || 0,
              memory: stats?.memory || 0,
              timestamp: Date.now()
            }
          } catch {
            return {
              pid: port.pid,
              port: port.port,
              processName: port.processName || 'dev-process',
              language: detectLanguage(port.processName || ''),
              cpu: 0,
              memory: 0,
              timestamp: Date.now()
            }
          }
        })
      )

      setExternalServices(servicesData)
    } catch (err) {
      console.error('Failed to monitor external services:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Auto-refresh external processes
  useEffect(() => {
    refreshExternalServices()
    const interval = setInterval(refreshExternalServices, 5000)
    return () => clearInterval(interval)
  }, [refreshExternalServices])

  const runningProjects = projects.filter(p => processStates[p.id]?.status === 'running')

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tightest">SYSTEM RESOURCES</h1>
          <p className="text-muted-foreground text-sm uppercase tracking-widest font-bold">Process Monitoring Engine</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            onClick={refreshExternalServices} 
            disabled={loading}
            variant="outline"
            className="h-10 px-4 rounded-xl border-white/10 bg-white/5 hover:bg-white/10 font-bold text-xs gap-2 active:scale-95 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            POLL NOW
          </Button>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/5 bg-white/5 shadow-inner">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mt-[1px]">Live telemetry</span>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 -mx-4 px-4">
        <div className="space-y-8 pb-16">
          {/* DCC Project Processes */}
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              Managed Projects ({runningProjects.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {runningProjects.length === 0 ? (
                <Card className="col-span-full py-12 bg-white/[0.01] border-dashed border-white/5 flex flex-col items-center justify-center rounded-2xl">
                  <AlertCircle className="w-8 h-8 text-white/20 mb-3" />
                  <p className="text-white/40 font-bold uppercase tracking-widest text-[10px]">No active managed processes</p>
                  <p className="text-white/20 text-[9px] uppercase tracking-widest mt-1">Start projects from the Project Hub</p>
                </Card>
              ) : (
                runningProjects.map(p => {
                  const stats = processStats[p.id]
                  const cpu = stats?.cpu || 0
                  const memory = stats?.memory || 0

                  return (
                    <Card key={p.id} className="bg-surface border-border overflow-hidden group hover:border-primary/30 transition-all rounded-2xl shadow-xl hover:-translate-y-0.5 duration-300">
                      <CardHeader className="pb-4 border-b border-border bg-white/[0.01]">
                        <div className="flex items-center justify-between mb-1">
                          <CardTitle className="text-xs font-black truncate max-w-[150px]">{p.name}</CardTitle>
                          <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                            PID: {processStates[p.id]?.pid}
                          </span>
                        </div>
                        <CardDescription className="text-[9px] uppercase font-bold tracking-widest flex items-center gap-1.5 font-mono text-white/40">
                          <Activity className="w-3 h-3 text-white/40" />
                          Runtime: {p.runtime}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-5">
                        {/* CPU Stats */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Cpu className="w-3.5 h-3.5 text-blue-400" />
                              <span className="text-[9px] font-black uppercase tracking-widest text-white/60">CPU Usage</span>
                            </div>
                            <span className="text-xs font-mono font-bold text-blue-400">{cpu.toFixed(1)}%</span>
                          </div>
                          <Progress value={cpu} className="h-1 bg-white/5" indicatorClassName="bg-blue-500" />
                        </div>

                        {/* Memory Stats */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-[9px] font-black uppercase tracking-widest text-white/60">Memory Usage</span>
                            </div>
                            <span className="text-xs font-mono font-bold text-emerald-400">{memory.toFixed(1)} MB</span>
                          </div>
                          <Progress value={Math.min((memory / 2048) * 100, 100)} className="h-1 bg-white/5" indicatorClassName="bg-emerald-500" />
                        </div>

                        <div className="pt-3 flex items-center justify-between border-t border-border/60">
                           <div className="flex items-center gap-1.5">
                             <Hash className="w-3 h-3 text-white/20" />
                             <span className="text-[8px] font-mono text-white/30 uppercase">{p.projectType}</span>
                           </div>
                           <span className="text-[8px] font-mono text-white/30">
                             {stats ? new Date(stats.timestamp).toLocaleTimeString() : '--:--:--'}
                           </span>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </div>

          {/* Localhost Dev Services */}
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Localhost Dev Services ({externalServices.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {externalServices.length === 0 ? (
                <Card className="col-span-full py-12 bg-white/[0.01] border-dashed border-white/5 flex flex-col items-center justify-center rounded-2xl">
                  <AlertCircle className="w-8 h-8 text-white/20 mb-3" />
                  <p className="text-white/40 font-bold uppercase tracking-widest text-[10px]">No active localhost services detected</p>
                  <p className="text-white/20 text-[9px] uppercase tracking-widest mt-1">Spin up services like Node.js, Python, or Go on localhost</p>
                </Card>
              ) : (
                externalServices.map(service => (
                  <Card key={service.pid} className="bg-surface border-border overflow-hidden group hover:border-purple-500/30 transition-all rounded-2xl shadow-xl hover:-translate-y-0.5 duration-300">
                    <CardHeader className="pb-4 border-b border-border bg-white/[0.01]">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-xs font-black truncate max-w-[120px]">{service.processName}</CardTitle>
                          <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-[8px] font-black rounded-md py-0.5 px-1.5 uppercase font-mono">
                            {service.language}
                          </Badge>
                        </div>
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          PID: {service.pid}
                        </span>
                      </div>
                      <CardDescription className="text-[9px] uppercase font-bold tracking-widest flex items-center gap-1.5 font-mono text-white/40">
                        <Activity className="w-3 h-3 text-purple-400" />
                        Listening Port: <span className="text-primary font-bold">{service.port}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-5">
                      {/* CPU Stats */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Cpu className="w-3.5 h-3.5 text-blue-400" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-white/60">CPU Usage</span>
                          </div>
                          <span className="text-xs font-mono font-bold text-blue-400">{service.cpu.toFixed(1)}%</span>
                        </div>
                        <Progress value={service.cpu} className="h-1 bg-white/5" indicatorClassName="bg-blue-500" />
                      </div>

                      {/* Memory Stats */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-white/60">Memory Usage</span>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400">{service.memory.toFixed(1)} MB</span>
                        </div>
                        <Progress value={Math.min((service.memory / 2048) * 100, 100)} className="h-1 bg-white/5" indicatorClassName="bg-emerald-500" />
                      </div>

                      <div className="pt-3 flex items-center justify-between border-t border-border/60">
                         <div className="flex items-center gap-1.5">
                           <Hash className="w-3 h-3 text-white/20" />
                           <span className="text-[8px] font-mono text-white/30 uppercase">Localhost Process</span>
                         </div>
                         <span className="text-[8px] font-mono text-white/30">
                           {new Date(service.timestamp).toLocaleTimeString()}
                         </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
