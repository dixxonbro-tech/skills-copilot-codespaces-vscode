// lib/widgets/chat_bubble.dart
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../models/chat_message.dart';

// ─── Design tokens ────────────────────────────────────────────────────────────

const _kAccent = Color(0xFF7C3AED);
const _kAccentBright = Color(0xFF8B5CF6);
const _kSurface = Color(0xFF1C1C1E);
const _kTextPrimary = Color(0xFFFFFFFF);
const _kTextSecondary = Color(0xFFA1A1AA);

// ─── ChatBubble ───────────────────────────────────────────────────────────────

/// Renders a single chat message bubble, either from the user or from Zynn.
///
/// - **User bubble**: right-aligned with a purple gradient; bottom-right
///   corner is sharp to mimic modern messaging apps.
/// - **Zynn bubble**: left-aligned, slate surface with a 4 px left purple
///   border. The avatar (purple circle with 'Z') appears to the left.
/// - When [message.isStreaming] is true a blinking cursor is appended.
/// - Entrance animation: slide up + fade-in via [flutter_animate].
class ChatBubble extends StatelessWidget {
  const ChatBubble({
    super.key,
    required this.message,
    this.animationIndex = 0,
  });

  final ChatMessage message;

  /// Used to stagger entrance animations. Pass the list index.
  final int animationIndex;

  bool get _isUser => message.from == 'user';

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        mainAxisAlignment:
            _isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
        children: [
          if (!_isUser) ...[
            _ZynnAvatar(),
            const SizedBox(width: 8),
          ],
          Flexible(
            child: Column(
              crossAxisAlignment: _isUser
                  ? CrossAxisAlignment.end
                  : CrossAxisAlignment.start,
              children: [
                _isUser ? _UserBubble(message: message) : _ZynnBubble(message: message),
                const SizedBox(height: 4),
                _Timestamp(timestamp: message.timestamp),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(
          duration: 320.ms,
          delay: Duration(milliseconds: math.min(animationIndex * 30, 300)),
        )
        .slideY(
          begin: 0.15,
          end: 0,
          duration: 320.ms,
          curve: Curves.easeOutCubic,
        );
  }
}

// ─── User bubble ─────────────────────────────────────────────────────────────

class _UserBubble extends StatelessWidget {
  const _UserBubble({required this.message});
  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxWidth: MediaQuery.of(context).size.width * 0.72,
      ),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_kAccent, _kAccentBright],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(18),
          topRight: Radius.circular(18),
          bottomLeft: Radius.circular(18),
          // Sharp corner on user side
          bottomRight: Radius.circular(4),
        ),
        boxShadow: [
          BoxShadow(
            color: _kAccent.withOpacity(0.35),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: SelectableText(
        message.text,
        style: const TextStyle(
          color: _kTextPrimary,
          fontSize: 15,
          height: 1.45,
          fontWeight: FontWeight.w400,
        ),
      ),
    );
  }
}

// ─── Zynn bubble ─────────────────────────────────────────────────────────────

class _ZynnBubble extends StatelessWidget {
  const _ZynnBubble({required this.message});
  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxWidth: MediaQuery.of(context).size.width * 0.72,
      ),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: _kSurface,
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(4),
          topRight: Radius.circular(18),
          bottomLeft: Radius.circular(18),
          bottomRight: Radius.circular(18),
        ),
        border: const Border(
          left: BorderSide(color: _kAccent, width: 4),
        ),
      ),
      child: message.isStreaming
          ? _StreamingText(text: message.text)
          : SelectableText(
              message.text,
              style: const TextStyle(
                color: _kTextPrimary,
                fontSize: 15,
                height: 1.45,
                fontWeight: FontWeight.w400,
              ),
            ),
    );
  }
}

// ─── Streaming text with blinking cursor ─────────────────────────────────────

class _StreamingText extends StatelessWidget {
  const _StreamingText({required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Flexible(
          child: SelectableText(
            text,
            style: const TextStyle(
              color: _kTextPrimary,
              fontSize: 15,
              height: 1.45,
              fontWeight: FontWeight.w400,
            ),
          ),
        ),
        // Blinking cursor
        _BlinkingCursor(),
      ],
    );
  }
}

class _BlinkingCursor extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return const Text(
      '|',
      style: TextStyle(
        color: _kAccentBright,
        fontSize: 17,
        fontWeight: FontWeight.w300,
      ),
    )
        .animate(onPlay: (c) => c.repeat())
        .fadeIn(duration: 500.ms)
        .then(delay: 100.ms)
        .fadeOut(duration: 500.ms);
  }
}

// ─── Zynn Avatar ─────────────────────────────────────────────────────────────

class _ZynnAvatar extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 28,
      height: 28,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_kAccent, _kAccentBright],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        shape: BoxShape.circle,
        boxShadow: [
          BoxShadow(
            color: _kAccent.withOpacity(0.4),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: const Center(
        child: Text(
          'Z',
          style: TextStyle(
            color: Colors.white,
            fontSize: 13,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.5,
          ),
        ),
      ),
    );
  }
}

// ─── Timestamp ───────────────────────────────────────────────────────────────

class _Timestamp extends StatelessWidget {
  const _Timestamp({required this.timestamp});
  final DateTime timestamp;

  String _format(DateTime dt) {
    final hour = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final minute = dt.minute.toString().padLeft(2, '0');
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$minute $period';
  }

  @override
  Widget build(BuildContext context) {
    return Text(
      _format(timestamp),
      style: const TextStyle(
        color: _kTextSecondary,
        fontSize: 11,
        fontWeight: FontWeight.w400,
      ),
    );
  }
}
