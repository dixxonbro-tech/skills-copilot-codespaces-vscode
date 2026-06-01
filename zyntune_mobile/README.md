# Zyntune Mobile

Cross-platform iOS & Android app for [zyntune.site](https://zyntune.site) — built with Flutter.

## Setup

### Prerequisites
- Flutter 3.22.x or later
- Dart 3.3.x or later
- Xcode 15+ (iOS)
- Android Studio / SDK (Android)

### Environment Variables
The app reads Supabase credentials via `--dart-define` at build time:

```bash
flutter run \
  --dart-define=SUPABASE_URL=https://your-project.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=your-anon-key
```

Or create a `.env.dart` local override (not committed):
```dart
// lib/config/env.dart  ← gitignored
const String kSupabaseUrl = 'https://your-project.supabase.co';
const String kSupabaseAnonKey = 'your-anon-key';
```

### Run locally
```bash
cd zyntune_mobile
flutter pub get
flutter run
```

### Build release
```bash
# Android APK
flutter build apk --release \
  --dart-define=SUPABASE_URL=$SUPABASE_URL \
  --dart-define=SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY

# iOS IPA (requires Apple signing)
flutter build ipa --release \
  --dart-define=SUPABASE_URL=$SUPABASE_URL \
  --dart-define=SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
```

## CI/CD — Codemagic
Automated builds are configured in `/codemagic.yaml` at the repo root.
Connect the repo to [codemagic.io](https://codemagic.io), set the env var group `zyntune_mobile_env`, and trigger a build.

## Architecture

| Layer | Technology |
|-------|-----------|
| Framework | Flutter 3.x (Dart) |
| Auth + Realtime | supabase_flutter |
| State | flutter_riverpod (AsyncNotifier) |
| HTTP | Dio (PATCH id in body, DELETE via query param) |
| AI Streaming | http SSE parser (no auth required) |
| Local Cache | Hive (offline-first) |
| Navigation | go_router (auth-guarded shell route) |
| Fonts | Google Fonts — Inter |
| Animations | flutter_animate |

## API
All requests go to `https://zyntune.site/api`.
The Zynn AI endpoint (`/api/ai/chat`) requires no auth and returns `text/event-stream`.

## Project Structure
```
lib/
├── config/         # theme, router, constants
├── models/         # Event, Vendor, CrmContact, LedgerItem, ChatMessage
├── services/       # ApiService, AiService, AuthService, CacheService
├── providers/      # Riverpod AsyncNotifier providers
├── screens/        # auth, dashboard, ai, crm, vendors, financials
└── widgets/        # EventCard, ChatBubble, PipelineBadge, StatCard, BottomNav
```
