import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { planAction, stripeLink } from '../src/features/student/utils/checkout.js'

const paid = { price: '48.00', currency: 'USD' }

test('paid plans use the configured mode and free plans stay available', () => {
  assert.equal(planAction(paid, 'stripe_sandbox'), 'stripe')
  assert.equal(planAction(paid, 'demo'), 'demo')
  for (const mode of [undefined, 'unavailable', 'other']) {
    assert.equal(planAction(paid, mode), 'unavailable')
    assert.equal(planAction({ price: '0.00' }, mode), 'free')
  }
})

test('the Sandbox only accepts supported USD amounts', () => {
  for (const price of ['0.10', '-1', '1000000.00', 'NaN', null]) {
    assert.equal(planAction({ ...paid, price }, 'stripe_sandbox'), 'unavailable')
  }
  assert.equal(planAction({ ...paid, currency: 'JOD' }, 'stripe_sandbox'), 'unavailable')
  assert.equal(planAction({ price: '0.50', currency: 'usd' }, 'stripe_sandbox'), 'stripe')
})

test('only an open Stripe-hosted HTTPS session can redirect', () => {
  const url = 'https://checkout.stripe.com/c/pay/cs_test_abjad#test'
  assert.equal(stripeLink({ status: 'open', url }), url)
  for (const status of ['paid', 'processing', 'expired', 'review', 'failed']) {
    assert.equal(stripeLink({ status, url }), null)
  }
  for (const value of ['bad', 'http://checkout.stripe.com', 'https://checkout.stripe.com.example.org',
    'https://checkout.stripe.com@example.org', 'blob:https://checkout.stripe.com/no', 'https://user@checkout.stripe.com/']) {
    assert.equal(stripeLink({ status: 'open', url: value }), null)
  }
})

test('both languages cover all checkout messages and statuses', () => {
  const messages = lang => JSON.parse(readFileSync(new URL('../src/locales/' + lang + '/common.json', import.meta.url)))
  const ar = messages('ar')
  const en = messages('en')
  const keys = dictionary => Object.keys(dictionary).filter(key => key.startsWith('checkout')).sort()
  assert.deepEqual(keys(ar), keys(en))
  for (const lang of [ar, en]) {
    for (const state of ['creating', 'open', 'processing', 'review', 'expired', 'failed']) {
      assert.ok(lang.checkoutStatus[state])
    }
  }
})
