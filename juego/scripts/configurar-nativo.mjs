// Escribe el ID de app de AdMob y los permisos de anuncios en los proyectos
// nativos generados por Capacitor. Se puede correr varias veces sin duplicar.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';

const ids = JSON.parse(readFileSync(new URL('../admob-app-ids.json', import.meta.url)));
const raiz = new URL('..', import.meta.url).pathname;

const manifest = raiz + 'android/app/src/main/AndroidManifest.xml';
if (existsSync(manifest)) {
  let xml = readFileSync(manifest, 'utf8');
  const meta = `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ids.android}"/>`;
  if (xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    xml = xml.replace(/<meta-data android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/, meta);
  } else {
    xml = xml.replace(/(<application[^>]*>)/, `$1\n        ${meta}`);
  }
  writeFileSync(manifest, xml);
  console.log('Android: ID de AdMob escrito en AndroidManifest.xml');
}

const plist = raiz + 'ios/App/App/Info.plist';
if (existsSync(plist)) {
  let xml = readFileSync(plist, 'utf8');
  const set = (key, value) => {
    const re = new RegExp(`\\t<key>${key}</key>\\n\\t(<string>[^<]*</string>|<array>[\\s\\S]*?</array>)\\n`);
    const entry = `\t<key>${key}</key>\n\t${value}\n`;
    xml = re.test(xml) ? xml.replace(re, entry) : xml.replace(/<\/dict>\s*<\/plist>\s*$/, `${entry}</dict>\n</plist>\n`);
  };
  set('GADApplicationIdentifier', `<string>${ids.ios}</string>`);
  set('NSUserTrackingUsageDescription', '<string>Usamos este permiso solo para mostrarte anuncios más relevantes. El juego funciona igual si no lo aceptás.</string>');
  // Red de SKAdNetwork de Google. Para mediación con otras redes, agregá sus ID.
  set('SKAdNetworkItems', '<array>\n\t\t<dict>\n\t\t\t<key>SKAdNetworkIdentifier</key>\n\t\t\t<string>cstr6suwn9.skadnetwork</string>\n\t\t</dict>\n\t</array>');
  writeFileSync(plist, xml);
  console.log('iOS: ID de AdMob, permiso ATT y SKAdNetwork escritos en Info.plist');
}
