// Устгах зэрэг үйлдлийн өмнө баталгаажуулах цонх
export default function ConfirmDialog({ open, title, text, confirmLabel = 'Тийм', onConfirm, onCancel, loading }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold">{title}</h3>
        {text && <p className="mt-2 text-sm text-muted">{text}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-outline" onClick={onCancel} disabled={loading}>
            Болих
          </button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Түр хүлээнэ үү...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
