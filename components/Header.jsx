import Link from 'next/link'

export default function Header(){
  return (
    <header className="flex items-center justify-between py-4">
      <Link href="/">
        <a className="flex items-center gap-3">
          <img src="/logo.svg" alt="UA Generator" className="w-10 h-10 rounded-md shadow-sm" />
          <div>
            <div className="text-lg font-bold text-slate-800">UA Generator</div>
            <div className="text-xs text-slate-400">Trusted User-Agent generator</div>
          </div>
        </a>
      </Link>
    </header>
  )
}
