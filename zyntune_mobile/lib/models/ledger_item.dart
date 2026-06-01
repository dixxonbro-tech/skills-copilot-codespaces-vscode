class LedgerItem {
  final String id;
  final String? eventId;
  final String type; // 'income' | 'expense'
  final String category;
  final String description;
  final double amount;
  final DateTime date;
  final String status; // 'pending' | 'paid' | 'overdue' | 'cancelled'

  const LedgerItem({
    required this.id,
    this.eventId,
    required this.type,
    required this.category,
    required this.description,
    required this.amount,
    required this.date,
    required this.status,
  });

  factory LedgerItem.fromJson(Map<String, dynamic> json) {
    return LedgerItem(
      id: json['id'] as String,
      eventId: json['event_id'] as String?,
      type: json['type'] as String? ?? 'income',
      category: json['category'] as String? ?? 'General',
      description: json['description'] as String? ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      date: json['date'] != null
          ? DateTime.tryParse(json['date'] as String) ?? DateTime.now()
          : DateTime.now(),
      status: json['status'] as String? ?? 'pending',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      if (eventId != null) 'event_id': eventId,
      'type': type,
      'category': category,
      'description': description,
      'amount': amount,
      'date': date.toIso8601String().split('T').first,
      'status': status,
    };
  }

  LedgerItem copyWith({
    String? id,
    String? eventId,
    String? type,
    String? category,
    String? description,
    double? amount,
    DateTime? date,
    String? status,
  }) {
    return LedgerItem(
      id: id ?? this.id,
      eventId: eventId ?? this.eventId,
      type: type ?? this.type,
      category: category ?? this.category,
      description: description ?? this.description,
      amount: amount ?? this.amount,
      date: date ?? this.date,
      status: status ?? this.status,
    );
  }
}
