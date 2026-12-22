const os = require('os');
const fs = require('fs');
const path = require('path');

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const name of Object.keys(interfaces)) {
    const lowerName = name.toLowerCase();
    
    // Ignore virtual, WSL, Hyper-V, VMware, Hotspot, and Bluetooth adapters
    if (
      lowerName.includes('vethernet') ||
      lowerName.includes('virtual') ||
      lowerName.includes('wsl') ||
      lowerName.includes('hyper-v') ||
      lowerName.includes('vmware') ||
      lowerName.includes('vbox') ||
      lowerName.includes('hotspot') ||
      lowerName.includes('bluetooth') ||
      lowerName.includes('loopback')
    ) {
      continue;
    }

    for (const iface of interfaces[name]) {
      if (!iface.internal && iface.family === 'IPv4') {
        candidates.push({ name: lowerName, ip: iface.address });
      }
    }
  }

  // Priority 1: Real Wi-Fi / Wireless adapters
  const wifi = candidates.find(c => c.name.includes('wi-fi') || c.name.includes('wireless') || c.name.includes('wlan'));
  if (wifi) return wifi.ip;

  // Priority 2: Real Physical Ethernet adapters
  const eth = candidates.find(c => c.name.includes('ethernet'));
  if (eth) return eth.ip;

  // Priority 3: Any standard 192.168.x.x or 10.x.x.x LAN IP
  const lan = candidates.find(c => c.ip.startsWith('192.168.') || c.ip.startsWith('10.'));
  if (lan) return lan.ip;

  if (candidates.length > 0) return candidates[0].ip;

  return '192.168.0.111'; // Fallback
}

const ip = getLocalIp();
const content = `// AUTO-GENERATED FILE. DO NOT EDIT.
// This file is updated automatically when you run 'npm run dev' in the backend.
const String localIp = '${ip}';
`;

const targetPath = path.join(__dirname, '../mobile/lib/config/local_ip.dart');
try {
  fs.writeFileSync(targetPath, content, 'utf8');
  console.log('[Dev] Automatically set Mobile App IP to: ' + ip);
} catch (e) {
  console.error('[Dev] Could not write local_ip.dart:', e.message);
}
