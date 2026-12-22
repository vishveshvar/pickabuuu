import 'package:flutter_test/flutter_test.dart';
import 'package:pickabuuu/config/app_config.dart';
import 'package:pickabuuu/theme/app_theme.dart';

void main() {
  test('web app URL is configured', () {
    expect(AppConfig.webAppUrl, startsWith('http'));
  });

  test('brand theme uses Material 3', () {
    expect(AppTheme.light.useMaterial3, isTrue);
  });
}
