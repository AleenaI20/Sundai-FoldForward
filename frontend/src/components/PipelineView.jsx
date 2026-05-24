import { useState, useEffect, useRef } from "react"
import axios from "axios"

const API = "http://localhost:8000"

const STEPS = [
  { id: 1, label: "Sequence prep", time: "2 min" },
  { id: 2, label: "ESMFold", time: "3 min" },
  { id: 3, label: "Boltz-2", time: "25 min" },
  { id: 4, label: "Docking", time: "8 min" },
]

export default function PipelineView({ onStatusChange }) {
  const [steps, setSteps] = useState(STEPS.map(s => ({ ...s, status: "idle" })))
  const [logs, setLogs] = useState([])
  const [running, setRunning] = useState(false)
  const [demo, setDemo] = useState(true)
  const logRef = useRef(null)
  const esRef = useRef(null)

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [logs])

  async function startPipeline() {
    setLogs([])
    setSteps(STEPS.map(s => ({ ...s, status: "idle" })))
    setRunning(true)
    onStatusChange("running")
    await axios.post(`${API}/api/pipeline/run`, { demo })
    const es = new EventSource(`${API}/api/pipeline/stream`)
    esRef.current = es
    es.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.message === "PIPELINE_COMPLETE") {
        setRunning(false)
        onStatusChange("complete")
        setSteps(STEPS.map(s => ({ ...s, status: "done" })))
        es.close()
        return
      }
      setLogs(prev => [...prev, data])
      const msg = data.message.toLowerCase()
      if (msg.includes("esmfold") || msg.includes("esm")) {
        setSteps(prev => prev.map(s => s.id === 2 ? { ...s, status: "running" } : s.id === 1 ? { ...s, status: "done" } : s))
      } else if (msg.includes("boltz")) {
        setSteps(prev => prev.map(s => s.id === 3 ? { ...s, status: "running" } : s.id === 2 ? { ...s, status: "done" } : s))
      } else if (msg.includes("docking") || msg.includes("vina") || msg.includes("tropisetron")) {
        setSteps(prev => prev.map(s => s.id === 4 ? { ...s, status: "running" } : s.id === 3 ? { ...s, status: "done" } : s))
      }
    }
    es.onerror = () => { setRunning(false); es.close() }
  }

  async function stopPipeline() {
    if (esRef.current) esRef.current.close()
    await axios.post(`${API}/api/pipeline/stop`)
    setRunning(false)
    setSteps(STEPS.map(s => ({ ...s, status: "idle" })))
    setLogs([])
    onStatusChange("idle")
  }

  function statusIcon(status) {
    if (status === "done") return <span className="text-green-500">✓</span>
    if (status === "running") return <span className="text-blue-500 animate-pulse">●</span>
    if (status === "error") return <span className="text-red-500">✗</span>
    return <span className="text-gray-300">○</span>
  }

  function logColor(type) {
    if (type === "success") return "text-green-400"
    if (type === "warn") return "text-yellow-400"
    if (type === "error") return "text-red-400"
    return "text-blue-300"
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={startPipeline} disabled={running}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {running ? "Running..." : "Run pipeline"}
        </button>
        <button onClick={stopPipeline} disabled={!running}
          className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50">
          Stop
        </button>
        <label className="flex items-center gap-2 text-sm text-gray-500 ml-2">
          <input type="checkbox" checked={demo} onChange={e => setDemo(e.target.checked)} className="rounded" />
          Demo mode
        </label>
      </div>
      <div className="space-y-2 mb-6">
        {steps.map(step => (
          <div key={step.id} className="flex items-center gap-3 p-3 border border-gray-100 dark:border-gray-800 rounded-lg">
            <span className="text-lg w-6 text-center">{statusIcon(step.status)}</span>
            <span className="flex-1 text-sm font-medium">{step.label}</span>
            <span className="text-xs text-gray-400">{step.time}</span>
          </div>
        ))}
      </div>
      <div className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Live log</div>
      <div ref={logRef} className="bg-gray-950 rounded-lg p-3 h-48 overflow-y-auto font-mono text-xs">
        {logs.length === 0 && <span className="text-gray-600">Press Run pipeline to start...</span>}
        {logs.map((log, i) => (
          <div key={i} className={logColor(log.type)}>{log.message}</div>
        ))}
      </div>
    </div>
  )
}
