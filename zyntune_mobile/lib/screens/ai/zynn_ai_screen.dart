// lib/screens/ai/zynn_ai_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../models/chat_message.dart';
import '../../providers/chat_provider.dart';
import '../../widgets/chat_bubble.dart';

// ─── Design tokens ────────────────────────────────────────────────────────────

const _kBackground = Color(0xFF000000);
const _kSurface = Color(0xFF1C1C1E);
const _kAccent = Color(0xFF7C3AED);
const _kAccentBright = Color(0xFF8B5CF6);
const _kTextPrimary = Color(0xFFFFFFFF);
const _kTextSecondary = Color(0xFFA1A1AA);
const _kBorder = Color(0xFF3F3F46); // zinc-700

// ─── Quick-action chips ───────────────────────────────────────────────────────

const _kQuickChips = [
  'Draft invoice',
  'Client email',
  'Event brief',
  'Check margin',
  'Run-of-show',
  'Vendor contract',
];

// ─── ZynnAiScreen ─────────────────────────────────────────────────────────────

/// Full-screen chat interface for the Zynn AI assistant.
///
/// Features:
/// - Real-time SSE streaming rendered token by token.
/// - Quick-action chips that fire pre-set prompts.
/// - Auto-scroll to bottom on new content.
/// - Keyboard-aware input bar.
/// - Clear history with confirmation dialog.
/// - Loading shimmer while Hive is initialising.
class ZynnAIScreen extends ConsumerStatefulWidget {
  const ZynnAIScreen({super.key});

  @override
  ConsumerState<ZynnAIScreen> createState() => _ZynnAIScreenState();
}

class _ZynnAIScreenState extends ConsumerState<ZynnAIScreen> {
  final _scrollController = ScrollController();
  final _textController = TextEditingController();
  final _focusNode = FocusNode();

  @override
  void dispose() {
    _scrollController.dispose();
    _textController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  // ─── Scroll helpers ──────────────────────────────────────────────────────────

  void _scrollToBottom({bool animated = true}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scrollController.hasClients) return;
      final maxScroll = _scrollController.position.maxScrollExtent;
      if (animated) {
        _scrollController.animateTo(
          maxScroll,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOutCubic,
        );
      } else {
        _scrollController.jumpTo(maxScroll);
      }
    });
  }

  // ─── Send message ────────────────────────────────────────────────────────────

  void _sendMessage(String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;

    final notifier = ref.read(chatProvider.notifier);
    if (!notifier.canSend) return;

    _textController.clear();
    _focusNode.unfocus();

    notifier.sendMessage(trimmed);
    _scrollToBottom();
  }

  // ─── Clear history dialog ────────────────────────────────────────────────────

  Future<void> _showClearConfirmation() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: _kSurface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text(
          'Clear Chat',
          style: TextStyle(color: _kTextPrimary, fontWeight: FontWeight.w600),
        ),
        content: const Text(
          'This will delete all messages and start a new conversation. '
          'This action cannot be undone.',
          style: TextStyle(color: _kTextSecondary, fontSize: 14),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text(
              'Cancel',
              style: TextStyle(color: _kTextSecondary),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: Colors.redAccent),
            child: const Text(
              'Clear',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );

    if (confirmed == true && mounted) {
      await ref.read(chatProvider.notifier).clearHistory();
      _scrollToBottom(animated: false);
    }
  }

  // ─── Build ───────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final chatState = ref.watch(chatProvider);

    // Auto-scroll whenever the message list changes.
    chatState.whenData((_) => _scrollToBottom());

    return Scaffold(
      backgroundColor: _kBackground,
      appBar: _buildAppBar(),
      body: SafeArea(
        child: Column(
          children: [
            // ── Message list ──────────────────────────────────────────────────
            Expanded(
              child: chatState.when(
                loading: () => _ShimmerPlaceholder(),
                error: (err, _) => _ErrorPlaceholder(error: err),
                data: (messages) => _MessageList(
                  messages: messages,
                  scrollController: _scrollController,
                ),
              ),
            ),

            // ── Quick-action chips ────────────────────────────────────────────
            _QuickChipRow(
              disabled: !(chatState.valueOrNull != null &&
                  ref.read(chatProvider.notifier).canSend),
              onChipTap: _sendMessage,
            ),

            // ── Input bar ─────────────────────────────────────────────────────
            _InputBar(
              controller: _textController,
              focusNode: _focusNode,
              onSend: _sendMessage,
              disabled: chatState.isLoading ||
                  !(chatState.valueOrNull != null &&
                      ref.watch(chatProvider.notifier).canSend),
            ),

            // Extra padding for home indicator on newer iPhones.
            SizedBox(height: MediaQuery.of(context).viewInsets.bottom > 0 ? 0 : 8),
          ],
        ),
      ),
    );
  }

  AppBar _buildAppBar() {
    return AppBar(
      backgroundColor: _kBackground,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      title: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Sparkle icon
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_kAccent, _kAccentBright],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(Icons.auto_awesome, color: Colors.white, size: 18),
          ),
          const SizedBox(width: 10),
          const Text(
            'Zynn AI',
            style: TextStyle(
              color: _kTextPrimary,
              fontSize: 20,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.5,
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          tooltip: 'Clear chat',
          icon: const Icon(Icons.delete_outline_rounded, color: _kTextSecondary),
          onPressed: _showClearConfirmation,
        ),
        const SizedBox(width: 4),
      ],
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(1),
        child: Container(
          height: 1,
          color: _kBorder.withOpacity(0.4),
        ),
      ),
    );
  }
}

// ─── Message list ─────────────────────────────────────────────────────────────

