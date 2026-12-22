import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../models/wish_item.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';

/// Commit to gift an item — works for signed-in users (pre-filled) and guests.
class CommitScreen extends StatefulWidget {
  final String wishlistId;
  final WishItem item;
  final String eventTitle;
  const CommitScreen({super.key, required this.wishlistId, required this.item, required this.eventTitle});

  @override
  State<CommitScreen> createState() => _CommitScreenState();
}

class _CommitScreenState extends State<CommitScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _email;
  final _phone = TextEditingController();
  final _message = TextEditingController();
  late final TextEditingController _pledge;
  bool _revealName = true;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    _name = TextEditingController(text: user?.name ?? '');
    _email = TextEditingController(text: user?.email ?? '');
    // Default a group-gift pledge to the remaining amount.
    final remaining = widget.item.groupRemaining;
    _pledge = TextEditingController(text: remaining > 0 ? remaining.toStringAsFixed(0) : '');
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _message.dispose();
    _pledge.dispose();
    super.dispose();
  }

  bool get _isGroup => widget.item.isGroupGift && widget.item.groupTarget != null;

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _saving = true);
    final body = <String, dynamic>{
      'wish_item_id': widget.item.id,
      'wishlist_id': widget.wishlistId,
      'gifter_name': _name.text.trim(),
      'gifter_email': _email.text.trim(),
      'gifter_phone': _phone.text.trim(),
      'reveal_name': _revealName,
      'gift_message': _message.text.trim().isEmpty ? null : _message.text.trim(),
      if (_isGroup) 'pledge_amount': double.tryParse(_pledge.text.trim()) ?? 0,
      if (!_isGroup) 'quantity_committed': 1,
    };
    try {
      await ApiClient.instance.post('/commitments', body: body);
      if (!mounted) return;
      showAppToast(context, 'Thank you! Your gift is confirmed. 🎁');
      Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      showAppToast(context, e.message, isError: true);
    } catch (_) {
      showAppToast(context, 'Could not confirm your gift. Please try again.', isError: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    return Scaffold(
      appBar: AppBar(title: Text(_isGroup ? 'Chip in' : 'Gift this')),
      body: SafeArea(
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
            children: [
              // Item summary
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.line)),
                child: Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: SizedBox(
                        height: 52, width: 52,
                        child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                            ? Image.network(item.imageUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => _ph())
                            : _ph(),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 2),
                          Text('for ${widget.eventTitle}', style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              Text('Your details', style: AppTheme.display(17)),
              const SizedBox(height: 12),
              TextFormField(
                controller: _name,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Your name'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your name' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                autocorrect: false,
                decoration: const InputDecoration(labelText: 'Email', hintText: 'For your thank-you note'),
                validator: (v) => (v == null || !v.contains('@')) ? 'Enter a valid email' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone'),
                validator: (v) => (v == null || v.trim().length < 6) ? 'Enter a valid phone' : null,
              ),
              if (_isGroup) ...[
                const SizedBox(height: 14),
                TextFormField(
                  controller: _pledge,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: InputDecoration(
                    labelText: 'Amount to chip in (₹)',
                    helperText: '₹${item.groupRemaining.toStringAsFixed(0)} left to fully fund this gift',
                  ),
                  validator: (v) {
                    final n = double.tryParse((v ?? '').trim());
                    if (n == null || n <= 0) return 'Enter an amount';
                    return null;
                  },
                ),
              ],
              const SizedBox(height: 14),
              TextFormField(
                controller: _message,
                maxLines: 3,
                maxLength: 500,
                decoration: const InputDecoration(
                  labelText: 'A note (optional)',
                  hintText: 'Happy birthday! Hope you love it.',
                  alignLabelWithHint: true,
                ),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                value: _revealName,
                activeThumbColor: AppTheme.primary,
                onChanged: (v) => setState(() => _revealName = v),
                title: const Text('Show my name', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                subtitle: Text(_revealName ? 'The owner and guests will see your name.' : "You'll appear as \"Anonymous\" publicly.",
                    style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
              ),
              const SizedBox(height: 12),
              ElevatedButton(
                onPressed: _saving ? null : _submit,
                style: ElevatedButton.styleFrom(minimumSize: const Size(0, 54)),
                child: _saving
                    ? const SizedBox(height: 22, width: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : Text(_isGroup ? 'Confirm my contribution' : 'Confirm my gift'),
              ),
              const SizedBox(height: 10),
              Center(
                child: Text('No account needed — we just email your thank-you note.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5))),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _ph() => Container(color: AppTheme.cream, child: const Icon(Icons.card_giftcard, color: AppTheme.primary));
}
