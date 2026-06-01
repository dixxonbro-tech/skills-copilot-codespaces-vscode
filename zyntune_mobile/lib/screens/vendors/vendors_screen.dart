import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../models/vendor.dart';
import '../../providers/vendors_provider.dart';

const _categories = [
  'All',
  'Catering',
  'Music',
  'Photography',
  'Venue',
  'Florals',
  'AV',
  'Other',
];

class VendorsScreen extends ConsumerStatefulWidget {
  const VendorsScreen({super.key});

  @override
  ConsumerState<VendorsScreen> createState() => _VendorsScreenState();
}

class _VendorsScreenState extends ConsumerState<VendorsScreen> {
  String _searchQuery = '';
  String _selectedCategory = 'All';
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<Vendor> _applyFilters(List<Vendor> vendors) {
    return vendors.where((v) {
      final matchesSearch = _searchQuery.isEmpty ||
          v.name.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          (v.category?.toLowerCase().contains(_searchQuery.toLowerCase()) ??
              false);
      final matchesCategory = _selectedCategory == 'All' ||
          (v.category?.toLowerCase() ==
              _selectedCategory.toLowerCase());
      return matchesSearch && matchesCategory;
    }).toList();
  }

  void _showVendorSheet(BuildContext context, Vendor vendor) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _VendorDetailSheet(vendor: vendor),
    );
  }

  @override
  Widget build(BuildContext context) {
    final vendorsAsync = ref.watch(vendorsProvider);

    return Scaffold(
      backgroundColor: const Color(0xFF000000),
      body: RefreshIndicator(
        color: const Color(0xFF7C3AED),
        backgroundColor: const Color(0xFF1C1C1E),
        onRefresh: () => ref.read(vendorsProvider.notifier).refresh(),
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
                        'Vendors',
                        style: TextStyle(
                          color: Color(0xFFFFFFFF),
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ).animate().fadeIn(duration: 400.ms),
                      const Text(
                        'Manage your vendor network',
                        style: TextStyle(
                            color: Color(0xFFA1A1AA), fontSize: 13),
                      ).animate().fadeIn(delay: 80.ms, duration: 400.ms),
                    ],
                  ),
                ),
              ),
            ),

            // ── Search bar ────────────────────────────────────────────────
            SliverToBoxAdapter(
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: TextField(
                  controller: _searchCtrl,
                  style: const TextStyle(
                      color: Color(0xFFFFFFFF), fontSize: 14),
                  onChanged: (v) => setState(() => _searchQuery = v),
                  decoration: InputDecoration(
                    hintText: 'Search vendors...',
                    hintStyle:
                        const TextStyle(color: Color(0xFF52525B)),
                    prefixIcon: const Icon(Icons.search,
                        color: Color(0xFF52525B), size: 20),
                    suffixIcon: _searchQuery.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close,
                                color: Color(0xFF52525B), size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() => _searchQuery = '');
                            },
                          )
                        : null,
                    filled: true,
                    fillColor: const Color(0xFF1C1C1E),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide.none,
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(
                          color: Color(0xFF7C3AED), width: 1.5),
                    ),
                  ),
                ),
              ),
            ),

            // ── Category filter chips ─────────────────────────────────────
            SliverToBoxAdapter(
              child: SizedBox(
                height: 42,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: _categories.length,
                  itemBuilder: (context, i) {
                    final cat = _categories[i];
                    final isSelected = _selectedCategory == cat;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: GestureDetector(
                        onTap: () =>
                            setState(() => _selectedCategory = cat),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 7),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? const Color(0xFF7C3AED)
                                : const Color(0xFF1C1C1E),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: isSelected
                                  ? const Color(0xFF7C3AED)
                                  : const Color(0xFF2C2C2E),
                              width: 1,
                            ),
                          ),
                          child: Text(
                            cat,
                            style: TextStyle(
                              color: isSelected
                                  ? Colors.white
                                  : const Color(0xFFA1A1AA),
                              fontSize: 12,
                              fontWeight: isSelected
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

            const SliverToBoxAdapter(child: SizedBox(height: 10)),

            // ── Vendor list ───────────────────────────────────────────────
            vendorsAsync.when(
              loading: () => SliverList(
                delegate: SliverChildBuilderDelegate(
                  (_, __) => const _VendorSkeleton(),
                  childCount: 4,
                ),
              ),
              error: (err, _) => SliverToBoxAdapter(
                child: _VendorErrorCard(
                  message: err.toString(),
                  onRetry: () =>
                      ref.read(vendorsProvider.notifier).refresh(),
                ),
              ),
              data: (vendors) {
                final filtered = _applyFilters(vendors);
                if (filtered.isEmpty) {
                  return const SliverFillRemaining(
                    hasScrollBody: false,
                    child: _VendorEmptyState(),
                  );
                }
                return SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => _VendorCard(
                      vendor: filtered[i],
                      onTap: () =>
                          _showVendorSheet(context, filtered[i]),
                    ),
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

// ── Vendor Card ───────────────────────────────────────────────────────────────

class _VendorCard extends StatelessWidget {
  final Vendor vendor;
  final VoidCallback onTap;

  const _VendorCard({required this.vendor, required this.onTap});

  Color get _statusColor {
    switch (vendor.status) {
      case 'active':
        return const Color(0xFF10B981);
      case 'inactive':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }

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
    return GestureDetector(
      onTap: onTap,
      child: Container(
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
                // Status dot
                Container(
                  width: 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: _statusColor,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    vendor.name,
                    style: const TextStyle(
                      color: Color(0xFFFFFFFF),
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                if (vendor.category != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0xFF2C2C2E),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      vendor.category!,
                      style: const TextStyle(
                        color: Color(0xFFA1A1AA),
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
              ],
            ),
            // Rating stars
            if (vendor.rating != null) ...[
              const SizedBox(height: 6),
              _StarRating(rating: vendor.rating!),
            ],
            const SizedBox(height: 10),
            // Action icons
            Row(
              children: [
                if (vendor.email != null && vendor.email!.isNotEmpty)
                  _ActionIcon(
                    icon: Icons.email_outlined,
                    onTap: () => _launchEmail(vendor.email!),
                  ),
                if (vendor.phone != null && vendor.phone!.isNotEmpty) ...[
                  const SizedBox(width: 8),
                  _ActionIcon(
                    icon: Icons.phone_outlined,
                    onTap: () => _launchPhone(vendor.phone!),
                  ),
                ],
                const Spacer(),
                const Icon(Icons.chevron_right,
                    color: Color(0xFF52525B), size: 18),
              ],
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 300.ms)
        .slideY(begin: 0.05, end: 0, duration: 300.ms);
  }
}

class _StarRating extends StatelessWidget {
  final double rating;

  const _StarRating({required this.rating});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: List.generate(5, (i) {
        final filled = i < rating.floor();
        final half = !filled && i < rating;
        return Icon(
          half ? Icons.star_half : (filled ? Icons.star : Icons.star_border),
          size: 14,
          color: half || filled
              ? const Color(0xFFF59E0B)
              : const Color(0xFF52525B),
        );
      }),
    );
  }
}

class _ActionIcon extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;

  const _ActionIcon({required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(7),
        decoration: BoxDecoration(
          color: const Color(0xFF7C3AED).withOpacity(0.12),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 16, color: const Color(0xFF8B5CF6)),
      ),
    );
  }
}

// ── Vendor Detail Bottom Sheet ────────────────────────────────────────────────

class _VendorDetailSheet extends StatelessWidget {
  final Vendor vendor;

  const _VendorDetailSheet({required this.vendor});

  Color get _statusColor {
    switch (vendor.status) {
      case 'active':
        return const Color(0xFF10B981);
      case 'inactive':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFFF59E0B);
    }
  }

  Future<void> _launchPhone(String phone) async {
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _launchEmail(String email) async {
    final uri = Uri(scheme: 'mailto', path: email);
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _launchUrl(String url) async {
    final uri = Uri.tryParse(url);
    if (uri != null && await canLaunchUrl(uri)) await launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 40),
      decoration: const BoxDecoration(
        color: Color(0xFF1C1C1E),
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 36,
              height: 4,
              margin: const EdgeInsets.only(bottom: 20),
              decoration: BoxDecoration(
                color: const Color(0xFF52525B),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          Row(
            children: [
              Expanded(
                child: Text(
                  vendor.name,
                  style: const TextStyle(
                    color: Color(0xFFFFFFFF),
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: _statusColor.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                      color: _statusColor.withOpacity(0.4), width: 1),
                ),
                child: Text(
                  vendor.status,
                  style: TextStyle(
                      color: _statusColor,
                      fontSize: 12,
                      fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
          if (vendor.category != null) ...[
            const SizedBox(height: 4),
            Text(vendor.category!,
                style: const TextStyle(
                    color: Color(0xFFA1A1AA), fontSize: 13)),
          ],
          if (vendor.rating != null) ...[
            const SizedBox(height: 8),
            _StarRating(rating: vendor.rating!),
          ],
          const SizedBox(height: 20),
          const Divider(color: Color(0xFF2C2C2E), height: 1),
          const SizedBox(height: 16),
          if (vendor.email != null && vendor.email!.isNotEmpty)
            _SheetActionRow(
              icon: Icons.email_outlined,
              label: vendor.email!,
              onTap: () => _launchEmail(vendor.email!),
            ),
          if (vendor.phone != null && vendor.phone!.isNotEmpty)
            _SheetActionRow(
              icon: Icons.phone_outlined,
              label: vendor.phone!,
              onTap: () => _launchPhone(vendor.phone!),
            ),
          if (vendor.website != null && vendor.website!.isNotEmpty)
            _SheetActionRow(
              icon: Icons.language_outlined,
              label: vendor.website!,
              onTap: () => _launchUrl(vendor.website!),
            ),
          if (vendor.notes != null && vendor.notes!.isNotEmpty) ...[
            const SizedBox(height: 12),
            const Text(
              'Notes',
              style: TextStyle(
                  color: Color(0xFFA1A1AA),
                  fontSize: 12,
                  fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 4),
            Text(
              vendor.notes!,
              style: const TextStyle(
                  color: Color(0xFFFFFFFF), fontSize: 13),
            ),
          ],
        ],
      ),
    );
  }
}

class _SheetActionRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _SheetActionRow({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: const Color(0xFF7C3AED).withOpacity(0.12),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, size: 16, color: const Color(0xFF8B5CF6)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: const TextStyle(
                  color: Color(0xFF8B5CF6),
                  fontSize: 13,
                  decoration: TextDecoration.underline,
                  decorationColor: Color(0xFF8B5CF6),
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Skeleton / Error / Empty ──────────────────────────────────────────────────

class _VendorSkeleton extends StatelessWidget {
  const _VendorSkeleton();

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

class _VendorErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _VendorErrorCard(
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
          const Text('Failed to load vendors',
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

class _VendorEmptyState extends StatelessWidget {
  const _VendorEmptyState();

  @override
  Widget build(BuildContext context) {
    return const Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text('🏪', style: TextStyle(fontSize: 52)),
        SizedBox(height: 16),
        Text(
          'No vendors found',
          style: TextStyle(
              color: Color(0xFFFFFFFF),
              fontSize: 17,
              fontWeight: FontWeight.w600),
        ),
        SizedBox(height: 8),
        Text(
          'Try adjusting your search or filters',
          style: TextStyle(color: Color(0xFFA1A1AA), fontSize: 13),
        ),
      ],
    );
  }
}
