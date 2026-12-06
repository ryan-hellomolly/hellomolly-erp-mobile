# Hello Molly ERP Mobile

An Expo SDK 58 / React Native client for Hello Molly ERP on iOS and Android. The current build supports password sign-in and sign-out, a read-only personal task list, and sample order or style lookup by Code 128 label or typed code.

The app uses the existing ERP backend and its permissions. Google SSO is available in a configured native build. Password sign-in is visible on the login page. The ERP backend decides which accounts may sign in with a password; deployed staff accounts generally require Google SSO. Release builds only send passwords over HTTPS.

## Local setup

Use Node.js 24 and npm 11 to match the ERP development environment. For a local ERP backend, also install Docker Desktop and check out the backend revision that includes mobile authentication, tasks, and sample scan access.

```bash
git clone https://github.com/ryan-hellomolly/hellomolly-erp-mobile.git
cd hellomolly-erp-mobile
npm ci
```

In a separate terminal, from the **ERP backend** repository, follow its README. For a fresh local environment:

```bash
cp .env.example .env
npm ci
npm run infra:up
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

If your backend already has a configured `.env` and seeded database, keep them and start the infrastructure and dev server. The examples below assume the backend listens on port `3000`. The local seed administrator is `admin@hellomolly.com.au`; use the password configured as `SEED_ADMIN_PASSWORD` in the **backend** environment. Use a restricted test account to verify permissions after the initial smoke test.

## Run on a physical iPhone with Expo Go

1. Install an Expo Go version compatible with SDK 58. Connect your iPhone and Mac to the same Wi-Fi network.
2. Find the Mac's LAN IP in **System Settings → Wi-Fi → Details → TCP/IP**. In iPhone Safari, open `http://<mac-lan-ip>:3000/login` to confirm the ERP is reachable.
3. Sign in to the same Expo account in the CLI and in Expo Go. The Expo account opens the development app; the ERP test account signs in inside it.
4. Start Expo from the mobile repository, replacing the example IP with your Mac's actual address. Scan the QR code with the iPhone Camera app.

```bash
npx expo login
npx expo whoami
EXPO_PUBLIC_ERP_URL=http://192.168.1.42:3000 npx expo start --go
```

No paid Apple Developer membership is needed for this Expo Go workflow. See [Expo Go sign-in requirements](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/) and [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/).

## Other development targets

| Target                                                      | Start command                                                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| iOS Simulator (requires Xcode and an iOS simulator runtime) | `EXPO_PUBLIC_ERP_URL=http://localhost:3000 npm run ios`                                            |
| Android Studio emulator                                     | `EXPO_PUBLIC_ERP_URL=http://10.0.2.2:3000 npm run android`                                         |
| Physical Android with Expo Go                               | `EXPO_PUBLIC_ERP_URL=http://192.168.1.42:3000 npx expo start --go` and scan the QR code in Expo Go |

To keep the URL across sessions, set `EXPO_PUBLIC_ERP_URL=http://192.168.1.42:3000` in a local `.env.local` file in the mobile repository. Restart Expo after changing the URL. Use HTTPS for a shared test environment. `EXPO_PUBLIC_` values are bundled with the app, so keep passwords, signing keys, and tokens out of them.

## Google sign-in on a native build

Set `EXPO_PUBLIC_ERP_URL` to the HTTPS ERP origin configured in the backend's `APP_URL`. Set `ERP_IOS_BUNDLE_ID` or `ERP_ANDROID_PACKAGE` to the signed app's identifier before generating a native build. The Expo config registers the HTTPS return link at `/mobile/auth/return`.

The ERP host must serve an Apple App Site Association file for your signed app's team and bundle ID, and an Android `/.well-known/assetlinks.json` file for the package and signing certificate. Configure the backend Google provider and its existing callback. iOS HTTPS authentication-session callbacks require iOS 17.4 or later.

Use `npx expo run:ios` or `npx expo run:android` for a local native build. Verify the Google flow with an authorised company account, then close and reopen the app to check session restoration. Expo Go can preview the screens and run the password smoke test.

## Smoke test

1. Open **Sign in with email and password**, then sign in with the ERP test account. Confirm the app shows the account's name from `GET /api/auth/me`.
2. Open the **Tasks** tab. Use an account that owns an unfinished sample or order scheduling task due within the displayed window to verify its document code, node name, and planned date. An account with access but no matching tasks sees an empty list.
3. Open the **Search** tab and type a known sample order or style code. Then open the **Scan** tab, grant camera access and scan a printed ERP Code 128 label. Open **View details** on the result. Use a label from the ERP environment you are connected to. Compare the order and transfer status with the web ERP.
4. Sign out and confirm the sign-in screen returns. Repeat the task and scan checks with an account missing the relevant permissions and confirm access is denied.

| API                               | Purpose                                 |
| --------------------------------- | --------------------------------------- |
| `POST /api/mobile/auth/login`     | ERP password sign-in                    |
| `GET /api/auth/me`                | Verify the signed-in account            |
| `GET /api/mobile/tasks`           | Load the current user's workbench tasks |
| `GET /api/sampling/scan?code=...` | Look up a sample order or style         |
| `POST /api/mobile/auth/logout`    | Revoke the mobile session               |

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
npx expo export --platform ios --platform android
```

Expo export checks the JavaScript bundles for both platforms. Use Expo Go and a physical label to verify camera behaviour on a device.

## Troubleshooting

- **Expo Go asks you to sign in.** Run `npx expo whoami`, match that account in Expo Go, and restart the development server if you changed accounts.
- **Expo Go cannot connect.** Check Wi-Fi, iOS Local Network permission for Expo Go, and the Mac firewall. A Wi-Fi network that isolates devices can also prevent the connection.
- **The app opens but ERP sign-in fails.** Check the ERP URL from the phone's browser. On a physical device, `localhost` is the phone itself. Check the backend port and restart Expo after URL changes.
- **Sign-in says Google is required.** Use a local development account permitted to sign in with a password. Staff accounts in deployed environments generally require Google SSO.
- **Tasks or sample lookup returns 403.** Check the account's ERP permissions and that the backend has the mobile-enabled routes. A 404 for a sample code can also mean that the label belongs to a different environment.
- **The camera cannot read the label.** Confirm camera access in device settings and try typing the printed code to verify the data and permissions first.
