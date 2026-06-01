import 'package:supabase_flutter/supabase_flutter.dart';

/// Wraps Supabase authentication operations.
class AuthService {
  AuthService() : _client = Supabase.instance.client;

  final SupabaseClient _client;

  // ── Auth state stream ──────────────────────────────────────────────────

  /// Emits [AuthState] on every auth event (sign-in, sign-out, token refresh…).
  Stream<AuthState> get authStateChanges => _client.auth.onAuthStateChange;

  // ── Getters ────────────────────────────────────────────────────────────

  /// Returns `true` when there is an active, non-expired Supabase session.
  bool get isAuthenticated => _client.auth.currentSession != null;

  /// Returns the current user, or `null` if not signed in.
  User? get currentUser => _client.auth.currentUser;

  /// Returns the current JWT access token, or `null` if not authenticated.
  String? getAccessToken() => _client.auth.currentSession?.accessToken;

  // ── Operations ─────────────────────────────────────────────────────────

  /// Signs in with [email] and [password].
  ///
  /// Throws [AuthException] on invalid credentials or network failures.
  Future<AuthResponse> signInWithEmail(
    String email,
    String password,
  ) async {
    return _client.auth.signInWithPassword(
      email: email,
      password: password,
    );
  }

  /// Signs out the current user and clears the local session.
  Future<void> signOut() async {
    await _client.auth.signOut();
  }

  /// Sends a password-reset e-mail to [email].
  Future<void> resetPassword(String email) async {
    await _client.auth.resetPasswordForEmail(email);
  }
}
