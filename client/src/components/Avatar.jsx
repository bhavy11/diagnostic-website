// A round badge with the person's first letter
export default function Avatar({ name, size = 'h-8 w-8 text-sm' }) {
  const letter = (name || '?').trim().charAt(0).toUpperCase()
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-teal-700 font-semibold text-white ${size}`} aria-hidden="true">
      {letter}
    </span>
  )
}
