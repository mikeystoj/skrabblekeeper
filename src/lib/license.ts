import { v4 as uuidv4 } from 'uuid';
import { getSupabaseAdmin } from './supabase';

export type LicenseSource = 'stripe' | 'app_store' | 'play_store';

export interface LicenseData {
  email: string | null;
  createdAt: string;
  stripePaymentId?: string | null;
  source?: LicenseSource;
  storeTransactionId?: string | null;
}

// Generate a unique license key
export function generateLicenseKey(): string {
  // Format: SK-XXXX-XXXX-XXXX (easy to read and type)
  const uuid = uuidv4().replace(/-/g, '').toUpperCase();
  return `SK-${uuid.slice(0, 4)}-${uuid.slice(4, 8)}-${uuid.slice(8, 12)}`;
}

// Store a license key in Supabase
export async function storeLicenseKey(
  licenseKey: string, 
  data: LicenseData
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const source = data.source ?? 'stripe';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from('licenses')
    .insert({
      license_key: licenseKey,
      email: data.email,
      stripe_payment_id: data.stripePaymentId ?? null,
      created_at: data.createdAt,
      // Stripe rows rely on the column defaults, so the webhook keeps working even if
      // the app-store migration has not run yet.
      ...(source !== 'stripe' && {
        source,
        store_transaction_id: data.storeTransactionId ?? null,
      }),
    });
    
  if (error) {
    console.error('Failed to store license:', error);
    // Keep the Postgres code so callers can detect a unique violation (23505)
    throw Object.assign(new Error('Failed to store license key'), { code: error.code });
  }
}

// Get the license key already issued for a store transaction (App Store / Google Play)
export async function getLicenseByStoreTransaction(storeTransactionId: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('licenses')
    .select('license_key')
    .eq('store_transaction_id', storeTransactionId)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Failed to look up license by store transaction:', error);
    throw new Error('Failed to look up license');
  }

  return data?.license_key ?? null;
}

// Get the license key already issued for a Stripe payment (webhook retries)
export async function getLicenseByPaymentId(stripePaymentId: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('licenses')
    .select('license_key')
    .eq('stripe_payment_id', stripePaymentId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Failed to look up license by payment:', error);
    throw new Error('Failed to look up license');
  }

  return data?.license_key ?? null;
}

// Whether a license key is real. Throws if the database can't be reached.
export async function licenseExists(licenseKey: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('licenses')
    .select('license_key')
    .eq('license_key', licenseKey)
    .maybeSingle();

  if (error) {
    console.error('Failed to look up license:', error);
    throw new Error('Failed to look up license');
  }

  return !!data;
}

// Validate a license key
export async function validateLicenseKey(licenseKey: string): Promise<(LicenseData & { source: LicenseSource }) | null> {
  const supabase = getSupabaseAdmin();
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('licenses')
    .select('*')
    .eq('license_key', licenseKey)
    .single();
  
  if (error || !data) {
    if (error && error.code !== 'PGRST116') console.error('Failed to look up license:', error); // PGRST116 = no such key
    return null;
  }
  
  return {
    email: data.email,
    createdAt: data.created_at,
    stripePaymentId: data.stripe_payment_id,
    source: (data.source ?? 'stripe') as LicenseSource,
  };
}

// Get license key by email
export async function getLicenseByEmail(email: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('licenses')
    .select('license_key')
    .ilike('email', email) // Case-insensitive match
    .order('created_at', { ascending: true }) // Oldest first if duplicates exist
    .limit(1)
    .maybeSingle();
  
  if (error || !data) {
    return null;
  }
  
  return data.license_key;
}
