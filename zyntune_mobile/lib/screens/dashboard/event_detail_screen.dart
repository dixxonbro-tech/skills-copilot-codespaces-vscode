import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../models/event.dart';
import '../../widgets/pipeline_badge.dart';

class EventDetailScreen extends StatelessWidget {
  final String id;
  final Event? event;

  const EventDetailScreen({super.key, required this.id, this.event});

  String _formatBudget(double v) =>
      NumberFormat.currency(symbol: '\$', decimalDigits: 0).format(v);

  Future<void> _launchPhone(String phone) async {
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _launchEmail(String email) async {
    final uri = Uri(scheme: 'mailto', path: email);
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    if (event == null) {
      return Scaffold(
        backgroundColor: const Color(0xFF000000),
        appBar: AppBar(backgroundColor: const Color(0xFF000000)),
        body: Center(
          child: Text(
            'Event not found',
            style: const TextStyle(color: Color(0xFFA1A1AA)),
          ),
        ),
      );
    }

    final e = event!;

    return Scaffold(
      backgroundColor: const Color(0xFF000000),
      body: CustomScrollView(
        slivers: [
          // ── SliverAppBar ───────────────────────────────────────────────
          SliverAppBar(
            expandedHeight: 160,
            pinned: true,
            backgroundColor: const Color(0xFF000000),
            surfaceTintColor: Colors.transparent,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back_ios_new,
                  color: Color(0xFF8B5CF6), size: 20),
              onPressed: () => context.pop(),
            ),
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      e.stageColor.withOpacity(0.15),
                      const Color(0xFF000000),
                    ],
                  ),
                ),
                padding: const EdgeInsets.fromLTRB(20, 80, 20, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    PipelineBadge(stage: e.pipelineStage),
                    const SizedBox(height: 8),
                    Text(
                      e.name,
                      style: const TextStyle(
                        color: Color(0xFFFFFFFF),
                        fontSize: 24,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // ── Sections ───────────────────────────────────────────────────
          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // 📋 Details
                _SectionCard(
                  icon: '📋',
                  title: 'Details',
                  children: [
                    if (e.date != null)
                      _DetailRow(
                          label: 'Date',
                          value: DateFormat('EEE, MMM d, yyyy')
                              .format(e.date!)),
                    if (e.time != null && e.time!.isNotEmpty)
                      _DetailRow(label: 'Time', value: e.time!),
                    if (e.location != null && e.location!.isNotEmpty)
                      _DetailRow(label: 'Location', value: e.location!),
                    _DetailRow(
                        label: 'Guest Count',
                        value: '${e.guestCount} guests'),
                    _DetailRow(label: 'Type', value: e.eventType),
                  ],
                ).animate().fadeIn(duration: 350.ms).slideY(begin: 0.06, end: 0),

                const SizedBox(height: 12),

                // 👤 Client
                _SectionCard(
                  icon: '👤',
                  title: 'Client',
                  children: [
                    if (e.clientName != null && e.clientName!.isNotEmpty)
                      _DetailRow(label: 'Name', value: e.clientName!),
                    if (e.clientEmail != null && e.clientEmail!.isNotEmpty)
                      _TappableRow(
                        label: 'Email',
                        value: e.clientEmail!,
                        icon: Icons.email_outlined,
                        onTap: () => _launchEmail(e.clientEmail!),
                      ),
                    if (e.clientPhone != null && e.clientPhone!.isNotEmpty)
                      _TappableRow(
                        label: 'Phone',
                        value: e.clientPhone!,
                        icon: Icons.phone_outlined,
                        onTap: () => _launchPhone(e.clientPhone!),
                      ),
                    if (e.clientName == null &&
                        e.clientEmail == null &&
                        e.clientPhone == null)
                      const _DetailRow(
                          label: 'Info', value: 'No client info added'),
                  ],
                )
                    .animate(delay: 80.ms)
                    .fadeIn(duration: 350.ms)
                    .slideY(begin: 0.06, end: 0),

                const SizedBox(height: 12),

                // 💰 Budget
                _SectionCard(
                  icon: '💰',
                  title: 'Budget',
                  children: [
                    _DetailRow(
                        label: 'Total Budget',
                        value: _formatBudget(e.budget)),
                    _DetailRow(
                        label: 'Deposit',
                        value: _formatBudget(e.depositAmount)),
                    _DepositStatusRow(status: e.depositStatus),
                  ],
                )
                    .animate(delay: 160.ms)
                    .fadeIn(duration: 350.ms)
                    .slideY(begin: 0.06, end: 0),

                const SizedBox(height: 12),

                // ✅ Quick Actions
                _SectionCard(
                  icon: '✅',
                  title: 'Quick Actions',
                  children: [
                    const SizedBox(height: 4),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: () {
                          context.push('/ai', extra: {'event': e.toJson()});
                        },
                        icon: const Icon(Icons.auto_awesome, size: 18),
                        label: const Text('Ask Zynn AI'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF7C3AED),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                  ],
                )
                    .animate(delay: 240.ms)
                    .fadeIn(duration: 350.ms)
                    .slideY(begin: 0.06, end: 0),

                const SizedBox(height: 40),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Section Card ──────────────────────────────────────────────────────────────

class _SectionCard extends StatelessWidget {
  final String icon;
  final String title;
  final List<Widget> children;

  const _SectionCard({
    required this.icon,
    required this.title,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFF1C1C1E),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: const Color(0xFF7C3AED).withOpacity(0.35),
          width: 1,
        ),
      ),
      child: Theme(
        data: Theme.of(context).copyWith(
          dividerColor: Colors.transparent,
        ),
        child: ExpansionTile(
          initiallyExpanded: true,
          tilePadding:
              const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          childrenPadding:
              const EdgeInsets.fromLTRB(16, 0, 16, 16),
          title: Row(
            children: [
              Text(icon, style: const TextStyle(fontSize: 16)),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  color: Color(0xFFFFFFFF),
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          iconColor: const Color(0xFF8B5CF6),
          collapsedIconColor: const Color(0xFF52525B),
          children: children,
        ),
      ),
    );
  }
}

// ── Detail Row ────────────────────────────────────────────────────────────────

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;

  const _DetailRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(
              label,
              style: const TextStyle(
                color: Color(0xFFA1A1AA),
                fontSize: 13,
                fontWeight: FontWeight.w400,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                color: Color(0xFFFFFFFF),
                fontSize: 13,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Tappable Row (email/phone) ────────────────────────────────────────────────

class _TappableRow extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  const _TappableRow({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          SizedBox(
            width: 110,
            child: Text(
              label,
              style: const TextStyle(
                color: Color(0xFFA1A1AA),
                fontSize: 13,
              ),
            ),
          ),
          Expanded(
            child: GestureDetector(
              onTap: onTap,
              child: Text(
                value,
                style: const TextStyle(
                  color: Color(0xFF8B5CF6),
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  decoration: TextDecoration.underline,
                  decorationColor: Color(0xFF8B5CF6),
                ),
              ),
            ),
          ),
          GestureDetector(
            onTap: onTap,
            child: Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: const Color(0xFF7C3AED).withOpacity(0.15),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, size: 16, color: const Color(0xFF8B5CF6)),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Deposit Status Row ────────────────────────────────────────────────────────

class _DepositStatusRow extends StatelessWidget {
  final String status;

  const _DepositStatusRow({required this.status});

  Color get _color {
    switch (status) {
      case 'confirmed':
        return const Color(0xFF10B981);
      case 'failed':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }

  String get _label {
    switch (status) {
      case 'confirmed':
        return 'Confirmed';
      case 'failed':
        return 'Failed';
      default:
        return 'Pending';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          const SizedBox(
            width: 110,
            child: Text(
              'Deposit Status',
              style: TextStyle(color: Color(0xFFA1A1AA), fontSize: 13),
            ),
          ),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
            decoration: BoxDecoration(
              color: _color.withOpacity(0.15),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _color.withOpacity(0.4), width: 1),
            ),
            child: Text(
              _label,
              style: TextStyle(
                color: _color,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
