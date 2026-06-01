import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

// ── GET /api/analytics ────────────────────────────────────────────────────────
// Read-only aggregation endpoint for the analytics dashboard.
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();

  // Fetch all data in parallel
  const [ledgerRes, eventsRes, vendorsRes] = await Promise.all([
    admin.from('ledger_items').select('type, amount, status, date, category').eq('owner_id', user.id),
    admin.from('events').select('id, pipeline_stage, event_type, budget, date').eq('owner_id', user.id),
    admin.from('vendors').select('id, name, category, rating, status').eq('owner_id', user.id),
  ]);

  if (ledgerRes.error || eventsRes.error || vendorsRes.error) {
    return NextResponse.json({ error: 'Failed to load analytics data' }, { status: 500 });
  }

  const ledger = ledgerRes.data ?? [];
  const events = eventsRes.data ?? [];
  const vendors = vendorsRes.data ?? [];

  // ── Revenue / Expense totals
  const paidIncome = ledger.filter(l => l.type === 'income' && l.status === 'paid');
  const paidExpenses = ledger.filter(l => l.type === 'expense' && l.status === 'paid');
  const totalRevenue = paidIncome.reduce((sum, l) => sum + Number(l.amount), 0);
  const totalExpenses = paidExpenses.reduce((sum, l) => sum + Number(l.amount), 0);

  // ── Events by stage
  const eventsByStage: Record<string, number> = {};
  events.forEach(e => {
    eventsByStage[e.pipeline_stage] = (eventsByStage[e.pipeline_stage] || 0) + 1;
  });

  // ── Monthly revenue (last 12 months)
  const now = new Date();
  const monthlyRevenue: { month: string; revenue: number; expenses: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const monthIncome = paidIncome
      .filter(l => l.date && l.date.startsWith(key))
      .reduce((s, l) => s + Number(l.amount), 0);
    const monthExpense = paidExpenses
      .filter(l => l.date && l.date.startsWith(key))
      .reduce((s, l) => s + Number(l.amount), 0);
    monthlyRevenue.push({ month: label, revenue: monthIncome, expenses: monthExpense });
  }

  // ── Event type breakdown
  const typeMap: Record<string, { count: number; revenue: number }> = {};
  events.forEach(e => {
    const t = e.event_type || 'other';
    if (!typeMap[t]) typeMap[t] = { count: 0, revenue: 0 };
    typeMap[t].count++;
    typeMap[t].revenue += Number(e.budget || 0);
  });
  const eventTypeBreakdown = Object.entries(typeMap).map(([type, v]) => ({
    type, count: v.count, revenue: v.revenue,
  }));

  // ── Top vendors by rating
  const topVendors = vendors
    .filter(v => v.rating != null)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 10)
    .map(v => ({ id: v.id, name: v.name, category: v.category, rating: v.rating }));

  return NextResponse.json({
    totalRevenue,
    totalExpenses,
    profit: totalRevenue - totalExpenses,
    margin: totalRevenue > 0 ? Math.round(((totalRevenue - totalExpenses) / totalRevenue) * 100) : 0,
    eventCount: events.length,
    eventsCompleted: events.filter(e => e.pipeline_stage === 'completed').length,
    eventsByStage,
    monthlyRevenue,
    eventTypeBreakdown,
    topVendors,
  });
}
