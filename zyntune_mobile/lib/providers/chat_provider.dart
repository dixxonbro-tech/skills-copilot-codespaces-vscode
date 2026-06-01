// lib/providers/chat_provider.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import '../config/constants.dart';
import '../models/chat_message.dart';
import '../services/ai_service.dart';

// ─── Service Provider ─────────────────────────────────────────────────────────

final aiServiceProvider = Provider<AiService>((ref) => AiService());

// ─── Chat Notifier ────────────────────────────────────────────────────────────

/// Manages the full chat lifecycle: persistence, streaming, and state updates.
class ChatNotifier extends AsyncNotifier<List<ChatMessage>> {
  // Use the app-wide constant so the box name is consistent everywhere.
  static const String _boxName = kHiveBoxChat;

  /// The welcome message shown when the history is empty.
  static ChatMessage get _initialMessage => ChatMessage(
        id: 'init',
        from: 'zynn',
        text:
            "Hey! I'm Zynn 👋 I can help you draft contracts, analyze "
            "financials, answer questions about your vendors or timeline. "
            "What do you need?",
        isStreaming: false,
      );

  Box<ChatMessage>? _box;

  // ─── AsyncNotifier build ────────────────────────────────────────────────────

  @override
  Future<List<ChatMessage>> build() async {
    _box = await Hive.openBox<ChatMessage>(_boxName);

    final persisted = _box!.values.toList()
      ..sort((a, b) => a.timestamp.compareTo(b.timestamp));

    if (persisted.isEmpty) {
      // Persist the initial welcome message so it survives restarts.
      await _box!.put(_initialMessage.id, _initialMessage);
      return [_initialMessage];
    }
    return persisted;
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /// Returns true when there is no active streaming operation.
  bool get canSend {
    final msgs = state.valueOrNull;
    if (msgs == null) return false;
    return !msgs.any((m) => m.isStreaming);
  }

  /// Sends a user message and streams the AI response back.
  Future<void> sendMessage(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty || !canSend) return;

    // Snapshot the current list before mutations.
    final currentMessages = List<ChatMessage>.from(state.value ?? []);

    // 1. Add user message immediately.
    final userMsg = ChatMessage(from: 'user', text: trimmed);
    currentMessages.add(userMsg);

    // 2. Add empty streaming Zynn placeholder.
    final zynnPlaceholder = ChatMessage(
      from: 'zynn',
      text: '',
      isStreaming: true,
    );
    currentMessages.add(zynnPlaceholder);

    state = AsyncData(List<ChatMessage>.from(currentMessages));

    // 3. Stream from AI service.
    final aiService = ref.read(aiServiceProvider);
    String accumulated = '';

    try {
      // Pass history without the placeholder.
      final historyForRequest =
          currentMessages.where((m) => !m.isStreaming).toList();

      await for (final chunk in aiService.streamMessage(
        userMessage: trimmed,
        history: historyForRequest,
      )) {
        accumulated += chunk;

        // 4. Update the streaming placeholder in place.
        _updateStreamingMessage(
          messages: currentMessages,
          id: zynnPlaceholder.id,
          text: accumulated,
          isStreaming: true,
        );

        state = AsyncData(List<ChatMessage>.from(currentMessages));
      }

      // 5. Stream complete — finalise message.
      _updateStreamingMessage(
        messages: currentMessages,
        id: zynnPlaceholder.id,
        text: accumulated.isEmpty
            ? 'Sorry, I couldn\'t generate a response. Please try again.'
            : accumulated,
        isStreaming: false,
      );
      state = AsyncData(List<ChatMessage>.from(currentMessages));

      // 6. Persist to Hive.
      await _persistMessages(currentMessages);
    } catch (e) {
      // On error, show a friendly error message in the Zynn bubble.
      _updateStreamingMessage(
        messages: currentMessages,
        id: zynnPlaceholder.id,
        text: 'Oops — something went wrong. Please check your connection '
            'and try again.',
        isStreaming: false,
      );
      state = AsyncData(List<ChatMessage>.from(currentMessages));

      // Still persist the error state so history is consistent.
      await _persistMessages(currentMessages);
    }
  }

  /// Clears all messages and restores the initial welcome message.
  Future<void> clearHistory() async {
    await _box?.clear();
    final fresh = _initialMessage;
    await _box?.put(fresh.id, fresh);
    state = AsyncData([fresh]);
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  void _updateStreamingMessage({
    required List<ChatMessage> messages,
    required String id,
    required String text,
    required bool isStreaming,
  }) {
    final index = messages.indexWhere((m) => m.id == id);
    if (index == -1) return;
    messages[index] = messages[index].copyWith(
      text: text,
      isStreaming: isStreaming,
    );
  }

  Future<void> _persistMessages(List<ChatMessage> messages) async {
    final box = _box;
    if (box == null) return;
    await box.clear();
    for (final msg in messages) {
      // Never persist a streaming flag as true.
      await box.put(msg.id, msg.copyWith(isStreaming: false));
    }
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────

final chatProvider =
    AsyncNotifierProvider<ChatNotifier, List<ChatMessage>>(ChatNotifier.new);
