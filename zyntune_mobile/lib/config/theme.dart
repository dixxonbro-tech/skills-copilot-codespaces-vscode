import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

// ---------------------------------------------------------------------------
// Design token colours
// ---------------------------------------------------------------------------

const Color kColorBackground = Color(0xFF000000);
const Color kColorSurface = Color(0xFF1C1C1E);
const Color kColorSurfaceElevated = Color(0xFF2C2C2E);
const Color kColorAccent = Color(0xFF7C3AED);
const Color kColorAccentBright = Color(0xFF8B5CF6);
const Color kColorTextPrimary = Color(0xFFFFFFFF);
const Color kColorTextSecondary = Color(0xFFA1A1AA);
const Color kColorTextMuted = Color(0xFF52525B);
const Color kColorSuccess = Color(0xFF10B981);
const Color kColorWarning = Color(0xFFF59E0B);
const Color kColorError = Color(0xFFEF4444);

// ---------------------------------------------------------------------------
// Theme extension — ZynTheme
// ---------------------------------------------------------------------------

/// Exposes all Zyntune design tokens via [Theme.of(context).extension<ZynTheme>()].
class ZynTheme extends ThemeExtension<ZynTheme> {
  const ZynTheme({
    required this.background,
    required this.surface,
    required this.surfaceElevated,
    required this.accent,
    required this.accentBright,
    required this.textPrimary,
    required this.textSecondary,
    required this.textMuted,
    required this.success,
    required this.warning,
    required this.error,
  });

  final Color background;
  final Color surface;
  final Color surfaceElevated;
  final Color accent;
  final Color accentBright;
  final Color textPrimary;
  final Color textSecondary;
  final Color textMuted;
  final Color success;
  final Color warning;
  final Color error;

  /// The canonical Zyntune token set.
  static const ZynTheme dark = ZynTheme(
    background: kColorBackground,
    surface: kColorSurface,
    surfaceElevated: kColorSurfaceElevated,
    accent: kColorAccent,
    accentBright: kColorAccentBright,
    textPrimary: kColorTextPrimary,
    textSecondary: kColorTextSecondary,
    textMuted: kColorTextMuted,
    success: kColorSuccess,
    warning: kColorWarning,
    error: kColorError,
  );

  @override
  ZynTheme copyWith({
    Color? background,
    Color? surface,
    Color? surfaceElevated,
    Color? accent,
    Color? accentBright,
    Color? textPrimary,
    Color? textSecondary,
    Color? textMuted,
    Color? success,
    Color? warning,
    Color? error,
  }) {
    return ZynTheme(
      background: background ?? this.background,
      surface: surface ?? this.surface,
      surfaceElevated: surfaceElevated ?? this.surfaceElevated,
      accent: accent ?? this.accent,
      accentBright: accentBright ?? this.accentBright,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      textMuted: textMuted ?? this.textMuted,
      success: success ?? this.success,
      warning: warning ?? this.warning,
      error: error ?? this.error,
    );
  }

