import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:image_cropper/image_cropper.dart';
import 'package:flutter_image_compress/flutter_image_compress.dart';
import '../services/api_client.dart';
import '../models/wish_item.dart';
import '../widgets/app_widgets.dart';
import '../theme/app_theme.dart';
import '../config/app_config.dart';

const _categories = <(String, String)>[
  ('fashion', 'Fashion & Clothing'),
  ('footwear', 'Footwear'),
  ('beauty', 'Beauty & Skincare'),
  ('electronics', 'Electronics & Gadgets'),
  ('books', 'Books & Stationery'),
  ('home', 'Home & Kitchen'),
  ('toys', 'Toys & Games'),
  ('sports', 'Sports & Fitness'),
  ('food', 'Food & Beverages'),
  ('jewellery', 'Jewellery & Accessories'),
  ('gaming', 'Gaming'),
  ('experiences', 'Experiences & Activities'),
  ('cash', 'Cash / Gold Contribution'),
  ('gift_cards', 'Gift Cards'),
  ('other', 'Other'),
];

const _priorities = <(String, String)>[
  ('most_wanted', 'Most Wanted'),
  ('would_love', 'Would Love It'),
  ('nice_to_have', 'Nice to Have'),
];

/// Add a new item, or edit an existing one with full Web-parity options.
class AddItemScreen extends StatefulWidget {
  final String wishlistId;
  final WishItem? existing;
  final String? initialLink;
  const AddItemScreen({super.key, required this.wishlistId, this.existing, this.initialLink});

  bool get isEdit => existing != null;

  @override
  State<AddItemScreen> createState() => _AddItemScreenState();
}

