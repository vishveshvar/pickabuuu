import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Pickabuuu brand theme — matches the web app exactly.
/// Colours: deep maroon + gold on cream. Fonts: Marcellus (headings),
/// Cormorant Garamond (accent italics), Inter (body) — the same Google Fonts as web.
class AppTheme {
  static const Color primary = Color(0xFF5E0E1B); // maroon  (hsl 351 84% 21%)
  static const Color accent = Color(0xFFC4933A); //  gold    (hsl 39 54% 50%)
  static const Color cream = Color(0xFFF6F1E8); //   background
  static const Color ink = Color(0xFF321A1A); //     body text
  static const Color line = Color(0x1A321A1A); //    subtle borders (10% ink)

  static final TextStyle _marcellusBase = GoogleFonts.marcellus();
  static final TextStyle _cormorantGaramondBase = GoogleFonts.cormorantGaramond();
  static final TextStyle _interBase = GoogleFonts.inter();

  /// Serif heading style (Marcellus) — use for titles to match the web.
  static TextStyle display(double size, {FontWeight fontWeight = FontWeight.w500, Color? color}) =>
      _marcellusBase.copyWith(fontSize: size, fontWeight: fontWeight, color: color ?? ink, height: 1.15);

  /// Italic accent style (Cormorant Garamond) — for flourishes.
  static TextStyle accentFont(double size, {Color? color}) => _cormorantGaramondBase.copyWith(
      fontSize: size, fontStyle: FontStyle.italic, fontWeight: FontWeight.w500, color: color ?? accent);

  /// Body style (Inter)
  static TextStyle inter(double size, {FontWeight fontWeight = FontWeight.normal, Color? color, double? height}) =>
      _interBase.copyWith(fontSize: size, fontWeight: fontWeight, color: color ?? ink, height: height);

  static ThemeData get light {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: primary,
        primary: primary,
        secondary: accent,
        surface: cream,
      ),
      scaffoldBackgroundColor: cream,
    );

    final text = GoogleFonts.interTextTheme(base.textTheme)
        .apply(bodyColor: ink, displayColor: ink)
        .copyWith(
          displayLarge: GoogleFonts.marcellus(fontSize: 40, color: ink, height: 1.1),
          displayMedium: GoogleFonts.marcellus(fontSize: 32, color: ink, height: 1.12),
          displaySmall: GoogleFonts.marcellus(fontSize: 26, color: ink, height: 1.15),
          headlineMedium: GoogleFonts.marcellus(fontSize: 22, color: ink),
          headlineSmall: GoogleFonts.marcellus(fontSize: 20, color: ink),
          titleLarge: GoogleFonts.marcellus(fontSize: 18, color: ink),
        );

    return base.copyWith(
      scaffoldBackgroundColor: cream,
      textTheme: text,
      appBarTheme: AppBarTheme(
        backgroundColor: cream,
        foregroundColor: primary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        titleTextStyle: GoogleFonts.marcellus(color: primary, fontSize: 22),
        iconTheme: const IconThemeData(color: primary),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: cream,
          minimumSize: const Size(0, 52),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
          textStyle: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w600),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: primary,
          textStyle: GoogleFonts.inter(fontWeight: FontWeight.w600),
        ),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: primary,
        foregroundColor: cream,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        labelStyle: GoogleFonts.inter(color: ink.withValues(alpha: 0.7)),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: line)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: line)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: primary, width: 1.5)),
      ),
      dividerColor: line,
    );
  }
}
