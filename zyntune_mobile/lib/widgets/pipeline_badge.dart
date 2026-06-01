import 'package:flutter/material.dart';

class PipelineBadge extends StatelessWidget {
  final String stage;

  const PipelineBadge({super.key, required this.stage});

  Color get _color {
    switch (stage) {
      case 'prospect':
        return const Color(0xFF71717A);
      case 'engaged':
        return const Color(0xFFF59E0B);
      case 'active':
        return const Color(0xFF10B981);
      case 'day_of':
        return const Color(0xFF7C3AED);
      case 'completed':
        return const Color(0xFF3B82F6);
      default:
        return const Color(0xFF71717A);
    }
  }

  String get _label {
    switch (stage) {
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
        return stage;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: _color.withOpacity(0.15),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _color.withOpacity(0.5), width: 1),
      ),
      child: Text(
        _label,
        style: TextStyle(
          color: _color,
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}
