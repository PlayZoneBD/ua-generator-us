import { useState } from 'react'

export default function UaList({ items = [], loading }) {
  const [copiedIdx, setCopiedIdx] = useState(null)

  function copyText(txt, idx) {
    if (!navigator.clipboard) return
    navigator.clipboard.writeText(txt).then(() => {
      setCopiedIdx(idx)
      setTimeout(() => setCopiedIdx(null), 1500)
    })
  }

  function downloadTxt() {
    const blob = new Blob([items.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'user-agents.txt'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="p-4">Loading…</div>
  if (!items || items.length === 0)
    return <div className="p-4 text-sm text-slate-500">No results yet — select OS and click Generate.</div>

  return (
    <div className="p-4 bg-slate-50 border rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">Results ({items.length})</h3>
        <div className="flex items-center gap-2">
          <button onClick={downloadTxt} className="px-3 py-1 bg-white border rounded text-sm">Download TXT</button>
        </div>
      </div>

      <div className="space-y-2">
        {items.map((u, i) => (
          <div key={i} className="p-3 bg-white border rounded flex items-start justify-between gap-3">
            <pre className="text-xs overflow-auto max-w-[78%]">{u}</pre>
            <div className="flex flex-col gap-2 items-end">
              <button
                onClick={() => copyText(u, i)}
                className="px-3 py-1 bg-gradient-to-r from-emerald-400 to-cyan-400 text-white rounded text-sm"
              >
                {copiedIdx === i ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
