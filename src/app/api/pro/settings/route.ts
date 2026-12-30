import { NextRequest, NextResponse } from 'next/server';
import { invalidRequest, isObject, readObject, withLicense } from '@/lib/proRequest';
import { getSupabaseAdmin } from '@/lib/supabase';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (getSupabaseAdmin() as any).from('user_settings');

// `settings` is null when nothing has been saved yet
export function GET(request: NextRequest) {
  return withLicense(request, async (licenseKey) => {
    const { data, error } = await table().select('settings').eq('license_key', licenseKey).maybeSingle();
    if (error) throw error;
    return NextResponse.json({ settings: data?.settings ?? null });
  });
}

export function PUT(request: NextRequest) {
  return withLicense(request, async (licenseKey) => {
    const settings = (await readObject(request))?.settings;
    if (!isObject(settings)) return invalidRequest();
    const { error } = await table().upsert(
      { license_key: licenseKey, settings, updated_at: new Date().toISOString() },
      { onConflict: 'license_key' }
    );
    if (error) throw error;
    return NextResponse.json({ success: true });
  });
}
