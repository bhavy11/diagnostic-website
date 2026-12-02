import Icon from '../icons'

// Our own brand mark: a drop inside a rounded square, plus the name
export default function Logo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${light ? 'bg-white text-teal-700' : 'bg-teal-700 text-white'}`}>
        <Icon name="drop" className="h-5 w-5" strokeWidth={2} />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Home<span className={light ? 'text-teal-200' : 'text-teal-700'}>Lab</span>
      </span>
    </span>
  )
}
