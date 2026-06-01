class Vendor {
  final String id;
  final String name;
  final String? category;
  final String? email;
  final String? phone;
  final String? website;
  final String status; // 'active' | 'inactive' | 'pending'
  final double? rating;
  final String? notes;

  const Vendor({
    required this.id,
    required this.name,
    this.category,
    this.email,
    this.phone,
    this.website,
    required this.status,
    this.rating,
    this.notes,
  });

  factory Vendor.fromJson(Map<String, dynamic> json) {
    return Vendor(
      id: json['id'] as String,
      name: json['name'] as String,
      category: json['category'] as String?,
      email: json['email'] as String?,
      phone: json['phone'] as String?,
      website: json['website'] as String?,
      status: json['status'] as String? ?? 'pending',
      rating: (json['rating'] as num?)?.toDouble(),
      notes: json['notes'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      if (category != null) 'category': category,
      if (email != null) 'email': email,
      if (phone != null) 'phone': phone,
      if (website != null) 'website': website,
      'status': status,
      if (rating != null) 'rating': rating,
      if (notes != null) 'notes': notes,
    };
  }

  Vendor copyWith({
    String? id,
    String? name,
    String? category,
    String? email,
    String? phone,
    String? website,
    String? status,
    double? rating,
    String? notes,
  }) {
    return Vendor(
      id: id ?? this.id,
      name: name ?? this.name,
      category: category ?? this.category,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      website: website ?? this.website,
      status: status ?? this.status,
      rating: rating ?? this.rating,
      notes: notes ?? this.notes,
    );
  }
}
