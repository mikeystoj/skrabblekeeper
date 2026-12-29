import { NextResponse } from 'next/server';
import { licenseExists } from './license';

const MAX_BODY = 200_000;

export type JsonObject = Record<string, unknown>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Runs `handler` with the caller's license key once it's confirmed to be real. Pro settings and
 * games are only reachable this way: the tables are closed to the public key. The license key
 * comes in the Authorization header, so it doesn't end up in URLs or request logs.
 */
export async function withLicense(
  request: Request,
  handler: (licenseKey: string) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const licenseKey = /^Bearer (\S{1,64})$/.exec(request.headers.get('authorization') ?? '')?.[1].toUpperCase();
    if (!licenseKey || !(await licenseExists(licenseKey))) {
      return NextResponse.json({ error: 'Invalid license key' }, { status: 401 });
    }
    const response = await handler(licenseKey);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (error) {
    console.error('Pro data error:', error);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}

/** The body as an object, or null if it's missing, too big or not one. */
export async function readObject(request: Request): Promise<JsonObject | null> {
  const body = await request.text();
  if (body.length > MAX_BODY) return null;
  try {
    const value: unknown = JSON.parse(body);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

export const invalidRequest = () => NextResponse.json({ error: 'Invalid request' }, { status: 400 });
