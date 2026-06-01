// lib/services/ai_service.dart
import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/chat_message.dart';

// ─── Constants ────────────────────────────────────────────────────────────────

const String _kAiChatUrl = 'https://zyntune.site/api/ai/chat';

// ─── AiService ────────────────────────────────────────────────────────────────

/// Communicates with the Zynn AI SSE endpoint.
///
/// No Authorization header is required by this API.
/// Endpoint: POST https://zyntune.site/api/ai/chat
/// Body:     { "message": String, "history": [{ "from": String, "text": String }] }
/// Response: text/event-stream — each event is `data: {"text":"chunk"}\n\n`
///           terminated by `data: [DONE]\n\n`
class AiService {
  AiService() : _client = http.Client();

  final http.Client _client;

  /// Sends [userMessage] to the AI and returns a [Stream<String>] of text chunks.
  ///
  /// [history] should be the conversation history *excluding* any currently
  /// streaming placeholder messages.
  Stream<String> streamMessage({
    required String userMessage,
    required List<ChatMessage> history,
  }) {
    final controller = StreamController<String>();

    Future<void> _doStream() async {
      try {
        final request = http.Request('POST', Uri.parse(_kAiChatUrl))
          ..headers['Content-Type'] = 'application/json'
          ..headers['Accept'] = 'text/event-stream'
          ..body = jsonEncode({
            'message': userMessage,
            'history': history
                .where((m) => !m.isStreaming)
                .map((m) => {'from': m.from, 'text': m.text})
                .toList(),
          });

        final response = await _client.send(request);

        if (response.statusCode < 200 || response.statusCode >= 300) {
          throw AiServiceException(
            'Server returned HTTP ${response.statusCode}',
          );
        }

        // The buffer accumulates bytes that don't yet form a complete line.
        var buffer = '';

        await for (final rawChunk in response.stream.transform(utf8.decoder)) {
          buffer += rawChunk;

          // Process every complete newline-terminated line in the buffer.
          while (buffer.contains('\n')) {
            final nl = buffer.indexOf('\n');
            final line = buffer.substring(0, nl).trim();
            buffer = buffer.substring(nl + 1);

            if (line.isEmpty) continue; // SSE blank separator
            if (!line.startsWith('data: ')) continue;

            final payload = line.substring(6).trim();

            if (payload == '[DONE]') {
              if (!controller.isClosed) await controller.close();
              return;
            }

            try {
              final json = jsonDecode(payload) as Map<String, dynamic>;
              final text = json['text'] as String?;
              if (text != null && text.isNotEmpty && !controller.isClosed) {
                controller.add(text);
              }
            } on FormatException {
              // Malformed SSE chunk — skip silently and keep streaming.
            }
          }
        }

        // Stream ended naturally without a [DONE] sentinel — close normally.
        if (!controller.isClosed) await controller.close();
      } catch (e, st) {
        if (!controller.isClosed) {
          controller.addError(e, st);
          await controller.close();
        }
      }
    }

    controller.onCancel = () {
      if (!controller.isClosed) controller.close();
    };

    _doStream();
    return controller.stream;
  }

  /// Releases the underlying HTTP client. Call when the service is no longer needed.
  void dispose() => _client.close();
}

// ─── Exception ────────────────────────────────────────────────────────────────

/// Thrown when the AI service encounters a network or protocol error.
class AiServiceException implements Exception {
  const AiServiceException(this.message);
  final String message;

  @override
  String toString() => 'AiServiceException: $message';
}
