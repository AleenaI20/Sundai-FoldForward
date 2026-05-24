import { useState } from "react"

function CodeBlock({ content }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="relative">
      <pre className="bg-gray-950 text-green-400 font-mono text-xs p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
        {content}
      </pre>
      <button
        onClick={copy}
        className="absolute top-2 right-2 text-xs px-2 py-1 border border-gray-700 text-gray-400 rounded hover:text-green-400 hover:border-green-400"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}

const srunCmd = `tmux new -s hackathon
srun --job-name=alpha7_poc \\
     --nodes=1 \\
     --ntasks=1 \\
     --cpus-per-task=8 \\
     --gres=gpu:1 \\
     --mem=48G \\
     --time=04:00:00 \\
     --partition=gpu \\
     --pty bash`

const moduleCmd = `module load cuda/12.1
module load anaconda3
conda activate drug_discovery
pip install colabfold[alphafold] boltz fair-esm meeko
conda install -c conda-forge autodock-vina -y`

const resources = [
  { label: "GPU", value: "RTX A5000 24GB" },
  { label: "System RAM", value: "48 GB" },
  { label: "Disk space", value: "~15 GB" },
  { label: "Wall time", value: "4 hours" },
  { label: "CUDA version", value: "12.1+" },
  { label: "Python", value: "3.10" },
]

const troubleshooting = [
  {
    issue: "OOM error on GPU",
    fix: "Reduce --diffusion_samples from 5 to 2 in Boltz-2"
  },
  {
    issue: "ColabFold MSA timeout",
    fix: "Add --use-env flag to use local MSA instead"
  },
  {
    issue: "srun session dies",
    fix: "Always use tmux before srun to protect your session"
  },
  {
    issue: "Vina no output",
    fix: "Check binding box coordinates match your PDB frame"
  },
]

export default function HPCView() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
          srun command
        </div>
        <CodeBlock content={srunCmd} />
      </div>

      <div>
        <div className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
          Resource requirements
        </div>
        <div className="border border-gray-100 dark:border-gray-800 rounded-lg overflow-hidden">
          {resources.map((r, i) => (
            <div key={i} className="flex justify-between px-4 py-2.5 border-b border-gray-50 dark:border-gray-900 text-sm last:border-0">
              <span className="text-gray-500">{r.label}</span>
              <span className="font-medium">{r.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
          Module load order
        </div>
        <CodeBlock content={moduleCmd} />
      </div>

      <div>
        <div className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
          Troubleshooting
        </div>
        <div className="border border-gray-100 dark:border-gray-800 rounded-lg overflow-hidden">
          {troubleshooting.map((t, i) => (
            <div key={i} className="px-4 py-3 border-b border-gray-50 dark:border-gray-900 last:border-0">
              <div className="text-sm font-medium mb-0.5">{t.issue}</div>
              <div className="text-sm text-gray-500">{t.fix}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
