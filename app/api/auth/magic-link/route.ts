import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ error: 'This endpoint is deprecated. Client now sends magic links directly.' }, { status: 410 });
}
