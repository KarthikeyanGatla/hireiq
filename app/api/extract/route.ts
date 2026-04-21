import { NextResponse } from 'next/server';

export async function POST() {
  // Boilerplate: Extract application data from email
  return NextResponse.json({ status: 'ok' });
}
