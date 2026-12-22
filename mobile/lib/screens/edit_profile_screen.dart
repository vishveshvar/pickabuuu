import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../widgets/app_widgets.dart';

/// Edit the signed-in user's profile details. Returns true if saved.
class EditProfileScreen extends StatefulWidget {
  final Map<String, dynamic> profile;
  const EditProfileScreen({super.key, required this.profile});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _phone;
  late final TextEditingController _city;
  late final TextEditingController _state;
  late final TextEditingController _pincode;
  late final TextEditingController _addr1;
  late final TextEditingController _addr2;
  String? _gender;
  DateTime? _dob;
  bool _saving = false;

  String? _s(String k) {
    final v = widget.profile[k];
    if (v == null) return null;
    final s = v.toString().trim();
    return s.isEmpty ? null : s;
  }

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: _s('name') ?? '');
    _phone = TextEditingController(text: _s('phone') ?? '');
    _city = TextEditingController(text: _s('city') ?? '');
    _state = TextEditingController(text: _s('state') ?? '');
    _pincode = TextEditingController(text: _s('pincode') ?? '');
    _addr1 = TextEditingController(text: _s('address_line1') ?? '');
    _addr2 = TextEditingController(text: _s('address_line2') ?? '');
    final g = _s('gender');
    if (g == 'male' || g == 'female' || g == 'other') _gender = g;
    final dob = _s('dob');
    if (dob != null) _dob = DateTime.tryParse(dob);
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _city.dispose();
    _state.dispose();
    _pincode.dispose();
    _addr1.dispose();
    _addr2.dispose();
    super.dispose();
  }

  String _fmt(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
  String _pretty(DateTime d) {
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return '${d.day} ${m[d.month - 1]} ${d.year}';
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _dob ?? DateTime(now.year - 25),
      firstDate: DateTime(now.year - 100),
      lastDate: now,
    );
    if (picked != null) setState(() => _dob = picked);
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    // Send null to clear a field the user emptied (backend accepts nullable).
    String? orNull(TextEditingController c) => c.text.trim().isEmpty ? null : c.text.trim();
    final body = {
      'name': _name.text.trim(),
      'phone': orNull(_phone),
      'city': orNull(_city),
      'state': orNull(_state),
      'pincode': orNull(_pincode),
      'address_line1': orNull(_addr1),
      'address_line2': orNull(_addr2),
      'gender': _gender,
      'dob': _dob != null ? _fmt(_dob!) : null,
    };
    try {
      await ApiClient.instance.put('/profiles/me', body: body);
      if (!mounted) return;
      await context.read<AuthProvider>().refresh(); // keep the header name in sync
      if (!mounted) return;
      showAppToast(context, 'Profile updated');
      Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      showAppToast(context, e.message, isError: true);
    } catch (_) {
      showAppToast(context, 'Could not save. Please try again.', isError: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: SafeArea(
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
            children: [
              TextFormField(
                controller: _name,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Full name'),
                validator: (v) => (v == null || v.trim().length < 2) ? 'Enter your name' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone'),
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: _gender,
                decoration: const InputDecoration(labelText: 'Gender'),
                items: const [
                  DropdownMenuItem(value: 'male', child: Text('Male')),
                  DropdownMenuItem(value: 'female', child: Text('Female')),
                  DropdownMenuItem(value: 'other', child: Text('Other')),
                ],
                onChanged: (v) => setState(() => _gender = v),
              ),
              const SizedBox(height: 14),
              InkWell(
                onTap: _pickDob,
                borderRadius: BorderRadius.circular(14),
                child: InputDecorator(
                  decoration: const InputDecoration(labelText: 'Date of birth'),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(_dob == null ? 'Select a date' : _pretty(_dob!),
                          style: TextStyle(color: _dob == null ? Colors.black45 : Colors.black87)),
                      const Icon(Icons.calendar_today, size: 18, color: Colors.black45),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),
              Text('Address', style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 12),
              TextFormField(
                controller: _addr1,
                decoration: const InputDecoration(labelText: 'Address line 1'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _addr2,
                decoration: const InputDecoration(labelText: 'Address line 2'),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(child: TextFormField(controller: _city, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'City'))),
                  const SizedBox(width: 12),
                  Expanded(child: TextFormField(controller: _state, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'State'))),
                ],
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _pincode,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Pincode'),
              ),
              const SizedBox(height: 26),
              ElevatedButton(
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(height: 22, width: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('Save changes'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
