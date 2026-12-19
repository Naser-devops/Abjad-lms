export function planAction(plan, mode) {
  if (!plan || plan.price == null || !Number.isFinite(Number(plan.price))) return 'unavailable'
  const price = Number(plan.price)
  if (price === 0) return 'free'
  if (price < 0) return 'unavailable'
  if (mode === 'demo') return 'demo'
  return mode === 'stripe_sandbox' && plan.currency?.toUpperCase() === 'USD'
    && price >= 0.5 && price <= 999999.99 ? 'stripe' : 'unavailable'
}

export function stripeLink(result) {
  if (result?.status !== 'open' || !result.url) return null
  try {
    const url = new URL(result.url)
    return url.protocol === 'https:' && url.origin === 'https://checkout.stripe.com' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}
