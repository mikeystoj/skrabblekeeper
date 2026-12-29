import { NextRequest, NextResponse } from 'next/server';
import { priceForRequest } from '@/lib/pricing';

// The Pro price to show this visitor. Checkout works it out the same way.
export async function GET(request: NextRequest) {
  return NextResponse.json(
    { label: priceForRequest(request).label },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
