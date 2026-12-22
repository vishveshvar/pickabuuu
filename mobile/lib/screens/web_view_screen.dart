import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../config/app_config.dart';
import '../theme/app_theme.dart';

/// Opens a Pickabuuu web page (About, Pricing, Privacy, etc.) in an in-app
/// WebView — right for low-traffic content pages we don't rebuild natively.
class WebViewScreen extends StatefulWidget {
  final String title;
  final String path; // e.g. '/privacy'
  const WebViewScreen({super.key, required this.title, required this.path});

  @override
  State<WebViewScreen> createState() => _WebViewScreenState();
}

class _WebViewScreenState extends State<WebViewScreen> {
  late final WebViewController _controller;
  int _progress = 0;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController();
    if (!kIsWeb) {
      _controller
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(AppTheme.cream)
        ..setNavigationDelegate(NavigationDelegate(
          onProgress: (p) { if (mounted) setState(() => _progress = p); },
          onPageFinished: (_) { if (mounted) setState(() => _progress = 100); },
        ));
    }
    _controller.loadRequest(Uri.parse('${AppConfig.webAppUrl}${widget.path}'));
  }

  @override
  Widget build(BuildContext context) {
    final showBar = !kIsWeb && _progress < 100;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        bottom: showBar
            ? PreferredSize(
                preferredSize: const Size.fromHeight(2),
                child: LinearProgressIndicator(
                  value: _progress / 100,
                  minHeight: 2,
                  backgroundColor: Colors.transparent,
                  color: AppTheme.accent,
                ),
              )
            : null,
      ),
      backgroundColor: AppTheme.cream,
      body: WebViewWidget(controller: _controller),
    );
  }
}
