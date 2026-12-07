-- Store-purchased (App Store / Google Play) licenses.
-- Store purchases have no email, so email becomes nullable.
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'stripe';
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS store_transaction_id text UNIQUE;
ALTER TABLE licenses ALTER COLUMN email DROP NOT NULL;
