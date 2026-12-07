# Android (Capacitor) - not built yet

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync
npx cap open android
```
- `capacitor.config.json` is already provided.
- Add `<uses-permission android:name="android.permission.RECORD_AUDIO"/>` in AndroidManifest.xml.
- Web Speech recognition often does NOT work inside Android WebViews. Test on real devices; plan a native speech plugin if it fails. Text input remains the fallback.
- Create app icons and splash screens from public/icons/icon.svg (e.g. with @capacitor/assets).
- Do not ship the VRM in a store build until its licence allows it.
