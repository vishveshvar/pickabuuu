import 'package:flutter/material.dart';
import '../services/vendor_api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';

class EditVendorProfileScreen extends StatefulWidget {
  final Map<String, dynamic> vendor;

  const EditVendorProfileScreen({super.key, required this.vendor});

  @override
  State<EditVendorProfileScreen> createState() => _EditVendorProfileScreenState();
}

class _EditVendorProfileScreenState extends State<EditVendorProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  
  late TextEditingController _businessNameController;
  late TextEditingController _categoryController;
  late TextEditingController _cityController;
  late TextEditingController _areasServedController;
  late TextEditingController _whatsappController;
  late TextEditingController _websiteController;
  late TextEditingController _instagramController;
  late TextEditingController _aboutController;

  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final v = widget.vendor;
    _businessNameController = TextEditingController(text: v['business_name']?.toString() ?? '');
    _categoryController = TextEditingController(text: v['category']?.toString() ?? '');
    _cityController = TextEditingController(text: v['city']?.toString() ?? '');
    _areasServedController = TextEditingController(text: v['areas_served']?.toString() ?? '');
    _whatsappController = TextEditingController(text: v['whatsapp_number']?.toString() ?? '');
    _websiteController = TextEditingController(text: v['website_url']?.toString() ?? '');
    _instagramController = TextEditingController(text: v['instagram_url']?.toString() ?? '');
    _aboutController = TextEditingController(text: v['about']?.toString() ?? '');
  }

  @override
  void dispose() {
    _businessNameController.dispose();
    _categoryController.dispose();
    _cityController.dispose();
    _areasServedController.dispose();
    _whatsappController.dispose();
    _websiteController.dispose();
    _instagramController.dispose();
    _aboutController.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;
    
    setState(() => _saving = true);
    try {
      final body = {
        'business_name': _businessNameController.text,
        'category': _categoryController.text,
        'city': _cityController.text,
        'areas_served': _areasServedController.text,
        'whatsapp_number': _whatsappController.text,
        'website_url': _websiteController.text,
        'instagram_url': _instagramController.text,
        'about': _aboutController.text,
      };

      await VendorApiClient.instance.put('/vendor/me', body: body);
      
      if (!mounted) return;
      showAppToast(context, 'Profile updated successfully!');
      Navigator.pop(context, true); // Return true to refresh dashboard
    } catch (e) {
      if (mounted) showAppToast(context, 'Failed to update profile.', isError: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        title: const Text('Edit Profile'),
        backgroundColor: Colors.white,
        elevation: 0,
        actions: [
          TextButton(
            onPressed: _saving ? null : _saveProfile,
            child: _saving 
              ? const SizedBox(height: 16, width: 16, child: CircularProgressIndicator(strokeWidth: 2))
              : const Text('Save', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          )
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const SectionHeader(label: 'Basic Info', title: 'Business Details'),
            const SizedBox(height: 16),
            _buildField('Business Name', _businessNameController, required: true),
            _buildField('Category (e.g. Photography, Catering)', _categoryController, required: true),
            _buildField('City', _cityController, required: true),
            _buildField('Areas Served', _areasServedController),
            
            const SizedBox(height: 32),
            const SectionHeader(label: 'Contact', title: 'Contact & Social'),
            const SizedBox(height: 16),
            _buildField('WhatsApp Number', _whatsappController, required: true),
            _buildField('Website URL', _websiteController),
            _buildField('Instagram URL', _instagramController),
            
            const SizedBox(height: 32),
            const SectionHeader(label: 'About', title: 'Business Description'),
            const SizedBox(height: 16),
            TextFormField(
              controller: _aboutController,
              maxLines: 5,
              decoration: InputDecoration(
                labelText: 'About Your Business',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 40),
            
            ElevatedButton(
              onPressed: _saving ? null : _saveProfile,
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(double.infinity, 54),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: _saving 
                ? const CircularProgressIndicator(color: Colors.white)
                : const Text('Save Changes', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _buildField(String label, TextEditingController controller, {bool required = false}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: TextFormField(
        controller: controller,
        decoration: InputDecoration(
          labelText: label,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        ),
        validator: required ? (v) => v == null || v.isEmpty ? 'This field is required' : null : null,
      ),
    );
  }
}
