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

  const DEMO_LOGS = [
    { type: "info", message: "Writing alpha7_nacr_ecd.fasta (237 residues)..." },
    { type: "info", message: "Writing amyloid_beta42.fasta (42 residues)..." },
    { type: "success", message: "Sequence prep complete" },
    { type: "info", message: "Loading ESMFold model on GPU..." },
    { type: "info", message: "Folding alpha7_nacr_ecd (238 residues)..." },
    { type: "success", message: "alpha7 nAChR pLDDT: 31.16 (5.4s)" },
    { type: "info", message: "Folding amyloid_beta42 (42 residues)..." },
    { type: "success", message: "amyloid_beta42 pLDDT: 38.96 (0.9s)" },
    { type: "success", message: "ESMFold complete" },
    { type: "info", message: "Writing Boltz-2 YAML input..." },
    { type: "info", message: "Running 200 diffusion steps x 5 samples..." },
    { type: "success", message: "Best ipTM: 0.401" },
    { type: "success", message: "Composite score: 0.393" },
    { type: "success", message: "Boltz-2 complete" },
    { type: "info", message: "Preparing Tropisetron 3D conformer..." },
    { type: "info", message: "MW: 284.4  LogP: 2.81  Lipinski: PASS" },
    { type: "info", message: "Using 3SQ6 crystal structure as receptor" },
    { type: "info", message: "Running AutoDock Vina (exhaustiveness=16)..." },
    { type: "success", message: "Best affinity: -7.93 kcal/mol" },
    { type: "success", message: "Docking complete" },
  ]

  async function runDemo() {
    setLogs([])
    setSteps(STEPS.map(s => ({ ...s, status: "idle" })))
    setRunning(true)
    onStatusChange("running")
    const stepTriggers = [
      { idx: 0, trigger: "sequence prep complete" },
      { idx: 1, trigger: "esmfold complete" },
      { idx: 2, trigger: "boltz-2 complete" },
      { idx: 3, trigger: "docking complete" },
    ]
    let currentStep = 0
    setSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: "running" } : s))
    for (const log of DEMO_LOGS) {
      await new Promise(r => setTimeout(r, 400))
      setLogs(prev => [...prev, log])
      const msg = log.message.toLowerCase()
      if (msg.includes("sequence prep complete")) {
        setSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: "done" } : i === 1 ? { ...s, status: "running" } : s))
      } else if (msg.includes("esmfold complete")) {
        setSteps(prev => prev.map((s, i) => i === 1 ? { ...s, status: "done" } : i === 2 ? { ...s, status: "running" } : s))
      } else if (msg.includes("boltz-2 complete")) {
        setSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: "done" } : i === 3 ? { ...s, status: "running" } : s))
      } else if (msg.includes("docking complete")) {
        setSteps(prev => prev.map((s, i) => i === 3 ? { ...s, status: "done" } : s))
      }
    }
    setRunning(false)
    onStatusChange("complete")
  }

  async function startPipeline() {
    if (demo) {
      runDemo()
      return
    }
    setLogs([])
    setSteps(STEPS.map(s => ({ ...s, status: "idle" })))
    setRunning(true)
    onStatusChange("running")
    try {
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
    } catch(e) {
      setLogs([{ type: "error", message: "Backend not available - enable demo mode" }])
      setRunning(false)
    }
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
