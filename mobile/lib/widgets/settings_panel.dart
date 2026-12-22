import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import '../models/wishlist.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../screens/discover_screen.dart';

class SettingsPanel extends StatefulWidget {
  final Wishlist wishlist;
  final VoidCallback onRefresh;
  final void Function(Wishlist)? onWishlistUpdated;
  final ApiClient api;
  final Function(String, {bool isError}) onSnack;

  const SettingsPanel({
    super.key,
    required this.wishlist,
    required this.onRefresh,
    this.onWishlistUpdated,
    required this.api,
    required this.onSnack,
  });

  @override
  State<SettingsPanel> createState() => _SettingsPanelState();
}

class _SettingsPanelState extends State<SettingsPanel> {
  late String _visibility;
  late String _addressVisibility;
  late TextEditingController _bioController;
  late TextEditingController _addressController;

  bool _saving = false;

  // Passcode state
  final _currentPasscodeController = TextEditingController();
  final _passcodeController = TextEditingController();
  bool _passcodeSaving = false;

  // Blocklist state
  List<dynamic> _blocklist = [];
  bool _blocklistLoading = false;
  final _blockEmailController = TextEditingController();
  final _blockReasonController = TextEditingController();

  List<Map<String, dynamic>> _cities = [];
  String? _selectedCityId;

  @override
  void initState() {
    super.initState();
    _visibility = widget.wishlist.visibility;
    _addressVisibility = widget.wishlist.addressVisibility;
    _bioController = TextEditingController(
      text: widget.wishlist.wishmakerMessage ?? '',
    );
    _addressController = TextEditingController(
      text: widget.wishlist.shippingAddress ?? '',
    );
    _selectedCityId = widget.wishlist.cityId;

    _loadBlocklist();
    _fetchCities();
  }

  Future<void> _fetchCities() async {
    try {
      final res = await widget.api.get('/discover/cities');
      if (mounted && res is List) {
        setState(() {
          _cities = res.cast<Map<String, dynamic>>();
          if (_selectedCityId != null) {
            final exists = _cities.any((c) => c['slug'].toString() == _selectedCityId);
            if (!exists) _selectedCityId = null;
          }
        });
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _bioController.dispose();
    _addressController.dispose();
    _currentPasscodeController.dispose();
    _passcodeController.dispose();
    _blockEmailController.dispose();
    _blockReasonController.dispose();
    super.dispose();
  }

  Future<void> _loadBlocklist() async {
    setState(() => _blocklistLoading = true);
    try {
      final res = await widget.api.get('/blocklist/${widget.wishlist.id}');
      if (mounted) {
        setState(() => _blocklist = res);
      }
    } catch (_) {
      // ignore
    } finally {
      if (mounted) setState(() => _blocklistLoading = false);
    }
  }

  Future<void> _updateVisibility(String val) async {
    setState(() {
      _visibility = val;
      _saving = true;
    });
    try {
      await widget.api.put(
        '/wishlists/${widget.wishlist.id}',
        body: {'visibility': val},
      );
      widget.onSnack('Visibility updated to $val', isError: false);
      if (widget.onWishlistUpdated != null) {
        widget.onWishlistUpdated!(widget.wishlist.copyWith(visibility: val));
      }
      discoverRefreshSignal.value++;
      widget.onRefresh();
    } catch (_) {
      widget.onSnack('Failed to update visibility', isError: true);
      setState(() => _visibility = widget.wishlist.visibility);
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _setPasscode() async {
    final pc = _passcodeController.text.trim();
    if (pc.isEmpty) return;
    setState(() => _passcodeSaving = true);
    try {
      final body = <String, dynamic>{
        'wishlist_id': widget.wishlist.id,
        'passcode': pc,
      };
      if (widget.wishlist.hasPasscode) {
        body['current_passcode'] = _currentPasscodeController.text.trim();
      }
      await widget.api.post('/passcode/set', body: body);
      _currentPasscodeController.clear();
      _passcodeController.clear();
      widget.onSnack('Passcode saved successfully', isError: false);
      widget.onRefresh();
    } catch (_) {
      widget.onSnack('Failed to save passcode', isError: true);
    } finally {
      setState(() => _passcodeSaving = false);
    }
  }

  Future<void> _clearPasscode() async {
    setState(() => _passcodeSaving = true);
    try {
      final body = <String, dynamic>{
        'wishlist_id': widget.wishlist.id,
        'passcode': '',
      };
      if (widget.wishlist.hasPasscode) {
        body['current_passcode'] = _currentPasscodeController.text.trim();
      }
      await widget.api.post('/passcode/set', body: body);
      _currentPasscodeController.clear();
      widget.onSnack('Passcode removed', isError: false);
      widget.onRefresh();
    } catch (_) {
      widget.onSnack('Failed to remove passcode', isError: true);
    } finally {
      setState(() => _passcodeSaving = false);
    }
  }

  Future<void> _pickAndUploadImage(String fieldName) async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      maxWidth: 1024,
      imageQuality: 85,
    );
    if (picked == null) return;
    setState(() => _saving = true);
    try {
      final url = await widget.api.uploadImage(picked.path);
      await widget.api.put(
        '/wishlists/${widget.wishlist.id}',
        body: {fieldName: url},
      );
      widget.onSnack('Image updated', isError: false);
      if (widget.onWishlistUpdated != null) {
        if (fieldName == 'hero_image_url') {
          widget.onWishlistUpdated!(
            widget.wishlist.copyWith(heroImageUrl: url),
          );
        }
      }
      widget.onRefresh();
    } catch (e) {
      widget.onSnack('Failed to upload image: $e', isError: true);
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _confirmRemoveImage(String fieldName) async {
    final bool? confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          'Remove Image',
          style: AppTheme.inter(18, fontWeight: FontWeight.bold),
        ),
        content: const Text('Are you sure you want to remove the cover image?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Remove'),
          ),
        ],
      ),
    );