class _MessageList extends StatelessWidget {
  const _MessageList({
    required this.messages,
    required this.scrollController,
  });

  final List<ChatMessage> messages;
  final ScrollController scrollController;

  @override
  Widget build(BuildContext context) {
    if (messages.isEmpty) {
      return const Center(
        child: Text(
          'Start a conversation with Zynn.',
          style: TextStyle(color: _kTextSecondary, fontSize: 15),
        ),
      );
    }

    return ListView.builder(
      controller: scrollController,
      padding: const EdgeInsets.symmetric(vertical: 12),
      itemCount: messages.length,
      itemBuilder: (context, index) {
        final msg = messages[index];
        return ChatBubble(
          key: ValueKey(msg.id),
          message: msg,
          animationIndex: index,
        );
      },
    );
  }
}

// ─── Quick-action chips row ───────────────────────────────────────────────────

class _QuickChipRow extends StatelessWidget {
  const _QuickChipRow({
    required this.onChipTap,
    required this.disabled,
  });

  final void Function(String) onChipTap;
  final bool disabled;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(color: _kBorder.withOpacity(0.4), width: 1),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: _kQuickChips.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final label = _kQuickChips[index];
              return _QuickChip(
                label: label,
                onTap: disabled ? null : () => onChipTap(label),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _QuickChip extends StatelessWidget {
  const _QuickChip({required this.label, required this.onTap});

  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final isDisabled = onTap == null;
    return AnimatedOpacity(
      opacity: isDisabled ? 0.45 : 1.0,
      duration: const Duration(milliseconds: 200),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _kAccent, width: 1.5),
          ),
          child: Text(
            label,
            style: const TextStyle(
              color: _kTextPrimary,
              fontSize: 13,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ),
    );
  }
}

// ─── Input bar ────────────────────────────────────────────────────────────────

class _InputBar extends StatelessWidget {
  const _InputBar({
    required this.controller,
    required this.focusNode,
    required this.onSend,
    required this.disabled,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final void Function(String) onSend;
  final bool disabled;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return AnimatedPadding(
      padding: EdgeInsets.only(
        left: 12,
        right: 12,
        top: 8,
        bottom: bottomInset > 0 ? 8 : 12,
      ),
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeOutCubic,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          // ── Text field ─────────────────────────────────────────────────────
          Expanded(
            child: AnimatedOpacity(
              opacity: disabled ? 0.55 : 1.0,
              duration: const Duration(milliseconds: 200),
              child: Container(
                constraints: const BoxConstraints(maxHeight: 140),
                decoration: BoxDecoration(
                  color: _kSurface,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: _kBorder, width: 1),
                ),
                child: TextField(
                  controller: controller,
                  focusNode: focusNode,
                  enabled: !disabled,
                  maxLines: null,
                  keyboardType: TextInputType.multiline,
                  textInputAction: TextInputAction.newline,
                  style: const TextStyle(
                    color: _kTextPrimary,
                    fontSize: 15,
                    height: 1.4,
                  ),
                  decoration: const InputDecoration(
                    hintText: 'Ask Zynn anything…',
                    hintStyle: TextStyle(
                      color: _kTextSecondary,
                      fontSize: 15,
                    ),
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 12,
                    ),
                  ),
                ),
              ),
            ),
          ),

          const SizedBox(width: 8),

          // ── Send button ────────────────────────────────────────────────────
          AnimatedOpacity(
            opacity: disabled ? 0.5 : 1.0,
            duration: const Duration(milliseconds: 200),
            child: GestureDetector(
              onTap: disabled
                  ? null
                  : () => onSend(controller.text),
              child: Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  gradient: disabled
                      ? null
                      : const LinearGradient(
                          colors: [_kAccent, _kAccentBright],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                  color: disabled ? _kSurface : null,
                  shape: BoxShape.circle,
                  boxShadow: disabled
                      ? null
                      : [
                          BoxShadow(
                            color: _kAccent.withOpacity(0.4),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                ),
                child: const Icon(
                  Icons.send_rounded,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Shimmer loading placeholder ──────────────────────────────────────────────

class _ShimmerPlaceholder extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
      itemCount: 5,
      itemBuilder: (context, index) {
        final isUser = index.isOdd;
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: Row(
            mainAxisAlignment:
                isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
            children: [
              if (!isUser) ...[
                _ShimmerBox(width: 28, height: 28, radius: 14),
                const SizedBox(width: 8),
              ],
              _ShimmerBox(
                width: 160 + (index * 20.0),
                height: 52,
                radius: 16,
              ),
            ],
          ),
        )
            .animate(onPlay: (c) => c.repeat(reverse: true))
            .shimmer(
              duration: 1200.ms,
              color: _kAccent.withOpacity(0.12),
            );
      },
    );
  }
}

class _ShimmerBox extends StatelessWidget {
  const _ShimmerBox({
    required this.width,
    required this.height,
    required this.radius,
  });

  final double width;
  final double height;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: _kSurface,
        borderRadius: BorderRadius.circular(radius),
      ),
    );
  }
}

// ─── Error placeholder ────────────────────────────────────────────────────────

class _ErrorPlaceholder extends StatelessWidget {
  const _ErrorPlaceholder({required this.error});
  final Object error;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded,
                color: Colors.redAccent, size: 48),
            const SizedBox(height: 16),
            const Text(
              'Failed to load chat history',
              style: TextStyle(
                color: _kTextPrimary,
                fontSize: 17,
                fontWeight: FontWeight.w600,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              error.toString(),
              style: const TextStyle(color: _kTextSecondary, fontSize: 13),
              textAlign: TextAlign.center,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}
