import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../lib/format'

const POLL_EVERY_MS = 5000
const POLL_FOR_MS = 10 * 60 * 1000 // 10 минут хүлээгээд зогсоно

// Edge Function (supabase/functions/qpay) дуудна. Түлхүүр frontend-д байхгүй.
async function callQPay(action, orderId) {
  const { data, error } = await supabase.functions.invoke(`qpay/${action}`, { body: { order_id: orderId } })
  if (error) {
    const body = await error.context?.json?.().catch(() => null)
    throw new Error(body?.error || 'Алдаа гарлаа, дахин оролдоно уу')
  }
  return data
}

// Төлөв: idle → loading → waiting → (paid | failed | timeout)
export default function QPayPayment({ orderId, onPaid }) {
  const [qr, setQr] = useState(null)
  const [state, setState] = useState('idle')

  async function start() {
    setState('loading')
    try {
      setQr(await callQPay('invoice', orderId))
      setState('waiting')
    } catch (e) {
      toast.error(e.message)
      setState('idle')
    }
  }

  async function check() {
    const { status, error } = await callQPay('check', orderId)
    if (status === 'paid') {
      toast.success('Төлбөр амжилттай төлөгдлөө')
      onPaid()
    } else if (status === 'failed') {
      if (error) toast.error(error)
      setState('failed')
    }
    return status
  }

  // Webhook алдагдсан ч төлбөрийг илрүүлэхийн тулд хугацаатай шалгана.
  useEffect(() => {
    if (state !== 'waiting') return
    const startedAt = Date.now()
    const timer = setInterval(() => {
      if (Date.now() - startedAt > POLL_FOR_MS) setState('timeout')
      else check().catch(() => {}) // сүлжээний түр алдаа — дараагийнхаар дахин
    }, POLL_EVERY_MS)
    return () => clearInterval(timer)
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  async function manualCheck() {
    try {
      if ((await check()) === 'pending') {
        toast('Төлбөр хараахан орж ирээгүй байна')
        setState('waiting')
      }
    } catch (e) {
      toast.error(e.message)
    }
  }

  if (state === 'idle' || state === 'loading') {
    return (
      <div className="card mt-6 p-5 text-sm">
        <p className="font-semibold">Төлбөр хүлээгдэж байна</p>
        <p className="mt-1 text-muted">QPay-ээр банкны аппаа ашиглан төлнө.</p>
        <button className="btn btn-primary mt-4" onClick={start} disabled={state === 'loading'}>
          {state === 'loading' ? 'QR үүсгэж байна...' : 'QPay-ээр төлөх'}
        </button>
      </div>
    )
  }

  if (state === 'failed' || state === 'timeout') {
    return (
      <div className="card mt-6 p-5 text-sm">
        <p className="font-semibold">
          {state === 'failed' ? 'Нэхэмжлэл хүчингүй боллоо' : 'Төлбөр баталгаажаагүй байна'}
        </p>
        <p className="mt-1 text-muted">
          {state === 'failed'
            ? 'Шинэ QR авч дахин төлнө үү.'
            : 'Төлсөн бол «Дахин шалгах»-ыг дарна уу. Төлөөгүй бол шинэ QR авч болно.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {state === 'timeout' && <button className="btn btn-primary" onClick={manualCheck}>Дахин шалгах</button>}
          <button className="btn btn-outline" onClick={start}>Шинэ QR авах</button>
        </div>
      </div>
    )
  }

  // waiting
  return (
    <div className="card mt-6 p-5 text-sm">
      <p className="font-semibold">QPay-ээр төлөх · {formatPrice(qr.amount)}</p>
      <p className="mt-1 text-muted">Банкны аппаараа QR уншуулна уу. Төлөгдмөгц энэ хуудас автоматаар шинэчлэгдэнэ.</p>

      {qr.qrImage ? (
        <img
          src={qr.qrImage.startsWith('data:') ? qr.qrImage : `data:image/png;base64,${qr.qrImage}`} // QPay заримдаа зөвхөн base64 өгдөг
          alt="QPay QR код" className="mx-auto mt-4 h-56 w-56" />
      ) : (
        <p className="mt-4 text-muted">QR зураг ирсэнгүй — доорх холбоосоор төлнө үү.</p>
      )}
      {qr.shortUrl && (
        <a href={qr.shortUrl} target="_blank" rel="noreferrer" className="mt-2 block text-center underline">
          QPay хуудсаар төлөх
        </a>
      )}

      {/* Гар утсан дээр банкны апп шууд нээх товчнууд */}
      {qr.urls.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2 sm:hidden">
          {qr.urls.map((bank) => (
            <a key={bank.name} href={bank.link} className="flex flex-col items-center gap-1 rounded-xl border border-line p-2 text-xs">
              <img src={bank.logo} alt="" className="h-8 w-8 rounded-lg" />
              {bank.name}
            </a>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-muted">Төлбөрийг шалгаж байна...</span>
        <button className="btn btn-outline" onClick={manualCheck}>Төлсөн, шалгах</button>
      </div>
    </div>
  )
}
