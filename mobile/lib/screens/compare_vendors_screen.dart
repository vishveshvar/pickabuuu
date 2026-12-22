import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../models/vendor.dart';
import '../theme/app_theme.dart';
import 'vendor_detail_screen.dart';

class CompareVendorsScreen extends StatelessWidget {
  final List<Vendor> vendors;

  const CompareVendorsScreen({super.key, required this.vendors});

  @override
  Widget build(BuildContext context) {
    if (vendors.length < 2) {
      return Scaffold(
        appBar: AppBar(title: const Text('Compare Vendors')),
        body: const Center(child: Text('Select at least 2 vendors to compare.')),
      );
    }

    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        title: const Text('Compare Vendors'),
        backgroundColor: Colors.white,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SingleChildScrollView(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: DataTable(
              headingRowColor: WidgetStateProperty.all(Colors.white),
              dataRowMinHeight: 60,
              dataRowMaxHeight: double.infinity,
              columnSpacing: 24,
              border: TableBorder.all(color: AppTheme.line, width: 1, borderRadius: BorderRadius.circular(12)),
              columns: [
                const DataColumn(label: Text('Feature', style: TextStyle(fontWeight: FontWeight.bold))),
                ...vendors.map((v) => DataColumn(
                  label: SizedBox(
                    width: 140,
                    child: Text(v.businessName, style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primary), overflow: TextOverflow.ellipsis, maxLines: 2),
                  )
                )),
              ],
              rows: [
                _buildRow('Category', (v) => v.category),
                _buildRow('City', (v) => v.city ?? '-'),
                _buildRow('Areas Served', (v) => v.areasServed ?? '-'),
                _buildRow('Verified', (v) => v.isVerified ? '✅ Yes' : '❌ No'),
                _buildRow('Total Leads', (v) => v.totalLeads.toString()),
                _buildRow('Instagram', (v) => (v.instagramUrl != null && v.instagramUrl!.isNotEmpty) ? '✅ Yes' : '❌ No'),
                _buildRow('Website', (v) => (v.websiteUrl != null && v.websiteUrl!.isNotEmpty) ? '✅ Yes' : '❌ No'),
                
                DataRow(
                  cells: [
                    const DataCell(Text('Action', style: TextStyle(fontWeight: FontWeight.bold))),
                    ...vendors.map((v) => DataCell(
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8.0),
                        child: ElevatedButton(
                          onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => VendorDetailScreen(slug: v.slug))),
                          style: ElevatedButton.styleFrom(minimumSize: const Size(120, 36)),
                          child: const Text('View Profile'),
                        ),
                      )
                    )),
                  ]
                )
              ],
            ),
          ),
        ),
      ),
    );
  }

  DataRow _buildRow(String feature, String Function(Vendor) getValue) {
    return DataRow(
      cells: [
        DataCell(Text(feature, style: const TextStyle(fontWeight: FontWeight.bold))),
        ...vendors.map((v) => DataCell(
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12.0),
            child: SizedBox(
              width: 140,
              child: Text(getValue(v), style: GoogleFonts.inter(fontSize: 13, height: 1.4)),
            ),
          )
        )),
      ]
    );
  }
}
