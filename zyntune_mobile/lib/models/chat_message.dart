// lib/models/chat_message.dart
import 'dart:math' as math;

import 'package:hive_flutter/hive_flutter.dart';

part 'chat_message.g.dart';

/// Hive type ID — must be unique across all registered Hive types.
@HiveType(typeId: 0)
class ChatMessage extends HiveObject {
  @HiveField(0)
  final String id;

  /// Either 'user' or 'zynn'.
  @HiveField(1)
  final String from;

  @HiveField(2)
  final String text;

  /// True while the AI is still streaming chunks into this message.
  /// Never persisted as true — always written to Hive as false.
  @HiveField(3)
  final bool isStreaming;

  @HiveField(4)
  final DateTime timestamp;

  ChatMessage({
    String? id,
    required this.from,
    required this.text,
    this.isStreaming = false,
    DateTime? timestamp,
  })  : id = id ?? _generateId(),
        timestamp = timestamp ?? DateTime.now();

  /// Generates a collision-resistant ID without external packages.
  static String _generateId() {
    final ts = DateTime.now().microsecondsSinceEpoch;
    final rand = math.Random.secure().nextInt(0xFFFFFF);
    return '${ts.toRadixString(16)}-${rand.toRadixString(16).padLeft(6, '0')}';
  }

  // ─── Serialisation ───────────────────────────────────────────────────────────

  factory ChatMessage.fromJson(Map<String, dynamic> json) => ChatMessage(
        id: json['id'] as String,
        from: json['from'] as String,
        text: json['text'] as String,
        isStreaming: (json['isStreaming'] as bool?) ?? false,
        timestamp: DateTime.parse(json['timestamp'] as String),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'from': from,
        'text': text,
        'isStreaming': false, // never persist a streaming state
        'timestamp': timestamp.toIso8601String(),
      };

  // ─── copyWith ────────────────────────────────────────────────────────────────

  ChatMessage copyWith({
    String? id,
    String? from,
    String? text,
    bool? isStreaming,
    DateTime? timestamp,
  }) =>
      ChatMessage(
        id: id ?? this.id,
        from: from ?? this.from,
        text: text ?? this.text,
        isStreaming: isStreaming ?? this.isStreaming,
        timestamp: timestamp ?? this.timestamp,
      );

  @override
  String toString() =>
      'ChatMessage(id: $id, from: $from, text: $text, '
      'isStreaming: $isStreaming, timestamp: $timestamp)';

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ChatMessage &&
          runtimeType == other.runtimeType &&
          id == other.id;

  @override
  int get hashCode => id.hashCode;
}