    if (confirm == true) {
      _removeImage(fieldName);
    }
  }

  Future<void> _removeImage(String fieldName) async {
    setState(() => _saving = true);
    try {
      await widget.api.put(
        '/wishlists/${widget.wishlist.id}',
        body: {fieldName: ''},
      );
      widget.onSnack('Image removed', isError: false);
      if (widget.onWishlistUpdated != null) {
        if (fieldName == 'hero_image_url') {
          widget.onWishlistUpdated!(
            widget.wishlist.copyWith(nullifyHeroImage: true),
          );
        }
      }
      widget.onRefresh();
    } catch (e) {
      widget.onSnack('Failed to remove image', isError: true);
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _savePublicDetails() async {
    setState(() => _saving = true);
    try {
      await widget.api.put(
        '/wishlists/${widget.wishlist.id}',
        body: {
          'wishmaker_message': _bioController.text.trim(),
          if (_selectedCityId != null) 'city_id': _selectedCityId,
        },
      );
      widget.onSnack('Public details saved', isError: false);
      if (widget.onWishlistUpdated != null) {
        widget.onWishlistUpdated!(
          widget.wishlist.copyWith(cityId: _selectedCityId),
        );
      }
      widget.onRefresh();
    } catch (_) {
      widget.onSnack('Failed to save details', isError: true);
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _saveAddressVault() async {
    setState(() => _saving = true);
    try {
      await widget.api.put(
        '/wishlists/${widget.wishlist.id}',
        body: {
          'shipping_address': _addressController.text.trim(),
          'address_visibility': _addressVisibility,
        },
      );
      widget.onSnack('Address settings saved', isError: false);
      widget.onRefresh();
    } catch (_) {
      widget.onSnack('Failed to save address settings', isError: true);
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _addToBlocklist() async {
    final email = _blockEmailController.text.trim();
    if (email.isEmpty) return;
    setState(() => _blocklistLoading = true);
    try {
      await widget.api.post(
        '/blocklist',
        body: {
          'wishlist_id': widget.wishlist.id,
          'email': email,
          'reason': _blockReasonController.text.trim(),
        },
      );
      _blockEmailController.clear();
      _blockReasonController.clear();
      await _loadBlocklist();
      widget.onSnack('Added to blocklist', isError: false);
    } catch (_) {
      widget.onSnack('Failed to add to blocklist', isError: true);
      setState(() => _blocklistLoading = false);
    }
  }

  Future<void> _removeFromBlocklist(String id) async {
    setState(() => _blocklistLoading = true);
    try {
      await widget.api.delete('/blocklist/$id');
      await _loadBlocklist();
      widget.onSnack('Removed from blocklist', isError: false);
    } catch (_) {
      widget.onSnack('Failed to remove from blocklist', isError: true);
      setState(() => _blocklistLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            const Icon(Icons.security, size: 20, color: AppTheme.primary),
            const SizedBox(width: 8),
            Text('Privacy & trust', style: AppTheme.display(18)),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'Control who can see your wishlist and how your address is shared.',
          style: AppTheme.inter(13, color: AppTheme.ink.withValues(alpha: 0.6)),
        ),
        const SizedBox(height: 16),

        // Visibility
        _buildBox(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Who can view this list', style: AppTheme.display(14)),
              const SizedBox(height: 12),
              Row(
                children: [
                  _segment('public', 'Public', Icons.language),
                  const SizedBox(width: 8),
                  _segment(
                    'unlisted',
                    'Unlisted',
                    Icons.visibility_off_outlined,
                  ),
                  const SizedBox(width: 8),
                  _segment('private', 'Private', Icons.lock_outline),
                ],
              ),
              const SizedBox(height: 12),
              _descriptionText(),
              if (_visibility == 'private') ...[
                const Divider(height: 32),
                Text('Manage Passcode', style: AppTheme.display(14)),
                const SizedBox(height: 8),
                Text(
                  'Guests must enter this passcode to access your private list.',
                  style: AppTheme.inter(
                    12,
                    color: AppTheme.ink.withValues(alpha: 0.6),
                  ),
                ),
                const SizedBox(height: 12),
                if (widget.wishlist.hasPasscode)
                  Row(
                    children: [
                      const Icon(
                        Icons.check_circle,
                        color: Colors.green,
                        size: 16,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Passcode is currently active.',
                        style: AppTheme.inter(13, fontWeight: FontWeight.w600),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: _passcodeSaving ? null : _clearPasscode,
                        child: Text(
                          'Remove',
                          style: AppTheme.inter(14, color: Colors.red),
                        ),
                      ),
                    ],
                  ),
                if (widget.wishlist.hasPasscode)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8.0),
                    child: TextField(
                      controller: _currentPasscodeController,
                      obscureText: true,
                      decoration: const InputDecoration(
                        hintText: 'Enter current passcode',
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 12,
                        ),
                      ),
                    ),
                  ),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _passcodeController,
                        obscureText: true,
                        decoration: const InputDecoration(
                          hintText: 'Enter new passcode',
                          isDense: true,
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 12,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: _passcodeSaving ? null : _setPasscode,
                      style: ElevatedButton.styleFrom(
                        minimumSize: const Size(80, 44),
                      ),
                      child: _passcodeSaving
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text('Save'),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),

        // Public Details
        if (_visibility == 'public') ...[
          const SizedBox(height: 16),
          _buildBox(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Public details (Finishing touches)',
                  style: AppTheme.display(14),
                ),
                const SizedBox(height: 4),
                Text(
                  'This helps guests and searchers find your wishlist.',
                  style: AppTheme.inter(
                    12,
                    color: AppTheme.ink.withValues(alpha: 0.6),
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Cover Image',
                  style: AppTheme.inter(13, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  runSpacing: 12,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    if (widget.wishlist.heroImageUrl != null &&
                        widget.wishlist.heroImageUrl!.isNotEmpty)
                      Stack(
                        clipBehavior: Clip.none,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: Image.network(
                              widget.wishlist.heroImageUrl!,
                              height: 60,
                              width: 90,
                              fit: BoxFit.cover,
                              errorBuilder: (context, error, stackTrace) =>
                                  Container(
                                    height: 60,
                                    width: 90,
                                    color: Colors.grey[200],
                                    child: const Icon(
                                      Icons.broken_image,
                                      color: Colors.grey,
                                    ),
                                  ),
                            ),
                          ),
                          Positioned(
                            top: 2,
                            right: 2,
                            child: GestureDetector(
                              onTap: _saving
                                  ? null
                                  : () => _confirmRemoveImage('hero_image_url'),
                              behavior: HitTestBehavior.opaque,
                              child: Container(
                                padding: const EdgeInsets.all(4),
                                decoration: BoxDecoration(
                                  color: Colors.black.withValues(alpha: 0.7),
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.close,
                                  size: 14,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    if (widget.wishlist.heroImageUrl != null &&
                        widget.wishlist.heroImageUrl!.isNotEmpty)
                    ElevatedButton.icon(
                      onPressed: _saving
                          ? null
                          : () => _pickAndUploadImage('hero_image_url'),
                      icon: const Icon(Icons.upload, size: 16),
                      label: Text(
                        (widget.wishlist.heroImageUrl != null &&
                                widget.wishlist.heroImageUrl!.isNotEmpty)
                            ? 'Change Image'
                            : 'Upload Image',
                      ),
                      style: ElevatedButton.styleFrom(
                        foregroundColor: AppTheme.ink,
                        backgroundColor: AppTheme.cream,
                        elevation: 0,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                if (_cities.isNotEmpty) ...[
                  Text(
                    'Event City',
                    style: AppTheme.inter(13, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    isExpanded: true,
                    initialValue: _selectedCityId,
                    decoration: const InputDecoration(
                      contentPadding: EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 0,
                      ),
                    ),
                    hint: const Text('Select a city'),
                    items: [
                      const DropdownMenuItem<String>(
                        value: null,
                        child: Text('None (Global)'),
                      ),
                      ..._cities.map(
                        (c) => DropdownMenuItem<String>(
                          value: c['slug'].toString(),
                          child: Text(c['name'].toString()),
                        ),
                      ),
                    ],
                    onChanged: (val) {
                      setState(() => _selectedCityId = val);
                    },
                  ),
                  const SizedBox(height: 16),
                ],
                TextField(
                  controller: _bioController,
                  maxLength: 140,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Short Bio',
                    hintText: "E.g., We're so excited to celebrate with you!",
                    alignLabelWithHint: true,
                  ),
                ),
                const SizedBox(height: 12),
                Align(
                  alignment: Alignment.centerRight,
                  child: ElevatedButton(
                    onPressed: _saving ? null : _savePublicDetails,
                    child: _saving
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Save details'),
                  ),
                ),
              ],
            ),
          ),
        ],

        // Address Vault
        const SizedBox(height: 16),
        _buildBox(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(
                    Icons.location_on,
                    size: 18,
                    color: AppTheme.primary,
                  ),
                  const SizedBox(width: 8),
                  Text('Shipping address vault', style: AppTheme.display(14)),
                ],
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _addressController,
                maxLines: 3,
                decoration: const InputDecoration(
                  hintText: 'Your delivery address (optional)',
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Share with gifters:',
                style: AppTheme.inter(13, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                initialValue: _addressVisibility,
                decoration: const InputDecoration(
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 0,
                  ),
                ),
                items: const [
                  DropdownMenuItem(value: 'hidden', child: Text('Keep hidden')),
                  DropdownMenuItem(
                    value: 'on_request',
                    child: Text('Ask for permission'),
                  ),
                  DropdownMenuItem(
                    value: 'auto_share',
                    child: Text('Auto-share to all gifters'),
                  ),
                ],
                onChanged: (v) {
                  if (v != null) setState(() => _addressVisibility = v);
                },
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: ElevatedButton(
                  onPressed: _saving ? null : _saveAddressVault,
                  child: const Text('Save address settings'),
                ),
              ),
            ],
          ),
        ),

        // Blocklist
        const SizedBox(height: 16),
        _buildBox(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.block, size: 18, color: Colors.red),
                  const SizedBox(width: 8),
                  Text('Gifter blocklist', style: AppTheme.display(14)),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'Prevent specific people from claiming gifts on this list.',
                style: AppTheme.inter(
                  12,
                  color: AppTheme.ink.withValues(alpha: 0.6),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _blockEmailController,
                      decoration: const InputDecoration(
                        hintText: 'Email address',
                        isDense: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _blockReasonController,
                      decoration: const InputDecoration(
                        hintText: 'Reason (optional)',
                        isDense: true,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: _blocklistLoading ? null : _addToBlocklist,
                  icon: const Icon(Icons.add, size: 16),
                  label: const Text('Block user'),
                ),
              ),
              if (_blocklist.isNotEmpty) ...[
                const Divider(),
                ..._blocklist.map(
                  (b) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(
                      b['email'] ?? '',
                      style: AppTheme.inter(13, fontWeight: FontWeight.w600),
                    ),
                    subtitle: b['reason'] != null
                        ? Text(b['reason'], style: AppTheme.inter(12))
                        : null,
                    trailing: IconButton(
                      icon: const Icon(
                        Icons.delete_outline,
                        size: 20,
                        color: Colors.red,
                      ),
                      onPressed: _blocklistLoading
                          ? null
                          : () => _removeFromBlocklist(b['id']),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildBox({required Widget child}) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line),
      ),
      child: child,
    );
  }

  Widget _segment(String val, String label, IconData icon) {
    final active = _visibility == val;
    return Expanded(
      child: GestureDetector(
        onTap: active ? null : () => _updateVisibility(val),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeInOut,
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active
                ? AppTheme.primary.withValues(alpha: 0.1)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(
              color: active ? AppTheme.primary : AppTheme.line,
            ),
          ),
          child: Column(
            children: [
              Icon(
                icon,
                size: 18,
                color: active
                    ? AppTheme.primary
                    : AppTheme.ink.withValues(alpha: 0.6),
              ),
              const SizedBox(height: 4),
              AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 200),
                style: GoogleFonts.inter(
                  fontSize: 12,
                  fontWeight: active ? FontWeight.bold : FontWeight.w500,
                  color: active ? AppTheme.primary : AppTheme.ink,
                ),
                child: Text(label),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _descriptionText() {
    String t = '';
    if (_visibility == 'public') {
      t = 'Anyone can discover and view this wishlist';
    }
    if (_visibility == 'unlisted') {
      t = 'Only people with the link can view it';
    }
    if (_visibility == 'private') {
      t = 'Only you and co-hosts can view it';
    }
    return Text(
      t,
      style: AppTheme.inter(12, color: AppTheme.ink.withValues(alpha: 0.6)),
    );
  }
}