class _AddItemScreenState extends State<AddItemScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _imageUrl;
  late final TextEditingController _cost;
  late final TextEditingController _link;
  late final TextEditingController _targetAmount;
  late final TextEditingController _itemStory;
  late final TextEditingController _description;

  String? _category;
  late String _priority;
  late int _quantity;
  late bool _isGroupGift;
  late bool _alreadyOwned;

  bool _saving = false;
  bool _previewLoading = false;
  bool _uploadingImage = false;
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _name = TextEditingController(text: e?.name ?? '');
    _imageUrl = TextEditingController(text: e?.imageUrl ?? '');
    _cost = TextEditingController(text: e?.cost != null ? e!.cost!.toStringAsFixed(0) : '');
    _link = TextEditingController(text: e?.externalLink ?? widget.initialLink ?? '');
    _targetAmount = TextEditingController(text: e?.groupTarget != null ? e!.groupTarget!.toStringAsFixed(0) : '');
    _itemStory = TextEditingController(text: e?.itemStory ?? '');
    _description = TextEditingController(text: e?.description ?? '');

    _category = e?.category;
    _priority = e?.priority ?? 'would_love';
    _quantity = e?.quantity ?? 1;
    _isGroupGift = e?.isGroupGift ?? false;
    _alreadyOwned = e?.alreadyOwned ?? false;

    _link.addListener(_onLinkChanged);
    if (!widget.isEdit && widget.initialLink != null && widget.initialLink!.isNotEmpty) {
      _fetchPreview(widget.initialLink!);
    }
  }

  void _onLinkChanged() {
    _debounce?.cancel();
    final url = _link.text.trim();
    if (url.isEmpty || !url.startsWith(RegExp(r'https?://', caseSensitive: false))) return;
    _debounce = Timer(const Duration(milliseconds: 700), () => _fetchPreview(url));
  }

  Future<void> _fetchPreview(String url) async {
    if (!mounted) return;
    setState(() => _previewLoading = true);
    try {
      final res = await ApiClient.instance.post('/link-preview', body: {'url': url});
      if (!mounted) return;
      if (res is Map) {
        if (_name.text.trim().isEmpty && res['title'] != null) {
          _name.text = res['title'].toString().trim();
        }
        if (_imageUrl.text.trim().isEmpty && res['image'] != null) {
          _imageUrl.text = res['image'].toString().trim();
        }
        if (_cost.text.trim().isEmpty && res['price'] != null) {
          _cost.text = res['price'].toString().trim();
        }
        setState(() {});
      }
    } catch (_) {
      // ignore preview errors
    } finally {
      if (mounted) setState(() => _previewLoading = false);
    }
  }

  Future<void> _pickImage() async {
    try {
      final picked = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (picked == null) return;
      final finalPath = await _cropAndCompress(picked.path);
      if (finalPath == null) return;

      setState(() => _uploadingImage = true);
      final url = await ApiClient.instance.uploadImage(finalPath);
      if (url.isNotEmpty && mounted) {
        _imageUrl.text = AppConfig.fixUrl(url);
        setState(() {});
      }
    } on ApiException catch (e) {
      if (mounted) _snack(e.message);
    } catch (e) {
      if (mounted) _snack('Upload failed: $e');
    } finally {
      if (mounted) setState(() => _uploadingImage = false);
    }
  }

  Future<String?> _cropAndCompress(String sourcePath) async {
    try {
      final cropped = await ImageCropper().cropImage(
        sourcePath: sourcePath,
        compressFormat: ImageCompressFormat.jpg,
        compressQuality: 85,
        uiSettings: [
          AndroidUiSettings(
            toolbarTitle: 'Crop Picture',
            toolbarColor: AppTheme.primary,
            toolbarWidgetColor: Colors.white,
            initAspectRatio: CropAspectRatioPreset.original,
            lockAspectRatio: false,
          ),
          IOSUiSettings(
            title: 'Crop Picture',
          ),
        ],
      );
      if (cropped == null) return null;

      File file = File(cropped.path);
      try {
        int quality = 85;
        while (await file.length() > 1000000 && quality > 10) {
          quality -= 15;
          final outPath = '${file.parent.path}/compressed_${DateTime.now().millisecondsSinceEpoch}.jpg';
          final comp = await FlutterImageCompress.compressAndGetFile(
            file.absolute.path,
            outPath,
            quality: quality,
          );
          if (comp != null) {
            file = File(comp.path);
          } else {
            break;
          }
        }
      } catch (_) {
        // Fall back to cropped picture if compress error occurs
      }
      return file.path;
    } catch (_) {
      // Fall back to original picked path if cropper is not compiled/available
      return sourcePath;
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _name.dispose();
    _imageUrl.dispose();
    _cost.dispose();
    _link.dispose();
    _targetAmount.dispose();
    _itemStory.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    if (_isGroupGift && (_cost.text.trim().isEmpty || (double.tryParse(_cost.text.trim()) ?? 0) <= 0)) {
      _snack('Add a cost. Group gifts need a target amount.');
      return;
    }
    setState(() => _saving = true);

    final rawLink = _link.text.trim();
    final normLink = rawLink.isNotEmpty
        ? (rawLink.startsWith(RegExp(r'https?://', caseSensitive: false)) ? rawLink : 'https://$rawLink')
        : null;

    final body = {
      'name': _name.text.trim(),
      'category': _category,
      'description': _description.text.trim().isEmpty ? null : _description.text.trim(),
      'item_story': _itemStory.text.trim().isEmpty ? null : _itemStory.text.trim(),
      'external_link': normLink,
      'image_url': _imageUrl.text.trim().isEmpty ? null : _imageUrl.text.trim(),
      'cost': _cost.text.trim().isEmpty ? null : double.tryParse(_cost.text.trim()),
      'priority': _priority,
      'quantity': _quantity,
      'is_group_gift': _isGroupGift,
      'group_gift_target_amount': _targetAmount.text.trim().isEmpty ? null : double.tryParse(_targetAmount.text.trim()),
      'already_owned': _alreadyOwned,
    };

    try {
      if (widget.isEdit) {
        await ApiClient.instance.put('/wish-items/${widget.existing!.id}', body: body);
      } else {
        await ApiClient.instance.post('/wish-items', body: {'wishlist_id': widget.wishlistId, ...body});
      }
      if (mounted) {
        showAppToast(context, widget.isEdit ? 'Wish updated' : 'Wish added');
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      _snack(e.message);
    } catch (_) {
      _snack('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _snack(String m) {
    if (!mounted) return;
    showAppToast(context, m, isError: true);
  }

  void _openAiSuggestions() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => _AiGiftSuggestionsSheet(
        wishlistId: widget.wishlistId,
        onSelect: (name, category, cost, desc) {
          setState(() {
            _name.text = name;
            if (category != null && category.isNotEmpty) {
              final match = _categories.where((c) => c.$1 == category || c.$2.toLowerCase().contains(category.toLowerCase()));
              if (match.isNotEmpty) _category = match.first.$1;
            }
            if (cost != null && cost > 0) _cost.text = cost.toStringAsFixed(0);
            if (desc != null && desc.isNotEmpty) _description.text = desc;
          });
          showAppToast(context, 'Filled from AI suggestion!');
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(widget.isEdit ? 'Edit wish' : 'Add a wish', style: AppTheme.display(20)),
        centerTitle: false,
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: AppTheme.ink,
        actions: [
          IconButton(
            onPressed: _openAiSuggestions,
            icon: const Icon(Icons.auto_awesome, color: AppTheme.accent),
            tooltip: 'AI Gift Ideas',
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // AI Assistant Banner
                InkWell(
                  onTap: _openAiSuggestions,
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: AppTheme.accent.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppTheme.accent.withValues(alpha: 0.3)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.auto_awesome, color: AppTheme.accent, size: 20),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Need inspiration? Tap for AI Gift Ideas',
                            style: GoogleFonts.inter(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.ink,
                            ),
                          ),
                        ),
                        const Icon(Icons.chevron_right, size: 18, color: AppTheme.accent),
                      ],
                    ),
                  ),
                ),

                // 1. Item Name *
                TextFormField(
                  controller: _name,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Item name *',
                    hintText: 'Linen blazer',
                  ),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter an item name' : null,
                ),
                const SizedBox(height: 16),

                // 2. Image URL / Upload / Preview
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: TextFormField(
                        controller: _imageUrl,
                        keyboardType: TextInputType.url,
                        decoration: const InputDecoration(
                          labelText: 'Image (URL)',
                          hintText: 'https://...',
                        ),
                        onChanged: (_) => setState(() {}),
                      ),
                    ),
                    const SizedBox(width: 10),
                    SizedBox(
                      height: 54,
                      child: OutlinedButton.icon(
                        onPressed: _uploadingImage ? null : _pickImage,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppTheme.primary,
                          side: const BorderSide(color: AppTheme.primary),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                        ),
                        icon: _uploadingImage
                            ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                            : const Icon(Icons.photo_library_outlined, size: 20),
                        label: Text(_uploadingImage ? 'Uploading…' : 'Upload', style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600)),
                      ),
                    ),
                  ],
                ),
                if (_imageUrl.text.trim().isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Stack(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: SizedBox(
                          height: 160,
                          width: double.infinity,
                          child: Image.network(
                            AppConfig.fixUrl(_imageUrl.text.trim()),
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) => Container(
                              color: AppTheme.cream,
                              child: const Center(
                                child: Text('Invalid image URL', style: TextStyle(fontSize: 12)),
                              ),
                            ),
                          ),
                        ),
                      ),
                      Positioned(
                        top: 8,
                        right: 8,
                        child: Material(
                          color: Colors.black54,
                          shape: const CircleBorder(),
                          child: IconButton(
                            icon: const Icon(Icons.close, color: Colors.white, size: 18),
                            onPressed: () {
                              _imageUrl.clear();
                              setState(() {});
                            },
                            constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                            padding: EdgeInsets.zero,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 16),

                // 3. Category & Priority side-by-side
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _category,
                        decoration: const InputDecoration(labelText: 'Category'),
                        hint: const Text('Pick one'),
                        isExpanded: true,
                        items: _categories
                            .map((e) => DropdownMenuItem(value: e.$1, child: Text(e.$2, maxLines: 1, overflow: TextOverflow.ellipsis)))
                            .toList(),
                        onChanged: (v) => setState(() => _category = v),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _priority,
                        decoration: const InputDecoration(labelText: 'Priority'),
                        isExpanded: true,
                        items: _priorities
                            .map((e) => DropdownMenuItem(value: e.$1, child: Text(e.$2, maxLines: 1, overflow: TextOverflow.ellipsis)))
                            .toList(),
                        onChanged: (v) => setState(() => _priority = v ?? 'would_love'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                // 4. Product Link (optional)
                TextFormField(
                  controller: _link,
                  keyboardType: TextInputType.url,
                  decoration: const InputDecoration(
                    labelText: 'Product link (optional)',
                    hintText: 'https://...',
                  ),
                ),
                if (_previewLoading)
                  Padding(
                    padding: const EdgeInsets.only(top: 4, left: 4),
                    child: Text('Fetching preview…', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.primary)),
                  ),
                const SizedBox(height: 16),

                // 5. Approximate Price (₹) & Quantity
                Row(
                  children: [
                    Expanded(
                      child: TextFormField(
                        controller: _cost,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'Approximate price (₹)'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Quantity', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w500, color: AppTheme.ink.withValues(alpha: 0.7))),
                          const SizedBox(height: 4),
                          Container(
                            height: 52,
                            decoration: BoxDecoration(
                              border: Border.all(color: AppTheme.line),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                              children: [
                                IconButton(
                                  onPressed: _quantity > 1 ? () => setState(() => _quantity--) : null,
                                  icon: const Icon(Icons.remove, size: 18),
                                ),
                                Text('$_quantity', style: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w600)),
                                IconButton(
                                  onPressed: _quantity < 99 ? () => setState(() => _quantity++) : null,
                                  icon: const Icon(Icons.add, size: 18),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                // 6. Cash pool (group gift) switch
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.cream.withValues(alpha: 0.5),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Cash pool (group gift)', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 14)),
                            const SizedBox(height: 2),
                            Text('Friends pool money toward a target', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                          ],
                        ),
                      ),
                      Switch(
                        value: _isGroupGift,
                        activeThumbColor: AppTheme.primary,
                        onChanged: (v) => setState(() => _isGroupGift = v),
                      ),
                    ],
                  ),
                ),
                if (_isGroupGift) ...[
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _targetAmount,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    decoration: const InputDecoration(labelText: 'Target amount (₹)'),
                  ),
                ],
                const SizedBox(height: 16),

                // 7. Why I want this (optional)
                TextFormField(
                  controller: _itemStory,
                  maxLines: 2,
                  maxLength: 500,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Why I want this (optional)',
                    hintText: 'A short story shown to your gifters.',
                  ),
                ),
                const SizedBox(height: 16),

                // 8. Notes for gifter
                TextFormField(
                  controller: _description,
                  maxLines: 2,
                  maxLength: 500,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Notes for gifter (size, colour, variant…)',
                    hintText: 'Shown to gifters — e.g. Size M, navy blue, the 256GB version.',
                  ),
                ),
                const SizedBox(height: 16),

                // 9. Already own this switch
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.cream.withValues(alpha: 0.3),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Already own this', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 14)),
                            const SizedBox(height: 2),
                            Text('Greys it out so no one gifts a duplicate', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                          ],
                        ),
                      ),
                      Switch(
                        value: _alreadyOwned,
                        activeThumbColor: AppTheme.primary,
                        onChanged: (v) => setState(() => _alreadyOwned = v),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),

                // 10. Save / Add Button
                ElevatedButton(
                  onPressed: _saving ? null : _save,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: Colors.white,
                    minimumSize: const Size(0, 50),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                  child: _saving
                      ? const SizedBox(height: 22, width: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(widget.isEdit ? 'Save changes' : 'Add to my list', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
                ),
                const SizedBox(height: 32),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AiGiftSuggestionsSheet extends StatefulWidget {
  final String wishlistId;
  final Function(String name, String? category, double? cost, String? desc) onSelect;
  const _AiGiftSuggestionsSheet({required this.wishlistId, required this.onSelect});

  @override
  State<_AiGiftSuggestionsSheet> createState() => _AiGiftSuggestionsSheetState();
}

class _AiGiftSuggestionsSheetState extends State<_AiGiftSuggestionsSheet> {
  final _hintController = TextEditingController();
  final _budgetController = TextEditingController();
  bool _loading = true;
  List<dynamic> _suggestions = [];
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  @override
  void dispose() {
    _hintController.dispose();
    _budgetController.dispose();
    super.dispose();
  }

  Future<void> _fetch() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ApiClient.instance.post('/gift-suggest', body: {
        'count': 6,
        if (_hintController.text.trim().isNotEmpty) 'recipient_hint': _hintController.text.trim(),
        if (_budgetController.text.trim().isNotEmpty) 'budget': double.tryParse(_budgetController.text.trim()),
      });
      final list = (res is Map ? res['suggestions'] : res) as List? ?? [];
      if (mounted) {
        setState(() {
          _suggestions = list;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = '$e';
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(context).viewInsets.bottom + 24),
      constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              height: 4,
              width: 40,
              decoration: BoxDecoration(
                color: AppTheme.ink.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.accent.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.auto_awesome, color: AppTheme.accent, size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('AI Gift Assistant', style: AppTheme.display(18)),
                    Text(
                      'Personalized gift recommendations',
                      style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6)),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Optional prompt filter input
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _hintController,
                  decoration: InputDecoration(
                    hintText: 'e.g. loves coffee, gamer…',
                    hintStyle: const TextStyle(fontSize: 13),
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: _loading ? null : _fetch,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primary,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: const Text('Generate', style: TextStyle(fontSize: 13)),
              ),
            ],
          ),
          const SizedBox(height: 16),

          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(child: CircularProgressIndicator(color: AppTheme.primary)),
            )
          else if (_error != null)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Center(
                child: Column(
                  children: [
                    Text('Could not load suggestions', style: GoogleFonts.inter(color: Colors.red)),
                    const SizedBox(height: 8),
                    TextButton(onPressed: _fetch, child: const Text('Retry')),
                  ],
                ),
              ),
            )
          else if (_suggestions.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 24),
              child: Center(child: Text('No suggestions found. Try another prompt!')),
            )
          else
            Flexible(
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: _suggestions.length,
                separatorBuilder: (_, _) => const SizedBox(height: 10),
                itemBuilder: (ctx, i) {
                  final s = _suggestions[i] is Map ? _suggestions[i] : {};
                  final name = s['name']?.toString() ?? 'Gift Item';
                  final desc = s['description']?.toString() ?? '';
                  final cost = (s['estimated_cost_inr'] is num) ? (s['estimated_cost_inr'] as num).toDouble() : null;
                  final category = s['category']?.toString();

                  return InkWell(
                    onTap: () {
                      Navigator.of(context).pop();
                      widget.onSelect(name, category, cost, desc);
                    },
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        border: Border.all(color: AppTheme.line),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(name, style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 14)),
                                if (desc.isNotEmpty) ...[
                                  const SizedBox(height: 2),
                                  Text(desc, maxLines: 2, overflow: TextOverflow.ellipsis, style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                                ],
                                if (cost != null && cost > 0) ...[
                                  const SizedBox(height: 4),
                                  Text('~ ₹${cost.toStringAsFixed(0)}', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.primary)),
                                ],
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Icon(Icons.add_circle_outline, color: AppTheme.primary),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}
