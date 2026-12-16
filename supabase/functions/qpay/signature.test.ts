// Ажиллуулах: node --experimental-strip-types --test supabase/functions/qpay/signature.test.ts
import { test } from 'node:test'
import assert from 'node:assert'
import { createHmac } from 'node:crypto'
import { verifySignature } from './signature.ts'

const raw = '{"event":"invoice.paid","invoiceId":"b3c1","orderRef":"A1","amount":25000}'
const sign = (body: string, secret: string) => 'sha256=' + createHmac('sha256', secret).update(body).digest('hex')

test('зөв гарын үсэг', () => assert.ok(verifySignature(raw, sign(raw, 'whsec_x'), 'whsec_x')))
test('өөр secret', () => assert.ok(!verifySignature(raw, sign(raw, 'whsec_y'), 'whsec_x')))
test('body өөрчилсөн', () => assert.ok(!verifySignature(raw.replace('25000', '1'), sign(raw, 'whsec_x'), 'whsec_x')))
test('хоосон / буруу урттай', () => {
  assert.ok(!verifySignature(raw, '', 'whsec_x'))
  assert.ok(!verifySignature(raw, 'sha256=abc', 'whsec_x'))
  assert.ok(!verifySignature(raw, 'ж'.repeat(71), 'whsec_x'))
})
