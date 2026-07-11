import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const inviteSchema = z.object({
  email: z.string().email('Email is required'),
  role: z.enum(['Coordinator', 'DJ', 'EventStaff', 'Assistant', 'Intern', 'Freelancer']),
  permission: z.enum(['event_editor', 'assistant', 'view_only']).optional(),
  name: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { email, role, permission, name } = parsed.data;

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
