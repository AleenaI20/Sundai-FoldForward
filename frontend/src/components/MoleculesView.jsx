import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"

const affinityData = [
  { name: "ACh", value: 7.2, color: "#3b82f6" },
  { name: "Ab42", value: 10.1, color: "#ef4444" },
  { name: "Tropisetron", value: 7.93, color: "#22c55e" },
  { name: "MLA", value: 11.3, color: "#8b5cf6" },
]

const propsTrop = [
  { label: "MW", value: "284.4 Da", pass: true },
  { label: "LogP", value: "2.81", pass: true },
  { label: "H-bond donors", value: "1", pass: true },
  { label: "H-bond acceptors", value: "3", pass: true },
  { label: "TPSA", value: "45.3 A2", pass: true },
  { label: "Lipinski violations", value: "0 / 4", pass: true },
  { label: "Clinical status", value: "FDA approved", pass: true },
  { label: "BBB penetration", value: "Yes", pass: true },
]

const propsAbeta = [
  { label: "Type", value: "Peptide (42 residues)" },
  { label: "MW", value: "~4,514 Da" },
  { label: "Binding to a7", value: "Kd ~5 nM" },
  { label: "Effect", value: "Promotes misfolding" },
  { label: "Est. affinity", value: "-10.1 kcal/mol" },
  { label: "Role", value: "Competitor to displace" },
]

export default function MoleculesView() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-gray-100 dark:border-gray-800 rounded-lg p-4">
          <div className="flex justify-between items-start mb-3">
            <span className="font-medium text-sm">Tropisetron</span>
            <span className="text-xs px-2 py-0.5 bg-green-100 text-green-800 rounded-full">Lead candidate</span>
          </div>
          <div className="font-mono text-xs bg-gray-50 dark:bg-gray-900 p-2 rounded mb-3 break-all">
            CN1CC2CC1CC(C2)OC(=O)c1c[nH]c2ccccc12
          </div>
          {propsTrop.map((p, i) => (
            <div key={i} className="flex justify-between py-1.5 border-b border-gray-50 dark:border-gray-900 text-sm">
              <span className="text-gray-500">{p.label}</span>
              <span className="flex items-center gap-1">
                {p.value}
                <span className={p.pass ? "text-xs text-green-500" : "text-xs text-red-500"}>
                  {p.pass ? "v" : "x"}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="border border-gray-100 dark:border-gray-800 rounded-lg p-4">
          <div className="flex justify-between items-start mb-3">
            <span className="font-medium text-sm">Amyloid-beta 42</span>
            <span className="text-xs px-2 py-0.5 bg-red-100 text-red-800 rounded-full">Pathological competitor</span>
          </div>
          <div className="font-mono text-xs bg-gray-50 dark:bg-gray-900 p-2 rounded mb-3 break-all">
            DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA
          </div>
          {propsAbeta.map((p, i) => (
            <div key={i} className="flex justify-between py-1.5 border-b border-gray-50 dark:border-gray-900 text-sm">
              <span className="text-gray-500">{p.label}</span>
              <span>{p.value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="border border-gray-100 dark:border-gray-800 rounded-lg p-4">
        <div className="text-sm font-medium mb-1">Binding affinity comparison</div>
        <div className="text-xs text-gray-400 mb-4">Higher bar = stronger binding (kcal/mol)</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={affinityData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} domain={[0, 13]} />
            <Tooltip />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {affinityData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
