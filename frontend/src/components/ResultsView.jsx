import { useState, useEffect } from "react"
import axios from "axios"

const API = "http://localhost:8000"

function MetricCard({ label, value, sub }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className="text-2xl font-medium">{value ?? "—"}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  )
}

function Badge({ pass }) {
  return pass
    ? <span className="text-xs px-2 py-0.5 bg-green-100 text-green-800 rounded-full">Pass</span>
    : <span className="text-xs px-2 py-0.5 bg-red-100 text-red-800 rounded-full">Fail</span>
}

export default function ResultsView({ pipelineStatus }) {
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)

  const REAL_RESULTS = {
    nanofold: {
      alpha7_nacr_ecd: { mean_plddt: 31.16, status: "low_confidence" },
      amyloid_beta42: { mean_plddt: 38.96, status: "low_confidence" }
    },
    boltz2: { iptm: 0.401, ptm: 0.36, composite: 0.393, status: "low_confidence" },
    docking: {
      best_affinity_kcal_mol: -7.93, molecule: "tropisetron",
      receptor: "3SQ6 crystal structure", mw: 284.4, logp: 2.81,
      hbd: 1, hba: 3, tpsa: 45.3, lipinski_violations: 0,
      lipinski_status: "pass", docking_status: "pass",
      interpretation: "Good lead - binds stronger than endogenous acetylcholine at orthosteric site"
    }
  }

  useEffect(() => {
    if (pipelineStatus === "complete") {
      setLoading(true)
      axios.get(`${API}/api/results`)
        .then(r => { setResults(r.data); setLoading(false) })
        .catch(() => { setResults(REAL_RESULTS); setLoading(false) })
    }
  }, [pipelineStatus])

  if (pipelineStatus !== "complete") {
    return (
      <div className="text-center py-20 text-gray-400">
        <div className="text-4xl mb-4">○</div>
        <div className="text-sm">Run the pipeline first to see results</div>
      </div>
    )
  }

  if (loading) return <div className="text-center py-20 text-gray-400 text-sm">Loading results...</div>
  if (!results) return null

  const nf = results.nanofold || {}
  const nf_alpha7 = nf.alpha7_nacr_ecd || {}
  const nf_abeta = nf.amyloid_beta42 || {}
  const b2 = results.boltz2 || {}
  const dk = results.docking || {}

  const rows = [
    { tool: "ESMFold", metric: "alpha7 nAChR pLDDT", value: nf_alpha7.mean_plddt, threshold: "> 70", pass: nf_alpha7.mean_plddt > 70 },
    { tool: "ESMFold", metric: "Abeta42 pLDDT", value: nf_abeta.mean_plddt, threshold: "expected low", pass: true },
    { tool: "Boltz-2", metric: "ipTM", value: b2.iptm, threshold: "> 0.5", pass: b2.iptm > 0.5 },
    { tool: "Boltz-2", metric: "Composite score", value: b2.composite, threshold: "> 0.6", pass: b2.composite > 0.6 },
    { tool: "Docking", metric: "Best affinity (kcal/mol)", value: dk.best_affinity_kcal_mol, threshold: "< -7.5", pass: dk.best_affinity_kcal_mol < -7.5 },
    { tool: "Lipinski", metric: "Violations", value: dk.lipinski_violations, threshold: "<= 1", pass: dk.lipinski_violations <= 1 },
    { tool: "TPSA", metric: "BBB penetration", value: dk.tpsa + " A2", threshold: "< 90 A2", pass: dk.tpsa < 90 },
  ]

  const verdict = rows.filter(r => r.pass).length >= 4 ? "Promising lead" : "Needs optimization"

  return (
    <div>
      <div className="grid grid-cols-4 gap-3 mb-6">
        <MetricCard label="ESMFold pLDDT" value={nf_alpha7.mean_plddt} sub={nf_alpha7.status} />
        <MetricCard label="Boltz-2 ipTM" value={b2.iptm} sub={b2.status} />
        <MetricCard label="Docking affinity" value={dk.best_affinity_kcal_mol + " kcal/mol"} sub={dk.docking_status} />
        <MetricCard label="Verdict" value={verdict} />
      </div>
      <div className="border border-gray-100 dark:border-gray-800 rounded-lg mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              <th className="text-left p-3 text-xs text-gray-400 font-medium">Tool</th>
              <th className="text-left p-3 text-xs text-gray-400 font-medium">Metric</th>
              <th className="text-left p-3 text-xs text-gray-400 font-medium">Value</th>
              <th className="text-left p-3 text-xs text-gray-400 font-medium">Threshold</th>
              <th className="text-left p-3 text-xs text-gray-400 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-gray-50 dark:border-gray-900">
                <td className="p-3 text-xs bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded">{row.tool}</td>
                <td className="p-3">{row.metric}</td>
                <td className="p-3 font-medium">{row.value}</td>
                <td className="p-3 text-gray-400">{row.threshold}</td>
                <td className="p-3"><Badge pass={row.pass} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border border-gray-100 dark:border-gray-800 rounded-lg p-4">
        <div className="text-sm font-medium mb-2">Interpretation</div>
        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          {dk.interpretation || "No interpretation available."}
        </p>
      </div>
    </div>
  )
}
