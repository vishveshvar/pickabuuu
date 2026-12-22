import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../config/app_config.dart';
import '../theme/app_theme.dart';

/// Loads the real Pickabuuu web app inside a native WebView — the UI is the
/// website, so it always matches the web exactly.
class WebAppScreen extends StatefulWidget {
  final String path;
  const WebAppScreen({super.key, this.path = '/'});

  @override
  State<WebAppScreen> createState() => _WebAppScreenState();
}

class _WebAppScreenState extends State<WebAppScreen> {
  late final WebViewController _controller;
  int _progress = 0;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController();
    // These configuration calls are only supported on mobile (Android/iOS).
    if (!kIsWeb) {
      _controller
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(AppTheme.cream)
        ..setNavigationDelegate(NavigationDelegate(
          onProgress: (p) {
            if (mounted) setState(() => _progress = p);
          },
          onPageFinished: (_) {
            if (mounted) setState(() => _progress = 100);
          },
        ));
    }
    _controller.loadRequest(Uri.parse('${AppConfig.webAppUrl}${widget.path}'));
  }

  @override
  Widget build(BuildContext context) {
    final showBar = !kIsWeb && _progress < 100;
    return PopScope(
      // On web the browser handles back; on mobile we drive the web history.
      canPop: kIsWeb,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop || kIsWeb) return;
        if (await _controller.canGoBack()) {
          await _controller.goBack();
        } else {
          await SystemNavigator.pop(); // nothing to go back to → exit
        }
      },
      child: Scaffold(
        backgroundColor: AppTheme.cream,
        body: SafeArea(
          child: Column(
            children: [
              if (showBar)
                LinearProgressIndicator(
                  value: _progress == 0 ? null : _progress / 100,
                  minHeight: 2.5,
                  color: AppTheme.primary,
                  backgroundColor: Colors.transparent,
                ),
              Expanded(child: WebViewWidget(controller: _controller)),
            ],
          ),
        ),
      ),
    );
  }
}
