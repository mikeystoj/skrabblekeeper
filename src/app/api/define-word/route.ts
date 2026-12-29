import { NextResponse } from 'next/server';
import { lookUpDefinition } from '@/lib/definitions';

export async function GET(request: Request) {
  const word = new URL(request.url).searchParams.get('word') ?? '';
  if (!/^[a-z]{2,15}$/i.test(word)) {
    return NextResponse.json({ error: 'Invalid word' }, { status: 400 });
  }
  try {
    return NextResponse.json({ definition: await lookUpDefinition(word) });
  } catch (error) {
    console.error('Error looking up definition:', error);
    return NextResponse.json({ error: 'Definition lookup failed' }, { status: 502 });
  }
}
