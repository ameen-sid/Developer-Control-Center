import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Project, ProcessState, LogEntry, PortInfo } from '../../../common/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card'
import { ScrollArea } from '../ui/scroll-area'
import { Terminal, Activity, Server, Hash, Clock, XCircle, ChevronRight, SquareTerminal, Wifi, Link2, Copy, Globe, RefreshCw } from 'lucide-react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import AnsiToHtml from 'ansi-to-html'

const ansiConverter = new AnsiToHtml({
  newline: true,
  escapeXML: true
})

interface NetworkViewProps {
  projects: Project[]
  processStates: Record<string, ProcessState>
  logs: Record<string, LogEntry[]>
  onStop: (projectId: string) => void
}

interface NetworkInterface {
  name: string
  address: string
  family: string
  internal: boolean
}

export const NetworkView: React.FC<NetworkViewProps> = ({ projects, processStates, logs, onStop }) => {
  const [activeTab, setActiveTab] = useState<'console' | 'discovery'>('console')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Network Discovery State
  const [interfaces, setInterfaces] = useState<NetworkInterface[]>([])
  const [activePorts, setActivePorts] = useState<PortInfo[]>([])
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null)
  const [loadingDiscovery, setLoadingDiscovery] = useState(false)

  // Interactive Console State
  const [inputValue, setInputValue] = useState('')
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  const runningProjects = projects.filter(p => processStates[p.id]?.status === 'running')
  const selectedProject = projects.find(p => p.id === selectedProjectId)
  const activeLogs = selectedProjectId ? logs[selectedProjectId] || [] : []

  // Split logs logic
  const activeAppLogs = activeLogs.filter(log => log.type === 'stdout' || log.type === 'stderr')
  const activeShellLogs = activeLogs.filter(log => log.type === 'shell-stdout' || log.type === 'shell-stderr')

  const shellScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [activeAppLogs])

  useEffect(() => {
    if (shellScrollRef.current) {
      shellScrollRef.current.scrollTop = shellScrollRef.current.scrollHeight
    }
  }, [activeShellLogs])

  // Spawn shell when project is selected
  useEffect(() => {
    if (selectedProject) {
      window.ipc.startInteractiveShell(selectedProject.id, selectedProject.path)
        .catch(err => console.error('Failed to start shell:', err))
    }
  }, [selectedProject])

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || !selectedProject) return
    try {
      await window.ipc.sendShellInput(selectedProject.id, inputValue)
      setCommandHistory(prev => [...prev, inputValue])
      setHistoryIndex(-1)
      setInputValue('')
    } catch (err) {
      console.error('Failed to send shell input:', err)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const nextIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(nextIndex)
        setInputValue(commandHistory[commandHistory.length - 1 - nextIndex])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1
        setHistoryIndex(nextIndex)
        setInputValue(commandHistory[commandHistory.length - 1 - nextIndex])
      } else if (historyIndex === 0) {
        setHistoryIndex(-1)
        setInputValue('')
      }
    }
  }

  // Fetch network interfaces and active dev servers
  const fetchNetworkData = useCallback(async () => {
    setLoadingDiscovery(true)
    try {
      const netInterfaces = await window.ipc.getNetworkInterfaces()
      const ports = await window.ipc.getActivePorts()
      setInterfaces(netInterfaces)
      // Filter out system noise ports
      setActivePorts(ports.filter(p => p.processName))
    } catch (error) {
      console.error('Failed to fetch network discovery data:', error)
    } finally {
      setLoadingDiscovery(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'discovery') {
      fetchNetworkData()
      const interval = setInterval(fetchNetworkData, 6000)
      return () => clearInterval(interval)
    }
  }, [activeTab, fetchNetworkData])

  const handleCopy = (address: string) => {
    navigator.clipboard.writeText(address)
    setCopiedAddress(address)
    setTimeout(() => setCopiedAddress(null), 2000)
  }

  // Focus input when project selected
  useEffect(() => {
    if (selectedProjectId && inputRef.current && activeTab === 'console') {
      inputRef.current.focus()
    }
  }, [selectedProjectId, activeTab])

  // Helper to resolve executable name to stack
  const getLanguageStack = (processName: string): string => {
    const name = processName.toLowerCase()
    if (name.includes('node')) return 'Node.js'
    if (name.includes('python') || name.includes('py.')) return 'Python'
    if (name.includes('deno')) return 'Deno'
    if (name.includes('go')) return 'Go'
    if (name.includes('rust') || name.includes('cargo')) return 'Rust'
    if (name.includes('ruby')) return 'Ruby'
    if (name.includes('java')) return 'Java'
    if (name.includes('php')) return 'PHP'
    return 'Dev Server'
  }

  return (
    <div className="flex flex-col h-full gap-6">
      {/* Top Controls: Title & Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4 shrink-0">
        <div>
          <h1 className="text-3xl font-black tracking-tightest">NETWORK HUB</h1>
          <p className="text-muted-foreground text-sm uppercase tracking-widest font-bold">Diagnostics & Orchestration</p>
        </div>
        
        <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1 gap-1">
          <button
            onClick={() => setActiveTab('console')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'console'
                ? 'bg-primary text-black shadow-lg font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            LOGS CONSOLE
          </button>
          <button
            onClick={() => setActiveTab('discovery')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'discovery'
                ? 'bg-primary text-black shadow-lg font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            NETWORK DISCOVERY
          </button>
        </div>
      </div>

      {activeTab === 'console' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-grow overflow-hidden min-h-0">
          {/* Active Processes List */}
          <Card className="lg:col-span-1 flex flex-col h-full overflow-hidden bg-card/50 border-muted/50 rounded-2xl shadow-xl">
            <CardHeader className="pb-3 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-md">
                <Activity className="w-5 h-5 text-primary" />
                Active Processes
              </CardTitle>
              <CardDescription>Currently running project services</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow overflow-hidden p-0">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-3">
                  {runningProjects.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm opacity-50 uppercase tracking-widest font-bold">
                      No active processes
                    </div>
                  ) : (
                    runningProjects.map(p => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${
                          selectedProjectId === p.id
                            ? "bg-primary/10 border-primary/45 shadow-inner"
                            : "bg-muted/10 border-transparent hover:border-white/10 hover:bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-sm truncate max-w-[150px]">{p.name}</span>
                          <Badge variant="outline" className="text-[9px] uppercase tracking-widest font-black border-primary/20 text-primary">
                            {p.projectType.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-mono">
                          <div className="flex items-center gap-1 text-green-500">
                            <Hash className="w-3 h-3" />
                            PID: {processStates[p.id]?.pid}
                          </div>
                          <div className="flex items-center gap-1">
                            <Server className="w-3 h-3" />
                            8888
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Real-time Logs Console */}
          <div className="lg:col-span-2 flex flex-col gap-6 h-full overflow-hidden min-h-0">
            {/* Real-time App Logs Console */}
            <Card className="flex flex-col flex-1 overflow-hidden bg-black/40 border-muted/50 rounded-2xl shadow-xl">
              <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4 bg-white/[0.01]">
                <div>
                  <CardTitle className="flex items-center gap-2 text-md">
                    <Terminal className="w-5 h-5 text-primary" />
                    Application Logs
                  </CardTitle>
                  <CardDescription>
                    {selectedProject ? `Runtime output for ${selectedProject.name}` : 'Select a process to view logs'}
                  </CardDescription>
                </div>
                {selectedProject && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onStop(selectedProject.id)}
                    className="gap-2 rounded-xl active:scale-95 transition-all text-xs font-bold"
                  >
                    <XCircle className="w-4 h-4" />
                    Terminate
                  </Button>
                )}
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden bg-black/90 relative">
                {!selectedProjectId ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/30">
                    <Terminal className="w-16 h-16 mb-2 opacity-20" />
                    <span className="text-xs font-mono tracking-widest uppercase font-black">System Idle</span>
                  </div>
                ) : (
                  <div ref={scrollRef} className="h-full overflow-y-auto p-4 font-mono text-xs scroll-smooth">
                    {activeAppLogs.length === 0 ? (
                      <div className="opacity-30 italic">Waiting for application output...</div>
                    ) : (
                      activeAppLogs.map((log, i) => (
                        <div key={i} className={`mb-1 flex gap-3 ${log.type === 'stderr' ? 'text-red-400' : 'text-emerald-400/90'}`}>
                          <span className="opacity-30 shrink-0 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                          <span
                            className="whitespace-pre-wrap break-all inline-block break-words"
                            dangerouslySetInnerHTML={{ __html: ansiConverter.toHtml(log.data) }}
                          />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Interactive Shell Console */}
            <Card className="flex flex-col h-[260px] overflow-hidden bg-black/40 border-muted/50 rounded-2xl shadow-xl shrink-0">
              <CardHeader className="border-b border-white/5 py-3 bg-white/[0.01]">
                <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground font-black">
                  <SquareTerminal className="w-4 h-4 text-primary" />
                  Interactive Terminal
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden bg-black/95 relative flex flex-col">
                {!selectedProjectId ? (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground/30">
                    <span className="text-xs font-mono uppercase tracking-widest font-black opacity-40">Select project to open terminal</span>
                  </div>
                ) : (
                  <>
                    <div ref={shellScrollRef} className="flex-1 overflow-y-auto p-3 font-mono text-xs scroll-smooth">
                      {activeShellLogs.map((log, i) => (
                        <div key={i} className={`mb-1 flex gap-2 ${log.type === 'shell-stderr' ? 'text-red-400' : 'text-zinc-300'}`}>
                          <span
                            className="whitespace-pre-wrap break-all inline-block break-words"
                            dangerouslySetInnerHTML={{ __html: ansiConverter.toHtml(log.data) }}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Interactive Console Input */}
                    <div className="border-t border-white/5 p-2 bg-black shrink-0">
                      <form onSubmit={handleCommandSubmit} className="flex items-center gap-2">
                        <ChevronRight className="w-4 h-4 text-emerald-500 shrink-0" />
                        <input
                          ref={inputRef}
                          type="text"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          onKeyDown={handleKeyDown}
                          placeholder="Type a manual command..."
                          className="flex-1 bg-transparent border-none text-sm font-mono text-emerald-400 focus:outline-none placeholder:text-muted-foreground/30"
                          spellCheck={false}
                          autoComplete="off"
                        />
                      </form>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* Network Discovery Dashboard (Auto Detect IP & Dev Processes) */
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-grow overflow-hidden min-h-0">
          {/* IP Addresses List Card */}
          <Card className="xl:col-span-1 flex flex-col h-full bg-card/50 border-muted/50 rounded-2xl shadow-xl overflow-hidden">
            <CardHeader className="pb-3 border-b border-white/5 bg-white/[0.01] flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-md">
                  <Wifi className="w-5 h-5 text-primary" />
                  System Network Interfaces
                </CardTitle>
                <CardDescription>Detected active IPv4 addresses</CardDescription>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={fetchNetworkData}
                disabled={loadingDiscovery}
                className="h-8 w-8 rounded-xl border-white/10"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDiscovery ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-3">
                  {interfaces.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm opacity-50 uppercase tracking-widest font-black">
                      No network interfaces found
                    </div>
                  ) : (
                    interfaces.map((net, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-white/5 bg-muted/10 flex flex-col gap-2 relative overflow-hidden group hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs uppercase tracking-wider text-white/70">{net.name}</span>
                          <Badge variant="outline" className={`text-[8px] uppercase tracking-widest font-black border-white/10 ${net.internal ? 'text-blue-400 bg-blue-400/5' : 'text-green-400 bg-green-400/5'}`}>
                            {net.internal ? 'Loopback' : 'Active IP'}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <code className="text-xs font-mono font-bold text-white bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/5 tracking-tight">
                            {net.address}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(net.address)}
                            className="h-8 px-2 rounded-lg text-muted-foreground hover:text-white"
                          >
                            {copiedAddress === net.address ? (
                              <span className="text-[9px] uppercase tracking-widest font-black text-emerald-400">COPIED</span>
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Active Localhost Dev Servers Table */}
          <Card className="xl:col-span-2 flex flex-col h-full bg-card/50 border-muted/50 rounded-2xl shadow-xl overflow-hidden">
            <CardHeader className="pb-3 border-b border-white/5 bg-white/[0.01]">
              <CardTitle className="flex items-center gap-2 text-md">
                <Globe className="w-5 h-5 text-purple-400" />
                Auto-Detected Dev Processes
              </CardTitle>
              <CardDescription>Listening local development ports & multi-IP address mappings</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-white/5 bg-white/5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                <div className="col-span-4">Process / Service</div>
                <div className="col-span-2">Port</div>
                <div className="col-span-2">Process ID</div>
                <div className="col-span-4 text-right">Available Host URLs</div>
              </div>

              <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                  {activePorts.length === 0 ? (
                    <div className="text-center py-20 text-muted-foreground text-sm opacity-50 uppercase tracking-widest font-bold">
                      No active local servers detected
                    </div>
                  ) : (
                    activePorts.map((portInfo, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-4 items-center px-4 py-3 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-all"
                      >
                        {/* Process details */}
                        <div className="col-span-4 flex flex-col gap-1">
                          <span className="text-xs font-bold text-white max-w-[150px] truncate">
                            {portInfo.projectName || portInfo.processName || 'dev-process'}
                          </span>
                          <span className="text-[8px] font-black uppercase tracking-widest text-white/30 font-mono">
                            {getLanguageStack(portInfo.processName || '')} Stack
                          </span>
                        </div>

                        {/* Port */}
                        <div className="col-span-2">
                          <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-mono font-bold rounded-lg px-2.5 py-0.5">
                            :{portInfo.port}
                          </Badge>
                        </div>

                        {/* PID */}
                        <div className="col-span-2">
                          <code className="text-[10px] font-mono font-bold text-white/50 bg-black/30 px-1.5 py-0.5 rounded border border-white/5">
                            PID {portInfo.pid}
                          </code>
                        </div>

                        {/* Multi-IP address available links */}
                        <div className="col-span-4 flex flex-col gap-1 items-end">
                          {interfaces.map((net, iIdx) => {
                            const url = `http://${net.address}:${portInfo.port}`
                            return (
                              <a
                                key={iIdx}
                                href="#"
                                onClick={(e) => {
                                  e.preventDefault()
                                  window.ipc.focusProject(portInfo.port)
                                }}
                                className="text-[9px] font-mono text-purple-400 hover:text-purple-300 hover:underline flex items-center gap-1 group/link"
                              >
                                {net.address}:{portInfo.port}
                                <Link2 className="w-3 h-3 opacity-50 group-hover/link:opacity-100 transition-opacity" />
                              </a>
                            )
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
