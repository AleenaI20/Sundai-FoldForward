import { useState } from "react"
import PipelineView from "./components/PipelineView"
import MoleculesView from "./components/MoleculesView"
import ResultsView from "./components/ResultsView"
import HPCView from "./components/HPCView"

export default function App() {
  const [tab, setTab] = useState("pipeline")
  const [dark, setDark] = useState(false)
  const [pipelineStatus, setPipelineStatus] = useState("idle")

  const tabs = [
    { id: "pipeline", label: "Pipeline" },
    { id: "molecules", label: "Molecules" },
    { id: "results", label: "Results" },
    { id: "hpc", label: "HPC" },
  ]

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-medium">a7 nAChR drug discovery</h1>
              <p className="text-sm text-gray-500 mt-1">
                Target: a7 nicotinic acetylcholine receptor · Lead: Tropisetron
              </p>
            </div>
            <button
              onClick={() => setDark(!dark)}
              className="text-sm px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {dark ? "Light" : "Dark"}
            </button>
          </div>
          <div className="flex gap-1 border-b border-gray-200 dark:border-gray-800 mb-6">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  tab === t.id
                    ? "border-gray-900 dark:border-white text-gray-900 dark:text-white"
                    : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tab === "pipeline"  && <PipelineView onStatusChange={setPipelineStatus} />}
          {tab === "molecules" && <MoleculesView />}
          {tab === "results"   && <ResultsView pipelineStatus={pipelineStatus} />}
          {tab === "hpc"       && <HPCView />}
        </div>
      </div>
    </div>
  )
}
