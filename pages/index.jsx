import Head from 'next/head'
import { useState } from 'react'
import Header from '../components/Header'
import UaList from '../components/UaList'

const OS_OPTIONS = [
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
  { id: 'mac', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
]

export default function Home(){
  const [selected, setSelected] = useState({ android:true, ios:true, mac:true, windows:true, linux:false })
  const [count, setCount] = useState(10)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [usedApi, setUsedApi] = useState(false)
  const [specificMode, setSpecificMode] = useState(true)
  const [usOnly, setUsOnly] = useState(true)

  function toggle(id){ setSelected(prev=>({...prev, [id]: !prev[id]})) }

  async function generate(){
    setError(null)
    const os = Object.keys(selected).filter(k=>selected[k])
    if(os.length===0){ setError('Select at least one OS'); return }
    if(count<=0 || count>500){ setError('Count must be 1..500'); return }
    setLoading(true); setResults([])

    try{
      const res = await fetch('/api/uagents', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ os, count, specific: specificMode, usOnly })
      })
      if(!res.ok){ const t = await res.text(); throw new Error(t||'Server error') }
      const json = await res.json()
      setResults(json.uagents || [])
      setUsedApi(!!json.used_api)
    }catch(e){ setError(e.message || String(e)) }
    finally{ setLoading(false) }
  }

  return (
    <>
      <Head>
        <title>UA Generator — US Devices Only</title>
      </Head>

      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-4xl mx-auto p-6">
          <Header />

          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">Generate User-Agent strings (US devices)</h2>
                <p className="text-sm text-slate-500">Only popular USA device models will be used when 'US Only' is enabled.</p>
              </div>
              <div>
                {usedApi ? (
                  <span className="px-3 py-1 rounded-full text-sm bg-emerald-100 text-emerald-800">Official API used</span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-sm bg-orange-100 text-orange-800">Local fallback</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {OS_OPTIONS.map(o=>(
                <label key={o.id} className="flex items-center gap-3 p-2 border rounded hover:shadow-sm">
                  <input type="checkbox" checked={!!selected[o.id]} onChange={()=>toggle(o.id)} className="w-4 h-4" />
                  <div>
                    <div className="text-sm font-medium">{o.label}</div>
                    <div className="text-xs text-slate-400">Popular {o.label} agents</div>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-4 mb-4">
              <div>
                <label className="text-sm block mb-1">Count</label>
                <input type="number" min={1} max={500} value={count} onChange={e=>setCount(Number(e.target.value))} className="p-2 border rounded w-32" />
              </div>

              <div className="ml-4 p-3 border rounded">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={specificMode} onChange={()=>setSpecificMode(s=>!s)} className="w-4 h-4" />
                  <span className="text-sm">Prefer specific models</span>
                </label>
                <label className="flex items-center gap-3 mt-2">
                  <input type="checkbox" checked={usOnly} onChange={()=>setUsOnly(s=>!s)} className="w-4 h-4" />
                  <span className="text-sm">US Only devices</span>
                </label>
              </div>

              <div className="flex-1"></div>

              <div className="space-y-2">
                <button onClick={generate} disabled={loading} className="px-5 py-2 bg-gradient-to-r from-sky-600 to-indigo-600 text-white rounded-lg shadow">
                  {loading ? 'Generating...' : 'Generate'}
                </button>
                <button onClick={()=>{ setResults([]); setError(null) }} className="px-4 py-2 border rounded-lg w-full">Clear</button>
              </div>
            </div>

            {error && <div className="p-3 bg-red-50 border rounded text-red-700 mb-3">{error}</div>}

            <UaList items={results} loading={loading} />
          </div>

        </div>
      </div>
    </>
  )
}
