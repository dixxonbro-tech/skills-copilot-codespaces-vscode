import { NextResponse } from 'next/server';
import { makeClearCookieHeader } from '@/lib/adminVCAuth';

export async function POST() {
  return NextResponse.json(
    { success: true },
    {
      status: 200,
      headers: { 'Set-Cookie': makeClearCookieHeader() },
    }
  );
}
