# Dhal (ঢাল): ad blocker for Android

A small Android app (8.0 and later, no root) that blocks ads and trackers for the whole phone, plus a built-in
browser that also removes ads from inside web pages. English and Bengali. No account, no server of its own, no
analytics.

This is a separate Gradle build. It shares only the version catalog (`../gradle/libs.versions.toml`) and the wrapper
with the Hayat app in the rest of the repository.

## What it does

| Part | How it blocks |
|---|---|
| Shield (all apps) | A local VPN that receives only DNS lookups. Names on the blocklists are answered with `0.0.0.0`, including names that hide behind a CNAME. All other traffic bypasses the app. |
| Browser | Checks every request against EasyList and the domain lists, hides ad boxes, stops pop-ups and links to ad domains, and strips ads from YouTube's player data. |
| Lists | A bundled base list works offline from the first start; the rest is downloaded daily. Betting and adult lists are optional. Own block and allow rules always win. |
| Strict mode | Also catches apps that use a public DNS server directly, and blocks well-known DNS-over-HTTPS hosts. |

## What it cannot do

- **Ads inside the YouTube, Facebook, Instagram and TikTok apps.** They come from the same addresses as the content.
  Open those sites in the built-in browser instead; that is best effort because the sites change often.
- **Work next to another VPN.** Android runs one at a time.
- **Work with a fixed Private DNS host** (Settings → Network → Private DNS). The home screen warns about it. The
  "Automatic" setting is fine.
- **Encrypt lookups.** They go to the network's own DNS server, or the chosen one, as plain DNS.
- **Work with "Block connections without VPN".** Only DNS goes through the app, so Android would cut everything else.
- **Be published on Google Play.** Its VpnService policy does not allow blocking other apps' ads. Share the APK.

## Build

Needs JDK 17+ and the Android SDK (`ANDROID_HOME` or `adblock/local.properties`). From the repository root:

```bash
./gradlew -p adblock :app:assembleDebug          # adblock/app/build/outputs/apk/debug/
./gradlew -p adblock :app:testDebugUnitTest :app:lintDebug
./gradlew -p adblock :app:assembleRelease        # unsigned unless a key is configured
```

To sign releases, create `adblock/keystore.properties` (ignored by git) with `storeFile`, `storePassword`, `keyAlias`
and `keyPassword`. Keep that key: Android only installs an update that is signed with the same one. For a quick try-out
build, `-PdebugSignedRelease` signs with the local debug key instead.

Optional test inputs:

- `-PscreenshotsDir=/abs/path` saves a picture of every screen in both languages.
- `-PeasylistDir=/abs/path` parses a real copy of EasyList (`*.txt`) and measures matching speed.

## Where things are

`app/src/main/kotlin/com/dhal/app/`

- `vpn/`: the VPN service, the tunnel, the network below it, notification, quick settings tile, start after reboot
- `dns/`: DNS messages, IP packets, upstream lookups and the engine that decides
- `filter/`: compact domain sets and list parsing
- `lists/`: list sources, download, daily update
- `browser/`: EasyList rules, element hiding, WebView; `assets/page_script.js` runs inside pages
- `data/`: settings and statistics; `ui/`: Compose screens

If the app's process is killed, the filter comes back when the app is opened, and otherwise through a check every
15 minutes (`vpn/Restore.kt`). Android's own "Always-on VPN" setting for Dhal should do the same sooner (not tested).

The activity log lives in memory only. Daily totals and settings are stored on the phone and are not backed up.

## Tested

JVM and Robolectric tests, lint, and by hand on an Android 14 emulator (partly the debug, partly the release build): the VPN
permission dialog, on, off, pause, blocked and allowed lookups, CNAME, TCP fallback, strict mode, excluded apps, own
rules, network loss, app update, phone restart, and recovery after the process was killed. Page filtering was checked
with real EasyList rules in desktop Chromium against test pages.

**Not tested:** a physical phone, pages in the built-in browser on Android (WebView itself, also in Android's own test
app, crashes on the software-emulated CPU that was available), the live YouTube and Facebook sites, and battery managers
of phone makers.

## Lists and licences

| List | Licence | Shipped in the APK |
|---|---|---|
| [StevenBlack/hosts](https://github.com/StevenBlack/hosts) | MIT | yes |
| [HaGeZi DNS blocklists](https://github.com/hagezi/dns-blocklists) | GPL-3.0 | no, downloaded by the app |
| [EasyList](https://easylist.to) | GPL-3.0 or CC BY-SA 3.0 | no, downloaded by the app |
| Plus Jakarta Sans, Noto Sans Bengali | OFL 1.1 | yes |
