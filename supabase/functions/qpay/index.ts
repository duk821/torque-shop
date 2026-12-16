// QPay төлбөр (Botxon gateway) — Supabase Edge Function.
//   POST /qpay/invoice  { order_id }  — нэвтэрсэн хэрэглэгч өөрийн захиалгад QR авна
//   POST /qpay/check    { order_id }  — polling: Botxon-оос төлөв шалгана (webhook алдагдсан үед)
//   POST /qpay/webhook                — Botxon дуудна; гарын үсэг + дүнг шалгана
// Түлхүүрүүд зөвхөн Supabase secrets-д (BOTXON_*). Frontend-д хэзээ ч очихгүй.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { verifySignature } from './signature.ts'

const GATEWAY = Deno.env.get('BOTXON_GATEWAY_URL') ?? 'https://botxon.chat'
const KEY = Deno.env.get('BOTXON_GATEWAY_KEY')!
const WEBHOOK_SECRET = Deno.env.get('BOTXON_WEBHOOK_SECRET')!
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const QR_REUSE_MS = 30 * 60 * 1000 // хуудсаа сэргээвэл шинэ нэхэмжлэл үүсгэхгүй, хуучныг нь харуулна

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const gateway = (path: string, init: RequestInit = {}) =>
  fetch(GATEWAY + '/api/gateway/v1' + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
  })

// Webhook болон polling хоёулаа үүнийг дуудна. Давхар дуудагдсан ч зөвхөн эхнийх нь өөрчилнө.
async function markPaid(invoiceId: string, amount: number, paidAt?: string) {
  const { data: pay } = await db.from('payments')
    .select('id, order_id, amount, status').eq('invoice_id', invoiceId).maybeSingle()
  if (!pay) return 'unknown invoice'
  if (pay.status === 'paid') return 'already paid'
  if (Math.round(Number(amount)) !== Math.round(Number(pay.amount))) return 'amount mismatch'

  const { data: changed } = await db.from('payments')
    .update({ status: 'paid', paid_at: paidAt ?? new Date().toISOString() })
    .eq('id', pay.id).neq('status', 'paid') // зэрэг ирсэн 2 дуудлагын зөвхөн нэг нь мөр өөрчилнө
    .select('id')
  if (!changed?.length) return 'already paid'

  await db.from('orders').update({ status: 'paid' }).eq('id', pay.order_id).eq('status', 'pending')
  return 'paid'
}

// Authorization толгойн токеноор хэрэглэгчийг тодорхойлж, ЗӨВХӨН өөрийнх нь захиалгыг буцаана.
let lastReason = '' // shortcut: дибаг — алдааны шалтгааныг 404 хариунд түр нэмнэ
async function ownOrder(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data: { user }, error: authErr } = await db.auth.getUser(token)
  if (!user) { lastReason = 'auth: ' + authErr?.message; console.error(lastReason); return null }
  const { order_id } = await req.json()
  const { data: order, error } = await db.from('orders')
    .select('id, user_id, status, total').eq('id', order_id).maybeSingle()
  if (error || order?.user_id !== user.id) { lastReason = `order: ${error?.message ?? (order ? 'other user' : 'not found')}`; console.error(lastReason); return null }
  return order
}

async function latestPending(orderId: string) {
  const { data } = await db.from('payments')
    .select('id, invoice_id, qr, created_at').eq('order_id', orderId).eq('status', 'pending')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  return data
}

async function invoice(req: Request) {
  const order = await ownOrder(req)
  if (!order) return json({ error: 'Захиалга олдсонгүй', reason: lastReason }, 404)
  if (order.status !== 'pending') return json({ error: 'Энэ захиалга төлөх шатанд биш байна' }, 409)

  const last = await latestPending(order.id)
  if (last?.qr && Date.now() - Date.parse(last.created_at) < QR_REUSE_MS) return json(last.qr)

  const amount = Math.round(Number(order.total)) // дүнг frontend-ээс биш, DB-ээс авна
  const res = await gateway('/invoices', {
    method: 'POST',
    body: JSON.stringify({
      amount,
      description: 'Torque захиалга #' + order.id.slice(0, 8).toUpperCase(),
      orderRef: order.id,
    }),
  })
  if (!res.ok) {
    console.error('botxon invoice', res.status, await res.text())
    return json({ error: res.status === 429 ? 'Түр хүлээгээд дахин оролдоно уу' : 'QPay нэхэмжлэл үүсгэж чадсангүй' }, 502)
  }
  const inv = await res.json()
  const qr = { id: inv.id, qrImage: inv.qrImage, qrText: inv.qrText, shortUrl: inv.shortUrl, urls: inv.urls ?? [], amount }

  // Хуучин QR-ийг хүчингүй гэж тэмдэглэнэ (хэрэглэгч хуучнаар төлсөн ч webhook paid болгоно).
  await db.from('payments').update({ status: 'failed' }).eq('order_id', order.id).eq('status', 'pending')
  const { error } = await db.from('payments').insert({ order_id: order.id, invoice_id: inv.id, amount, qr })
  if (error) throw error
  return json(qr)
}

async function check(req: Request) {
  const order = await ownOrder(req)
  if (!order) return json({ error: 'Захиалга олдсонгүй', reason: lastReason }, 404)
  if (order.status === 'cancelled') return json({ status: 'failed' })
  if (order.status !== 'pending') return json({ status: 'paid' })

  const pay = await latestPending(order.id)
  if (!pay) return json({ status: 'failed' })

  const res = await gateway('/invoices/' + encodeURIComponent(pay.invoice_id))
  if (!res.ok) return json({ status: 'pending' }) // түр алдаа — дараагийн шалгалтаар дахин оролдоно
  const inv = await res.json()

  if (inv.status === 'paid') {
    const result = await markPaid(pay.invoice_id, inv.amount, inv.paidAt)
    if (result === 'amount mismatch') return json({ status: 'failed', error: 'Төлсөн дүн таарахгүй байна' })
    return json({ status: 'paid' })
  }
  if (inv.status === 'failed') {
    await db.from('payments').update({ status: 'failed' }).eq('id', pay.id).eq('status', 'pending')
    return json({ status: 'failed' })
  }
  return json({ status: 'pending' })
}

async function webhook(req: Request) {
  const raw = await req.text()
  if (!verifySignature(raw, req.headers.get('x-botxon-signature') ?? '', WEBHOOK_SECRET)) {
    return new Response('bad signature', { status: 401 })
  }
  const evt = JSON.parse(raw)
  if (evt.event === 'invoice.paid') {
    // Дүн таарахгүй ч 200 буцаана: Botxon дахин илгээдэггүй, лог дээр үлдэнэ.
    console.log('webhook', evt.invoiceId, await markPaid(evt.invoiceId, evt.amount, evt.paidAt))
  }
  return json({ ok: true })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const path = new URL(req.url).pathname
  try {
    if (path.endsWith('/webhook')) return await webhook(req)
    if (path.endsWith('/invoice')) return await invoice(req)
    if (path.endsWith('/check')) return await check(req)
    return json({ error: 'not found' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: 'Серверийн алдаа' }, 500)
  }
})
