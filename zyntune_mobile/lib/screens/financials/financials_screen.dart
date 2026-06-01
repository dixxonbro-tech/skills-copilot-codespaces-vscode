import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import '../../models/ledger_item.dart';
import '../../providers/financials_provider.dart';
import '../../widgets/stat_card.dart';

class FinancialsScreen extends ConsumerStatefulWidget {
  const FinancialsScreen({super.key});

  @override
  ConsumerState<FinancialsScreen> createState() => _FinancialsScreenState();
}

class _FinancialsScreenState extends ConsumerState<FinancialsScreen> {
  String _activeTab = 'All'; // 'Income' | 'Expenses' | 'All'
  final _tabs = const ['All', 'Income', 'Expenses'];

  String _formatCurrency(double v) =>
      NumberFormat.currency(symbol: '\$', decimalDigits: 0).format(v);

  List<LedgerItem> _applyTab(List<LedgerItem> items) {
    switch (_activeTab) {
      case 'Income':
        return items.where((i) => i.type == 'income').toList();
      case 'Expenses':
        return items.where((i) => i.type == 'expense').toList();
      default:
        return items;
    }
  }

  @override
  Widget build(BuildContext context) {
    final financialsAsync = ref.watch(financialsProvider);
    final notifier = ref.read(financialsProvider.notifier);

    return Scaffold(
      backgroundColor: const Color(0xFF000000),
      body: RefreshIndicator(
        color: const Color(0xFF7C3AED),
        backgroundColor: const Color(0xFF1C1C1E),
        onRefresh: () => ref.read(financialsProvider.notifier).refresh(),
        child: CustomScrollView(
          slivers: [
            // ── Header ────────────────────────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 100,
              backgroundColor: const Color(0xFF000000),
              surfaceTintColor: Colors.transparent,
              shadowColor: Colors.transparent,
              flexibleSpace: FlexibleSpaceBar(
                background: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 56, 20, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Financials',
                        style: TextStyle(
                          color: Color(0xFFFFFFFF),
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ).animate().fadeIn(duration: 400.ms),
                      const Text(
                        'Income, expenses & profit',
                        style: TextStyle(
                            color: Color(0xFFA1A1AA), fontSize: 13),
                      ).animate().fadeIn(delay: 80.ms, duration: 400.ms),
                    ],
                  ),
                ),
              ),
            ),

            // ── Summary cards ─────────────────────────────────────────────
            SliverToBoxAdapter(
              child: financialsAsync.when(
                loading: () => const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: _SummarySkeletonRow(),
                ),
                error: (_, __) => const SizedBox.shrink(),
                data: (_) => Padding(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 16, vertical: 8),
                  child: Row(
                    children: [
                      StatCard(
                        label: 'Income',
                        value: _formatCurrency(notifier.totalIncome),
                        color: const Color(0xFF10B981),
                      ),
                      const SizedBox(width: 8),
                      StatCard(
                        label: 'Expenses',
                        value: _formatCurrency(notifier.totalExpenses),
                        color: const Color(0xFFEF4444),
                      ),
                      const SizedBox(width: 8),
                      StatCard(
                        label: 'Profit',
                        value: _formatCurrency(notifier.profit),
                        color: const Color(0xFF8B5CF6),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            // ── Tab toggle ────────────────────────────────────────────────
            SliverToBoxAdapter(
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                child: Container(
                  height: 40,
                  decoration: BoxDecoration(
                    color: const Color(0xFF1C1C1E),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: _tabs.map((tab) {
                      final isActive = _activeTab == tab;
                      return Expanded(
                        child: GestureDetector(
                          onTap: () =>
                              setState(() => _activeTab = tab),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            margin: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              color: isActive
                                  ? const Color(0xFF7C3AED)
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(9),
                            ),
                            child: Center(
                              child: Text(
                                tab,
                                style: TextStyle(
                                  color: isActive
                                      ? Colors.white
                                      : const Color(0xFFA1A1AA),
                                  fontSize: 13,
                                  fontWeight: isActive
                                      ? FontWeight.w600
                                      : FontWeight.w400,
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),
            ),

            const SliverToBoxAdapter(child: SizedBox(height: 6)),

            // ── Ledger list ───────────────────────────────────────────────
            financialsAsync.when(
              loading: () => SliverList(
                delegate: SliverChildBuilderDelegate(
                  (_, __) => const _LedgerSkeleton(),
                  childCount: 5,
                ),
              ),
              error: (err, _) => SliverToBoxAdapter(
                child: _FinancialsErrorCard(
                  message: err.toString(),
                  onRetry: () =>
                      ref.read(financialsProvider.notifier).refresh(),
                ),
              ),
              data: (items) {
                final filtered = _applyTab(items);
                if (filtered.isEmpty) {
                  return const SliverFillRemaining(
                    hasScrollBody: false,
                    child: _FinancialsEmptyState(),
                  );
                }
                return SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => _LedgerTile(item: filtered[i]),
                    childCount: filtered.length,
                  ),
                );
              },
            ),

            const SliverToBoxAdapter(child: SizedBox(height: 100)),
          ],
        ),
      ),
    );
  }
}

// ── Ledger Item Tile ──────────────────────────────────────────────────────────

class _LedgerTile extends StatelessWidget {
  final LedgerItem item;

  const _LedgerTile({required this.item});

  Color get _statusColor {
    switch (item.status) {
      case 'paid':
        return const Color(0xFF10B981);
      case 'pending':
        return const Color(0xFFF59E0B);
      case 'overdue':
        return const Color(0xFFEF4444);
      case 'cancelled':
        return const Color(0xFF52525B);
      default:
        return const Color(0xFF52525B);
    }
  }

  String get _statusLabel {
    switch (item.status) {
      case 'paid':
        return 'Paid';
      case 'pending':
        return 'Pending';
      case 'overdue':
        return 'Overdue';
      case 'cancelled':
        return 'Cancelled';
      default:
        return item.status;
    }
  }

  IconData get _typeIcon {
    return item.type == 'income'
        ? Icons.arrow_downward_rounded
        : Icons.arrow_upward_rounded;
  }

  Color get _typeColor {
    return item.type == 'income'
        ? const Color(0xFF10B981)
        : const Color(0xFFEF4444);
  }

  String _formatAmount(double v) =>
      NumberFormat.currency(symbol: '\$', decimalDigits: 2).format(v);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF1C1C1E),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: const Color(0xFF7C3AED).withOpacity(0.2),
          width: 1,
        ),
      ),
      child: Row(
        children: [
          // Type icon circle
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: _typeColor.withOpacity(0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(_typeIcon, size: 18, color: _typeColor),
          ),
          const SizedBox(width: 12),
          // Description + category
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.description,
                  style: const TextStyle(
                    color: Color(0xFFFFFFFF),
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '${item.category} · ${DateFormat('MMM d').format(item.date)}',
                  style: const TextStyle(
                    color: Color(0xFF71717A),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          // Amount + status badge
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${item.type == 'income' ? '+' : '-'}${_formatAmount(item.amount)}',
                style: TextStyle(
                  color: _typeColor,
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 7, vertical: 2),
                decoration: BoxDecoration(
                  color: _statusColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(
                      color: _statusColor.withOpacity(0.35), width: 1),
                ),
                child: Text(
                  _statusLabel,
                  style: TextStyle(
                    color: _statusColor,
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 300.ms)
        .slideY(begin: 0.04, end: 0, duration: 300.ms);
  }
}

// ── Skeletons / Error / Empty ─────────────────────────────────────────────────

class _SummarySkeletonRow extends StatelessWidget {
  const _SummarySkeletonRow();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: List.generate(
        3,
        (i) => Expanded(
          child: Container(
            height: 80,
            margin: EdgeInsets.only(right: i < 2 ? 8 : 0),
            decoration: BoxDecoration(
              color: const Color(0xFF1C1C1E),
              borderRadius: BorderRadius.circular(14),
            ),
          )
              .animate(onPlay: (c) => c.repeat())
              .shimmer(
                duration: 1200.ms,
                color: const Color(0xFF7C3AED).withOpacity(0.07),
              ),
        ),
      ),
    );
  }
}

class _LedgerSkeleton extends StatelessWidget {
  const _LedgerSkeleton();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
      height: 68,
      decoration: BoxDecoration(
        color: const Color(0xFF1C1C1E),
        borderRadius: BorderRadius.circular(14),
      ),
    )
        .animate(onPlay: (c) => c.repeat())
        .shimmer(
          duration: 1200.ms,
          color: const Color(0xFF7C3AED).withOpacity(0.07),
        );
  }
}

class _FinancialsErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _FinancialsErrorCard(
      {required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: const Color(0xFF1C1C1E),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
            color: const Color(0xFFEF4444).withOpacity(0.4), width: 1),
      ),
      child: Column(
        children: [
          const Icon(Icons.error_outline,
              color: Color(0xFFEF4444), size: 40),
          const SizedBox(height: 12),
          const Text('Failed to load financials',
              style: TextStyle(
                  color: Color(0xFFFFFFFF),
                  fontSize: 16,
                  fontWeight: FontWeight.w600)),
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: onRetry,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF7C3AED),
              foregroundColor: Colors.white,
            ),
            child: const Text('Retry'),
          ),
        ],
      ),
    );
  }
}

class _FinancialsEmptyState extends StatelessWidget {
  const _FinancialsEmptyState();

  @override
  Widget build(BuildContext context) {
    return const Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text('💸', style: TextStyle(fontSize: 52)),
        SizedBox(height: 16),
        Text(
          'No transactions yet',
          style: TextStyle(
              color: Color(0xFFFFFFFF),
              fontSize: 17,
              fontWeight: FontWeight.w600),
        ),
        SizedBox(height: 8),
        Text(
          'Add income or expenses to get started',
          style: TextStyle(color: Color(0xFFA1A1AA), fontSize: 13),
        ),
      ],
    );
  }
}
