// Ачаалж буй төлөв
export default function Loader({ text = 'Ачаалж байна...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-muted">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-ink" />
      {text}
    </div>
  )
}
