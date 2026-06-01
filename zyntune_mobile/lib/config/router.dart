import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:zyntune_mobile/models/event.dart';
import 'package:zyntune_mobile/screens/ai/zynn_ai_screen.dart';
import 'package:zyntune_mobile/screens/auth/login_screen.dart';
import 'package:zyntune_mobile/screens/crm/crm_screen.dart';
import 'package:zyntune_mobile/screens/dashboard/dashboard_screen.dart';
import 'package:zyntune_mobile/screens/dashboard/event_detail_screen.dart';
import 'package:zyntune_mobile/screens/financials/financials_screen.dart';
import 'package:zyntune_mobile/screens/vendors/vendors_screen.dart';

// ---------------------------------------------------------------------------
// Bottom-nav shell destinations
// ---------------------------------------------------------------------------

const List<_NavDestination> _destinations = [
  _NavDestination(
    icon: Icons.dashboard_outlined,
    activeIcon: Icons.dashboard,
    label: 'Dashboard',
    route: '/dashboard',
  ),
  _NavDestination(
    icon: Icons.auto_awesome_outlined,
    activeIcon: Icons.auto_awesome,
    label: 'AI',
    route: '/ai',
  ),
  _NavDestination(
    icon: Icons.people_outline,
    activeIcon: Icons.people,
    label: 'CRM',
    route: '/crm',
  ),
  _NavDestination(
    icon: Icons.store_outlined,
    activeIcon: Icons.store,
    label: 'Vendors',
    route: '/vendors',
  ),
  _NavDestination(
    icon: Icons.account_balance_wallet_outlined,
    activeIcon: Icons.account_balance_wallet,
    label: 'Financials',
    route: '/financials',
  ),
];

class _NavDestination {
  const _NavDestination({
    required this.icon,
    required this.activeIcon,
    required this.label,
    required this.route,
  });

  final IconData icon;
  final IconData activeIcon;
  final String label;
  final String route;
}

// ---------------------------------------------------------------------------
// Shell scaffold
// ---------------------------------------------------------------------------

class _AppShell extends StatelessWidget {
  const _AppShell({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (int index) {
          navigationShell.goBranch(
            index,
            initialLocation: index == navigationShell.currentIndex,
          );
        },
        destinations: _destinations.map((d) {
          return NavigationDestination(
            icon: Icon(d.icon),
            selectedIcon: Icon(d.activeIcon),
            label: d.label,
          );
        }).toList(),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

/// Returns true if the current Supabase session is valid.
bool _isAuthenticated() {
  final session = Supabase.instance.client.auth.currentSession;
  return session != null;
}

final GoRouter appRouter = GoRouter(
  initialLocation: '/dashboard',
  redirect: (BuildContext context, GoRouterState state) {
    final authenticated = _isAuthenticated();
    final isLoginRoute = state.matchedLocation == '/login';

    if (!authenticated && !isLoginRoute) {
      return '/login';
    }
    if (authenticated && isLoginRoute) {
      return '/dashboard';
    }
    return null;
  },
  refreshListenable: _SupabaseAuthNotifier(),
  routes: [
    // ── Unauthenticated ──────────────────────────────────────────────────
    GoRoute(
      path: '/login',
      builder: (BuildContext context, GoRouterState state) {
        return const LoginScreen();
      },
    ),

    // ── Authenticated shell ──────────────────────────────────────────────
    StatefulShellRoute.indexedStack(
      builder: (
        BuildContext context,
        GoRouterState state,
        StatefulNavigationShell shell,
      ) {
        return _AppShell(navigationShell: shell);
      },
      branches: [
        // Dashboard branch
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/dashboard',
              builder: (BuildContext context, GoRouterState state) {
                return const DashboardScreen();
              },
              routes: [
                GoRoute(
                  path: ':id',
                  builder: (BuildContext context, GoRouterState state) {
                    final id = state.pathParameters['id']!;
                    final extra = state.extra;
                    return EventDetailScreen(
                      id: id,
                      event: extra is Event ? extra : null,
                    );
                  },
                ),
              ],
            ),
          ],
        ),

        // AI branch
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/ai',
              builder: (BuildContext context, GoRouterState state) {
                return const ZynnAIScreen();
              },
            ),
          ],
        ),

        // CRM branch
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/crm',
              builder: (BuildContext context, GoRouterState state) {
                return const CrmScreen();
              },
            ),
          ],
        ),

        // Vendors branch
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/vendors',
              builder: (BuildContext context, GoRouterState state) {
                return const VendorsScreen();
              },
            ),
          ],
        ),

        // Financials branch
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/financials',
              builder: (BuildContext context, GoRouterState state) {
                return const FinancialsScreen();
              },
            ),
          ],
        ),
      ],
    ),
  ],
);

// ---------------------------------------------------------------------------
// Auth state notifier (drives router refresh on login/logout)
// ---------------------------------------------------------------------------

class _SupabaseAuthNotifier extends ChangeNotifier {
  _SupabaseAuthNotifier() {
    _subscription = Supabase.instance.client.auth.onAuthStateChange.listen(
      (_) => notifyListeners(),
    );
  }

  late final Object _subscription;

  @override
  void dispose() {
    // Stream subscriptions from Supabase are managed by the client lifetime;
    // we cast and cancel safely.
    (_subscription as dynamic).cancel();
    super.dispose();
  }
}
