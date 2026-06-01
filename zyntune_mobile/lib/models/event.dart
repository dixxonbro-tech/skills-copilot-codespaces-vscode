import 'package:flutter/material.dart';

class Event {
  final String id;
  final String name;
  final String eventType;
  final DateTime? date;
  final String? time;
  final String? location;
  final int guestCount;
  final String? clientName;
  final String? clientEmail;
  final String? clientPhone;
  final double budget;
  final double depositAmount;
  final String depositStatus; // 'pending' | 'confirmed' | 'failed'
  final String pipelineStage; // 'prospect' | 'engaged' | 'active' | 'day_of' | 'completed'
  final DateTime createdAt;

  const Event({
    required this.id,
    required this.name,
    required this.eventType,
    this.date,
    this.time,
    this.location,
    required this.guestCount,
    this.clientName,
    this.clientEmail,
    this.clientPhone,
    required this.budget,
    required this.depositAmount,
    required this.depositStatus,
    required this.pipelineStage,
    required this.createdAt,
  });

  factory Event.fromJson(Map<String, dynamic> json) {
    return Event(
      id: json['id'] as String,
      name: json['name'] as String,
      eventType: json['event_type'] as String? ?? 'event',
      date: json['date'] != null ? DateTime.tryParse(json['date'] as String) : null,
      time: json['time'] as String?,
      location: json['location'] as String?,
      guestCount: (json['guest_count'] as num?)?.toInt() ?? 0,
      clientName: json['client_name'] as String?,
      clientEmail: json['client_email'] as String?,
      clientPhone: json['client_phone'] as String?,
      budget: (json['budget'] as num?)?.toDouble() ?? 0.0,
      depositAmount: (json['deposit_amount'] as num?)?.toDouble() ?? 0.0,
      depositStatus: json['deposit_status'] as String? ?? 'pending',
      pipelineStage: json['pipeline_stage'] as String? ?? 'prospect',
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'] as String) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'event_type': eventType,
      if (date != null) 'date': date!.toIso8601String().split('T').first,
      if (time != null) 'time': time,
      if (location != null) 'location': location,
      'guest_count': guestCount,
      if (clientName != null) 'client_name': clientName,
      if (clientEmail != null) 'client_email': clientEmail,
      if (clientPhone != null) 'client_phone': clientPhone,
      'budget': budget,
      'deposit_amount': depositAmount,
      'deposit_status': depositStatus,
      'pipeline_stage': pipelineStage,
      'created_at': createdAt.toIso8601String(),
    };
  }

  Event copyWith({
    String? id,
    String? name,
    String? eventType,
    DateTime? date,
    String? time,
    String? location,
    int? guestCount,
    String? clientName,
    String? clientEmail,
    String? clientPhone,
    double? budget,
    double? depositAmount,
    String? depositStatus,
    String? pipelineStage,
    DateTime? createdAt,
  }) {
    return Event(
      id: id ?? this.id,
      name: name ?? this.name,
      eventType: eventType ?? this.eventType,
      date: date ?? this.date,
      time: time ?? this.time,
      location: location ?? this.location,
      guestCount: guestCount ?? this.guestCount,
      clientName: clientName ?? this.clientName,
      clientEmail: clientEmail ?? this.clientEmail,
      clientPhone: clientPhone ?? this.clientPhone,
      budget: budget ?? this.budget,
      depositAmount: depositAmount ?? this.depositAmount,
      depositStatus: depositStatus ?? this.depositStatus,
      pipelineStage: pipelineStage ?? this.pipelineStage,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  // ── Stage helpers ──────────────────────────────────────────────────────────

  String get stageLabel {
    switch (pipelineStage) {
      case 'prospect':
        return 'Prospect';
      case 'engaged':
        return 'Engaged';
      case 'active':
        return 'Active';
      case 'day_of':
        return 'Day Of';
      case 'completed':
        return 'Completed';
      default:
        return pipelineStage;
    }
  }

  Color get stageColor {
    switch (pipelineStage) {
      case 'prospect':
        return const Color(0xFF52525B); // muted zinc
      case 'engaged':
        return const Color(0xFFF59E0B); // warning amber
      case 'active':
        return const Color(0xFF10B981); // success green
      case 'day_of':
        return const Color(0xFF7C3AED); // purple
      case 'completed':
        return const Color(0xFF71717A); // zinc
      default:
        return const Color(0xFF52525B);
    }
  }

  // ── Date helpers ───────────────────────────────────────────────────────────

  bool get isToday {
    if (date == null) return false;
    final now = DateTime.now();
    return date!.year == now.year &&
        date!.month == now.month &&
        date!.day == now.day;
  }

  bool get isThisWeek {
    if (date == null) return false;
    final now = DateTime.now();
    final startOfWeek = now.subtract(Duration(days: now.weekday - 1));
    final endOfWeek = startOfWeek.add(const Duration(days: 6));
    return date!.isAfter(startOfWeek.subtract(const Duration(days: 1))) &&
        date!.isBefore(endOfWeek.add(const Duration(days: 1)));
  }

  bool get isUpcoming {
    if (date == null) return false;
    return date!.isAfter(DateTime.now().subtract(const Duration(days: 1)));
  }
}
