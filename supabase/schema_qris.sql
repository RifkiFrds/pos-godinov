-- QRIS Payment Support Extension
-- Run this migration after the base schema

-- Add QRIS-related columns to transactions if not present
-- The payment_method column already exists as text, so we just need to
-- ensure QRIS orders can be tracked

-- Optional: add an index for payment status lookups
create index if not exists transactions_payment_method_idx
  on public.transactions (payment_method);

-- Note: The base schema already supports payment_method as text field
-- with default 'cash'. QRIS transactions will use payment_method = 'qris'.
-- No additional columns needed as Midtrans handles status tracking via webhooks.
