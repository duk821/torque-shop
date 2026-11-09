// Хоосон эсвэл алдааны төлөв
export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
      {Icon && (
        <div className="mb-4 rounded-full bg-black/5 p-4">
          <Icon size={28} className="text-muted" />
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
