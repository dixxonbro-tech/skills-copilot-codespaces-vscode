import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:zyntune_mobile/config/constants.dart';
import 'package:zyntune_mobile/config/router.dart';
import 'package:zyntune_mobile/config/theme.dart';
import 'package:zyntune_mobile/models/chat_message.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // ── Hive ──────────────────────────────────────────────────────────────────
  await Hive.initFlutter();

  // Register generated Hive type adapters.
  if (!Hive.isAdapterRegistered(0)) {
    Hive.registerAdapter(ChatMessageAdapter());
  }

  // ── Supabase ─────────────────────────────────────────────────────────────
  await Supabase.initialize(
    url: kSupabaseUrl,
    anonKey: kSupabaseAnonKey,
  );

  // ── Google Fonts ─────────────────────────────────────────────────────────
  // Disable HTTP fetching; use bundled Inter font (avoids network on startup).
  GoogleFonts.config.allowRuntimeFetching = false;

  runApp(const ProviderScope(child: ZyntuneApp()));
}

class ZyntuneApp extends StatelessWidget {
  const ZyntuneApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Zyntune',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.dark,
      routerConfig: appRouter,
    );
  }
}
