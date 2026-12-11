import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { resolveTenantContext } from '@/lib/tenant';
import { z } from 'zod';

const premiumTemplateSchema = z
  .object({
    templateId: z.string().trim().min(1).max(120),
    businessName: z.string().trim().min(1).max(200),
    primaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/, 'Invalid hex color').optional(),
    specificClauses: z.string().trim().max(4000).optional(),
  })
  .strict();

export async function POST(request: Request) {
  const ctx = await resolveTenantContext(request);
  if (!ctx) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = premiumTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  try {
    const { templateId, businessName, primaryColor, specificClauses } = parsed.data;

    logger.info('[templates/premium]', 'Processing request:', {
      agencyId: ctx.agencyId,
      userId: ctx.userId,
      templateId,
      businessName,
      primaryColor,
      specificClauses,
      destination: 'prem.doc.create@upque.app',
    });

    return NextResponse.json({
      success: true,
      message: 'Questionnaire submitted successfully.',
    });
  } catch (error) {
    console.error('[iQ Premium Template Request API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process template request.' },
      { status: 500 }
    );
  }
}
