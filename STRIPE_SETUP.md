# Togetherly Plus — Stripe Billing Setup

## Environment variables

Add to `.env`:

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_MONTHLY=price_...
STRIPE_PRICE_YEARLY=price_...
```

`APP_BASE_URL` is reused for Stripe redirect and portal return URLs.

## Stripe Dashboard

1. Create a product "Togetherly Plus".
2. Create two recurring prices:
   - Monthly: 1,290 HUF / month
   - Yearly: 13,090 HUF / year
3. Copy the Price IDs into `STRIPE_PRICE_MONTHLY` and `STRIPE_PRICE_YEARLY`.
4. Enable the Customer Portal and configure allowed actions (payment method update, cancellation, reactivation, invoices).

## Webhook

Endpoint: `POST https://<host>/api/stripe/webhook`

Subscribe to:
checkout.session.completed, checkout.session.expired, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, customer.subscription.paused, customer.subscription.resumed,
invoice.paid, invoice.payment_failed, invoice.payment_action_required, invoice.finalized, invoice.voided

Set `STRIPE_WEBHOOK_SECRET` from the webhook signing secret.

## Local development (Stripe CLI)

```
stripe listen --forward-to localhost:5173/api/stripe/webhook
stripe trigger checkout.session.completed
```

## Test cards

- Success: 4242 4242 4242 4242
- Decline: 4000 0000 0000 0002
- 3DS: 4000 0025 0000 3155

## Subscription lifecycle

- Cancel at period end keeps Plus until `current_period_end`.
- Renewals extend entitlements via `invoice.paid`.
- Failed payments do not immediately revoke; grace period applies.
- Unpaid/deleted subscriptions revoke Plus.

## Database

Migration `drizzle/0016_stripe_billing.sql` creates billing tables. Migrations run automatically on server boot.