int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;

/// One credit-ledger entry (GET /api/credits/summary → recent_transactions).
class CreditTransaction {
  final String type;
  final String reason;
  final int amount; // +earned/granted, -spent
  final String? createdAt;

  CreditTransaction({required this.type, required this.reason, required this.amount, this.createdAt});

  factory CreditTransaction.fromJson(Map<String, dynamic> j) => CreditTransaction(
        type: j['type']?.toString() ?? '',
        reason: j['reason']?.toString() ?? '',
        amount: _toInt(j['amount']),
        createdAt: j['created_at']?.toString(),
      );
}

/// Credit balance + earning info (GET /api/credits/summary).
class CreditSummary {
  final int free;
  final int paid;
  final int total;
  final int nextBonusIn;
  final String? referralCode;
  final String? referralLink;
  final int referralsCompleted;
  final List<CreditTransaction> recent;

  CreditSummary({
    required this.free,
    required this.paid,
    required this.total,
    required this.nextBonusIn,
    this.referralCode,
    this.referralLink,
    this.referralsCompleted = 0,
    this.recent = const [],
  });

  factory CreditSummary.fromJson(Map<String, dynamic> j) {
    final txs = (j['recent_transactions'] as List?) ?? [];
    final refs = j['referrals'];
    return CreditSummary(
      free: _toInt(j['free']),
      paid: _toInt(j['paid']),
      total: _toInt(j['total']),
      nextBonusIn: _toInt(j['next_bonus_in']),
      referralCode: j['referral_code']?.toString(),
      referralLink: j['referral_link']?.toString(),
      referralsCompleted: refs is Map ? _toInt(refs['completed']) : 0,
      recent: txs.map((e) => CreditTransaction.fromJson(Map<String, dynamic>.from(e))).toList(),
    );
  }
}
