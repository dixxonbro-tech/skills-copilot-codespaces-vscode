import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import '../../models/crm_contact.dart';
import '../../providers/crm_provider.dart';

const _stages = [
  'new',
  'contacted',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
];

const _stageLabels = {
  'new': 'New',
  'contacted': 'Contacted',
  'qualified': 'Qualified',
  'proposal': 'Proposal',
  'negotiation': 'Negotiation',
  'won': 'Won',
  'lost': 'Lost',
};

class CrmScreen extends ConsumerStatefulWidget {
  const CrmScreen({super.key});

  @override
  ConsumerState<CrmScreen> createState() => _CrmScreenState();
}

class _CrmScreenState extends ConsumerState<CrmScreen> {
  String _activeStage = 'new';

  @override
  Widget build(BuildContext context) {
    final contactsAsync = ref.watch(crmProvider);

    return Scaffold(
      backgroundColor: const Color(0xFF000000),
      body: RefreshIndicator(
        color: const Color(0xFF7C3AED),
        backgroundColor: const Color(0xFF1C1C1E),
        onRefresh: () => ref.read(crmProvider.notifier).refresh(),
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
                        'CRM',
                        style: TextStyle(
                          color: Color(0xFFFFFFFF),
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ).animate().fadeIn(duration: 400.ms),
                      const Text(
                        'Pipeline & Contacts',
                        style: TextStyle(
                          color: Color(0xFFA1A1AA),
                          fontSize: 13,
                        ),
                      ).animate().fadeIn(delay: 80.ms, duration: 400.ms),
                    ],
                  ),
                ),
              ),
            ),

            // ── Stage selector (horizontal scroll) ───────────────────────
            SliverToBoxAdapter(
              child: SizedBox(
                height: 44,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: _stages.length,
                  itemBuilder: (context, i) {
                    final stage = _stages[i];
                    final isActive = _activeStage == stage;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: GestureDetector(
                        onTap: () =>
                            setState(() => _activeStage = stage),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(
                            color: isActive
                                ? const Color(0xFF7C3AED)
                                : const Color(0xFF1C1C1E),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: isActive
                                  ? const Color(0xFF7C3AED)
                                  : const Color(0xFF2C2C2E),
                              width: 1,
                            ),
                          ),
                          child: Text(
                            _stageLabels[stage] ?? stage,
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
                    );
                  },
                ),
              ),
            ),

            const SliverToBoxAdapter(child: SizedBox(height: 12)),

            // ── Contact list ──────────────────────────────────────────────
            contactsAsync.when(
              loading: () => SliverList(
                delegate: SliverChildBuilderDelegate(
                  (_, __) => const _ContactSkeleton(),
                  childCount: 4,
                ),
              ),
              error: (err, _) => SliverToBoxAdapter(
                child: _CrmErrorCard(
                  message: err.toString(),
                  onRetry: () =>
                      ref.read(crmProvider.notifier).refresh(),
                ),
              ),
              data: (contacts) {
                final filtered = contacts
                    .where((c) => c.stage == _activeStage)
                    .toList();
                if (filtered.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _CrmEmptyState(stage: _activeStage),
                  );
                }
                return SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => _ContactCard(contact: filtered[i]),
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

// ── Contact Card ──────────────────────────────────────────────────────────────

class _ContactCard extends StatelessWidget {
  final CrmContact contact;

  const _ContactCard({required this.contact});

  String _formatBudget(double v) =>
      NumberFormat.compactCurrency(symbol: '\$').format(v);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFF1C1C1E),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: const Color(0xFF7C3AED).withOpacity(0.3),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  contact.name,
                  style: const TextStyle(
                    color: Color(0xFFFFFFFF),
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              // Score badge
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFF7C3AED).withOpacity(0.15),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: const Color(0xFF7C3AED).withOpacity(0.4),
                    width: 1,
                  ),
                ),
                child: Text(
                  '${contact.score}',
                  style: const TextStyle(
                    color: Color(0xFF8B5CF6),
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          if (contact.email != null && contact.email!.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                contact.email!,
                style: const TextStyle(
                  color: Color(0xFFA1A1AA),
                  fontSize: 12,
                ),
              ),
            ),
          if (contact.company != null && contact.company!.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text(
                contact.company!,
                style: const TextStyle(
                  color: Color(0xFF52525B),
                  fontSize: 12,
                ),
              ),
            ),
          const SizedBox(height: 10),
          Row(
            children: [
              _TypeBadge(type: contact.type),
              if (contact.estimatedBudget != null) ...[
                const SizedBox(width: 8),
                _InfoTag(
                  label: _formatBudget(contact.estimatedBudget!),
                  color: const Color(0xFF10B981),
                ),
              ],
            ],
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 300.ms)
        .slideX(begin: -0.04, end: 0, duration: 300.ms);
  }
}

class _TypeBadge extends StatelessWidget {
  final String type;

  const _TypeBadge({required this.type});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: const Color(0xFF2C2C2E),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        type.replaceAll('_', ' '),
        style: const TextStyle(
          color: Color(0xFFA1A1AA),
          fontSize: 11,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }
}

class _InfoTag extends StatelessWidget {
  final String label;
  final Color color;

  const _InfoTag({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

class _ContactSkeleton extends StatelessWidget {
  const _ContactSkeleton();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      height: 90,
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

// ── Error & Empty ─────────────────────────────────────────────────────────────

class _CrmErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _CrmErrorCard({required this.message, required this.onRetry});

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
          const Text(
            'Failed to load contacts',
            style: TextStyle(
                color: Color(0xFFFFFFFF),
                fontSize: 16,
                fontWeight: FontWeight.w600),
          ),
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

class _CrmEmptyState extends StatelessWidget {
  final String stage;

  const _CrmEmptyState({required this.stage});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Text('👥', style: TextStyle(fontSize: 52)),
        const SizedBox(height: 16),
        Text(
          'No contacts in ${_stageLabels[stage] ?? stage}',
          style: const TextStyle(
              color: Color(0xFFFFFFFF),
              fontSize: 17,
              fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        const Text(
          'Move contacts here from other stages',
          style: TextStyle(color: Color(0xFFA1A1AA), fontSize: 13),
        ),
      ],
    );
  }
}
