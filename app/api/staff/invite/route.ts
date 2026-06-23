import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const { email, role, permission, name } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    const admin = getSupabaseAdmin();

    // Invite user via Supabase Auth (sends magic link email)
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://zyntune.site'}/auth/callback?invited=true`,
      data: { role, invited_as: role },
    });

    if (inviteError && !inviteError.message.toLowerCase().includes('already')) {
      return NextResponse.json({ error: inviteError.message }, { status: 400 });
    }

    // Add to staff table
    const { data: staffData, error: staffError } = await admin
      .from('staff')
      .insert({
        name: name || email.split('@')[0],
        email,
        role,
        permission,
        status: 'invited',
        active: false,
        owner_id: null,
      })
      .select()
      .single();

    if (staffError) return NextResponse.json({ error: staffError.message }, { status: 500 });
    return NextResponse.json({ member: staffData, invited: true }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
