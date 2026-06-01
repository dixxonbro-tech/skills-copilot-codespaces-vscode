import 'package:flutter/material.dart';

class CrmContact {
  final String id;
  final String name;
  final String? email;
  final String? phone;
  final String? company;
  final String type; // 'lead'|'prospect'|'client'|'past_client'|'referral'
  final String stage; // 'new'|'contacted'|'qualified'|'proposal'|'negotiation'|'won'|'lost'
  final int score;
  final double? estimatedBudget;
  final String? notes;
  final DateTime? lastContactedAt;
  final List<String> tags;

  const CrmContact({
    required this.id,
    required this.name,
    this.email,
    this.phone,
    this.company,
    required this.type,
    required this.stage,
    required this.score,
    this.estimatedBudget,
    this.notes,
    this.lastContactedAt,
    required this.tags,
  });

  factory CrmContact.fromJson(Map<String, dynamic> json) {
    List<String> parseTags(dynamic value) {
      if (value == null) return [];
      if (value is List) return value.map((e) => e.toString()).toList();
      if (value is String && value.isNotEmpty) {
        return value.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
      }
      return [];
    }

    return CrmContact(
      id: json['id'] as String,
      name: json['name'] as String,
      email: json['email'] as String?,
      phone: json['phone'] as String?,
      company: json['company'] as String?,
      type: json['type'] as String? ?? 'lead',
      stage: json['stage'] as String? ?? 'new',
      score: (json['score'] as num?)?.toInt() ?? 0,
      estimatedBudget: (json['estimated_budget'] as num?)?.toDouble(),
      notes: json['notes'] as String?,
      lastContactedAt: json['last_contacted_at'] != null
          ? DateTime.tryParse(json['last_contacted_at'] as String)
          : null,
      tags: parseTags(json['tags']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      if (email != null) 'email': email,
      if (phone != null) 'phone': phone,
      if (company != null) 'company': company,
      'type': type,
      'stage': stage,
      'score': score,
      if (estimatedBudget != null) 'estimated_budget': estimatedBudget,
      if (notes != null) 'notes': notes,
      if (lastContactedAt != null) 'last_contacted_at': lastContactedAt!.toIso8601String(),
      'tags': tags,
    };
  }

  CrmContact copyWith({
    String? id,
    String? name,
    String? email,
    String? phone,
    String? company,
    String? type,
    String? stage,
    int? score,
    double? estimatedBudget,
    String? notes,
    DateTime? lastContactedAt,
    List<String>? tags,
  }) {
    return CrmContact(
      id: id ?? this.id,
      name: name ?? this.name,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      company: company ?? this.company,
      type: type ?? this.type,
      stage: stage ?? this.stage,
      score: score ?? this.score,
      estimatedBudget: estimatedBudget ?? this.estimatedBudget,
      notes: notes ?? this.notes,
      lastContactedAt: lastContactedAt ?? this.lastContactedAt,
      tags: tags ?? this.tags,
    );
  }

  // ── Stage color helper ─────────────────────────────────────────────────────

  Color get stageColor {
    switch (stage) {
      case 'new':
        return const Color(0xFF52525B);
      case 'contacted':
        return const Color(0xFF3B82F6); // blue
      case 'qualified':
        return const Color(0xFFF59E0B); // amber
      case 'proposal':
        return const Color(0xFF8B5CF6); // violet
      case 'negotiation':
        return const Color(0xFFF97316); // orange
      case 'won':
        return const Color(0xFF10B981); // green
      case 'lost':
        return const Color(0xFFEF4444); // red
      default:
        return const Color(0xFF52525B);
    }
  }

  String get stageLabel {
    switch (stage) {
      case 'new':
        return 'New';
      case 'contacted':
        return 'Contacted';
      case 'qualified':
        return 'Qualified';
      case 'proposal':
        return 'Proposal';
      case 'negotiation':
        return 'Negotiation';
      case 'won':
        return 'Won';
      case 'lost':
        return 'Lost';
      default:
        return stage;
    }
  }
}