  @override
  ZynTheme lerp(ZynTheme? other, double t) {
    if (other == null) return this;
    return ZynTheme(
      background: Color.lerp(background, other.background, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surfaceElevated: Color.lerp(surfaceElevated, other.surfaceElevated, t)!,
      accent: Color.lerp(accent, other.accent, t)!,
      accentBright: Color.lerp(accentBright, other.accentBright, t)!,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      textMuted: Color.lerp(textMuted, other.textMuted, t)!,
      success: Color.lerp(success, other.success, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      error: Color.lerp(error, other.error, t)!,
    );
  }
}

// ---------------------------------------------------------------------------
// AppTheme builder
// ---------------------------------------------------------------------------

abstract final class AppTheme {
  AppTheme._();

  static ThemeData get dark => _buildDark();

  static ThemeData _buildDark() {
    final base = ThemeData.dark(useMaterial3: true);
    final inter = GoogleFonts.interTextTheme(base.textTheme);

    return base.copyWith(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: kColorBackground,

      // ── Colour scheme ──────────────────────────────────────────────────
      colorScheme: const ColorScheme.dark(
        primary: kColorAccent,
        onPrimary: kColorTextPrimary,
        secondary: kColorAccentBright,
        onSecondary: kColorTextPrimary,
        surface: kColorSurface,
        onSurface: kColorTextPrimary,
        error: kColorError,
        onError: kColorTextPrimary,
      ),

      // ── Typography ─────────────────────────────────────────────────────
      textTheme: inter.copyWith(
        displayLarge: inter.displayLarge?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w700,
        ),
        displayMedium: inter.displayMedium?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w700,
        ),
        displaySmall: inter.displaySmall?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w600,
        ),
        headlineLarge: inter.headlineLarge?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w700,
        ),
        headlineMedium: inter.headlineMedium?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w600,
        ),
        headlineSmall: inter.headlineSmall?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w600,
        ),
        titleLarge: inter.titleLarge?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w600,
        ),
        titleMedium: inter.titleMedium?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w500,
        ),
        titleSmall: inter.titleSmall?.copyWith(
          color: kColorTextSecondary,
          fontWeight: FontWeight.w500,
        ),
        bodyLarge: inter.bodyLarge?.copyWith(color: kColorTextPrimary),
        bodyMedium: inter.bodyMedium?.copyWith(color: kColorTextSecondary),
        bodySmall: inter.bodySmall?.copyWith(color: kColorTextMuted),
        labelLarge: inter.labelLarge?.copyWith(
          color: kColorTextPrimary,
          fontWeight: FontWeight.w600,
        ),
        labelMedium: inter.labelMedium?.copyWith(color: kColorTextSecondary),
        labelSmall: inter.labelSmall?.copyWith(color: kColorTextMuted),
      ),

      // ── AppBar ─────────────────────────────────────────────────────────
      appBarTheme: AppBarTheme(
        backgroundColor: kColorBackground,
        foregroundColor: kColorTextPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: GoogleFonts.inter(
          color: kColorTextPrimary,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
      ),

      // ── Card ───────────────────────────────────────────────────────────
      cardTheme: CardTheme(
        color: kColorSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(
            color: kColorAccent.withOpacity(0.2),
          ),
        ),
        margin: EdgeInsets.zero,
      ),

      // ── Input fields ───────────────────────────────────────────────────
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: kColorSurface,
        hintStyle: GoogleFonts.inter(
          color: kColorTextMuted,
          fontSize: 14,
        ),
        labelStyle: GoogleFonts.inter(color: kColorTextSecondary),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: kColorSurfaceElevated),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: kColorSurfaceElevated),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: kColorAccent, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: kColorError),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: kColorError, width: 1.5),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
      ),

      // ── Elevated button ────────────────────────────────────────────────
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith<Color>((states) {
            if (states.contains(WidgetState.disabled)) {
              return kColorTextMuted;
            }
            return kColorAccent;
          }),
          foregroundColor: WidgetStateProperty.all(kColorTextPrimary),
          overlayColor: WidgetStateProperty.all(
            kColorAccentBright.withOpacity(0.2),
          ),
          elevation: WidgetStateProperty.all(0),
          shape: WidgetStateProperty.all(
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          padding: WidgetStateProperty.all(
            const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          ),
          textStyle: WidgetStateProperty.all(
            GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15),
          ),
          minimumSize: WidgetStateProperty.all(
            const Size(double.infinity, 50),
          ),
        ),
      ),

      // ── Text button ────────────────────────────────────────────────────
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: kColorAccentBright,
          textStyle: GoogleFonts.inter(fontWeight: FontWeight.w500),
        ),
      ),

      // ── Bottom nav bar ─────────────────────────────────────────────────
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: kColorBackground,
        selectedItemColor: kColorAccent,
        unselectedItemColor: kColorTextMuted,
        type: BottomNavigationBarType.fixed,
        elevation: 0,
        selectedLabelStyle: TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
        unselectedLabelStyle: TextStyle(fontSize: 11),
      ),

      // ── Navigation bar (Material 3) ─────────────────────────────────────
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: kColorBackground,
        indicatorColor: kColorAccent.withOpacity(0.2),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: kColorAccent);
          }
          return const IconThemeData(color: kColorTextMuted);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return GoogleFonts.inter(
              color: kColorAccent,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            );
          }
          return GoogleFonts.inter(color: kColorTextMuted, fontSize: 11);
        }),
      ),

      // ── Divider ────────────────────────────────────────────────────────
      dividerTheme: const DividerThemeData(
        color: kColorSurfaceElevated,
        thickness: 1,
        space: 1,
      ),

      // ── Dialog ─────────────────────────────────────────────────────────
      dialogTheme: const DialogTheme(
        backgroundColor: kColorSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(20)),
        ),
      ),

      // ── Snack bar ──────────────────────────────────────────────────────
      snackBarTheme: SnackBarThemeData(
        backgroundColor: kColorSurfaceElevated,
        contentTextStyle: GoogleFonts.inter(color: kColorTextPrimary),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        behavior: SnackBarBehavior.floating,
      ),

      // ── Chip ───────────────────────────────────────────────────────────
      chipTheme: ChipThemeData(
        backgroundColor: kColorSurface,
        selectedColor: kColorAccent.withOpacity(0.2),
        labelStyle: GoogleFonts.inter(color: kColorTextSecondary, fontSize: 12),
        side: const BorderSide(color: kColorSurfaceElevated),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      ),

      // ── Icon ───────────────────────────────────────────────────────────
      iconTheme: const IconThemeData(color: kColorTextSecondary, size: 22),

      // ── Progress indicator ─────────────────────────────────────────────
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: kColorAccent,
      ),

      // ── Theme extension ────────────────────────────────────────────────
      extensions: const <ThemeExtension<dynamic>>[ZynTheme.dark],
    );
  }
}
