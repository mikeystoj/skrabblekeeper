import { after, NextRequest, NextResponse } from 'next/server';
import { fetchSubscriber, findLifetimePurchase } from '@/lib/revenuecat';
import { generateLicenseKey, storeLicenseKey, getLicenseByStoreTransaction } from '@/lib/license';
import { sendSaleAlert } from '@/lib/email';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const appUserId = (body as { appUserId?: unknown } | null)?.appUserId;
  if (typeof appUserId !== 'string' || !appUserId.trim()) {
    return NextResponse.json({ error: 'appUserId is required' }, { status: 400 });
  }

  try {
    const secretKey = process.env.REVENUECAT_SECRET_API_KEY;
    if (!secretKey) throw new Error('REVENUECAT_SECRET_API_KEY is not set');

    const subscriber = await fetchSubscriber(appUserId.trim(), secretKey);
    const purchase = findLifetimePurchase(subscriber, new Date());
    if (!purchase) {
      return NextResponse.json({ error: 'No active Pro purchase' }, { status: 403 });
    }

    const existing = await getLicenseByStoreTransaction(purchase.storeTransactionId);
    if (existing) return NextResponse.json({ licenseKey: existing });

    const licenseKey = generateLicenseKey();
    try {
      await storeLicenseKey(licenseKey, {
        email: null,
        createdAt: new Date().toISOString(),
        source: purchase.store,
        storeTransactionId: purchase.storeTransactionId,
      });
    } catch (error) {
      // A concurrent request for the same transaction won the insert: return its key.
      if ((error as { code?: string })?.code === '23505') {
        const winner = await getLicenseByStoreTransaction(purchase.storeTransactionId);
        if (winner) return NextResponse.json({ licenseKey: winner });
      }
      throw error;
    }

    // Runs after the response, so the buyer is not kept waiting for it
    after(() =>
      sendSaleAlert({
        source: purchase.store === 'app_store' ? 'App Store' : 'Google Play',
        email: null,
        reference: purchase.storeTransactionId,
        test: purchase.sandbox,
      }),
    );

    return NextResponse.json({ licenseKey });
  } catch (error) {
    console.error('app-license error:', error);
    return NextResponse.json({ error: 'Failed to issue license' }, { status: 500 });
  }
}
