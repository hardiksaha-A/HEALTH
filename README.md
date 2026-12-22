# Patient Check-in: website + Android app + iOS app (one codebase)

One app, three ways to use it:

| You get | Works on | How |
|---|---|---|
| **Website** (installable, works offline) | Laptop, tablet, phone: Chrome, Edge, Firefox, Safari | `www/` folder, host anywhere |
| **Android app** | Android phones and tablets | APK built by GitHub Actions |
| **iOS app** | iPhone and iPad | Built on a Mac (see "iOS") |

The layout adapts to phone, tablet and laptop screens, supports light and dark mode, and handles notches and landscape.

## 1. Try it on your laptop (2 minutes)
Needs Node 22 or newer.

    npm install
    npm test            # 142 automated checks
    npm run serve       # builds www/ and starts a server

- Laptop: open http://localhost:8080
- Phone or tablet on the same Wi-Fi: open the "Phone/tablet" address printed in the terminal.
  (Over plain http on a local network the website works, but "install" and offline mode need https or localhost.)

## 2. Get the website and apps from GitHub (automatic)
1. Create a GitHub repository and push this folder to the `main` branch.
2. Open the **Actions** tab. The workflow in `.github/workflows/build.yml` runs by itself:
   - `test`: runs the 142 checks
   - `web`: builds the website (artifact **website**)
   - `android`: builds an installable APK (artifact **android-debug**)
   - `ios`: builds an iOS Simulator app (only on a tag or when you press "Run workflow")
3. Download the artifacts from the finished run.

**Make a release:** `git tag v1.0.0` then `git push --tags`. The workflow attaches the website zip and the Android files to a GitHub Release.

**Publish the website on GitHub Pages (optional):** Settings > Pages > Source = "GitHub Actions", then Settings > Secrets and variables > Actions > Variables > add `DEPLOY_PAGES` = `true`. Every push to `main` then updates the site.

**Any other host:** upload the contents of `www/` to Netlify, Vercel, your own server, etc. It is plain static files.

## 3. Install on devices
- **Website as an app:**
  - Chrome / Edge on laptop or Android: use the install icon in the address bar, or menu > "Install app".
  - iPhone / iPad (Safari): Share > "Add to Home Screen".
- **Android APK:** copy `patient-checkin-debug.apk` to the phone and open it (allow "install unknown apps" once). This debug build is for testing only.

## 4. Android: signed build for the Play Store
You need a Google Play Console account. Create a signing key once and keep it safe:

    keytool -genkeypair -v -keystore release.keystore -alias checkin -keyalg RSA -keysize 2048 -validity 10000
    base64 -w0 release.keystore      # on Mac: base64 -i release.keystore

Add these in GitHub > Settings > Secrets and variables > Actions > Secrets:
`ANDROID_KEYSTORE_BASE64` (the base64 text), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
The next run also produces `patient-checkin-release.apk` and `patient-checkin-release.aab` (upload the .aab to Play Console). Never commit the keystore.

## 5. iOS
- GitHub only builds an unsigned **Simulator** app, to prove the project compiles.
- To run on a real iPhone or the App Store you need a **Mac with Xcode** and an **Apple Developer account**:
  `npm install`, `npm run ios:add`, `npm run ios:open`, then choose your team under Signing in Xcode.

## 6. Change the app name, id and icon
- `capacitor.config.json`: set `appId` to your own unique id (for example `in.yourclinic.checkin`) and `appName`. Do this before publishing anywhere.
- Website icons: replace the PNG files in `src/icons/` (192, 512, 512 maskable, 180 px).
- Android/iOS launcher icons use the default Capacitor icon until you add your own (the `@capacitor/assets` tool can generate them from one 1024 px image).
- App version: change `version` in `package.json`.

## 7. Where patient data is stored (IMPORTANT)
This is the **test version**. "Send" saves records in the browser or app storage on that one device (see `STORAGE ADAPTER` in `src/index.html`).
- A patient on one device and a doctor on another will **not** see each other's data until you connect your server.
- The Doctor and Pathology tabs are behind a local password gate (section 7b). It only keeps patients out on a shared device; it is not real security.
- A Content-Security-Policy blocks external scripts and requests. The "Pregnant" option is hidden for male patients.
- A patient can also delete their sent record (and its test bookings) from the thank-you page.
- Do not use real patient data. Real use needs a secure server with sign-in, encryption, and legal and privacy review (for example India's DPDP Act 2023).
To connect a server, replace the methods in the `STORAGE ADAPTER` section with calls to your API, keeping their inputs and outputs: records (`save`, `remove`, `list`, `reviews`, `summaries`, `confirm`), bookings (`saveBooking`, `bookings`, `booking`, `setStatus`, `setResults`, `removeBooking`) and staff accounts (`user`, `saveUser`). Also replace the `auth` object (STAFF LOGIN section) with your server login.

## 7b. Preview and test booking (test mode)
- **Preview before sending:** the patient sees exactly what the doctor will receive and must tap "Send to doctor" there.
- **Book recommended tests:** on the results page the patient ticks tests, chooses home collection or lab visit, a date (tomorrow to 30 days) and a time slot, reviews, and confirms. The lab sees name, age, sex, phone, address (home only), tests, date and slot, not the symptoms. Status flow: Requested > Confirmed > Sample collected > Result ready. The patient can cancel until the sample is collected.
- Bookings live in the same `STORAGE ADAPTER` (`saveBooking`, `bookings`, `booking`, `setStatus`, `setResults`, `removeBooking`). - **Pathology tab:** staff confirm or re-slot bookings, mark samples collected, enter results and mark them ready; results appear in the doctor's patient view.
- **Staff passwords (test mode):** Doctor and Pathology each have their own password, created on first use (8+ characters, salted PBKDF2 hash). 5 wrong tries lock the account for 10 minutes; staff are logged out after 10 idle minutes, on Log out, or when the Patient form tab is used. This is only a gate on one device: for real use replace the `auth` object with your server login and keep data on the server.

## 8. What was tested, and what was not
Tested here: all 142 automated checks; the web build and server (pages, manifest, service worker, icons); the service-worker version stamp; creation and sync of the Android and iOS projects with Capacitor; the workflow file (YAML parse and the actionlint checker).
**Not tested here:** the actual Android compile (needs the Android SDK), the Xcode build, real phones and tablets, GitHub Pages deployment, app signing. The first GitHub run may need small fixes. If a job fails, open it, copy the red error text, and send it to me.

## Project layout
    src/                 the app (index.html), manifest, service worker, icons
    scripts/build.js     copies src to www and stamps the offline-cache version
    scripts/serve.js     small test server (laptop, phone, tablet)
    tests/test.js        142 automated checks (simulated browser)
    capacitor.config.json  native app settings
    .github/workflows/build.yml  the build pipeline

## Browser and device support
Current Chrome, Edge, Firefox and Safari (Safari 14.1 or newer); Android 7 or newer with an updated WebView; iOS 15 or newer.
Not built yet: voice input and read-aloud, report uploads, Ayurveda mode, AI-written summary, ABHA / ABDM integration.
