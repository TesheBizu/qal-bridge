# Building the Android APK

An APK is the file you install on an Android phone without the Play Store.
EAS (Expo's build service) builds it in the cloud, so Android Studio is not
needed. A free Expo account is enough.

The `preview` profile in `eas.json` builds an APK. The `production` profile
builds an AAB, the format the Play Store asks for.

## One time

1. Create a free account at <https://expo.dev/signup>.
2. In the project folder, sign in:

   ```powershell
   npx.cmd eas-cli@latest login
   ```

3. Link the project to your account. This adds an `extra.eas.projectId`
   entry to `app.json`; commit that change.

   ```powershell
   npx.cmd eas-cli@latest init
   ```

## Build

```powershell
npx.cmd eas-cli@latest build -p android --profile preview
```

- The first time, EAS asks whether to generate a keystore (the key that signs
  the app). Answer **yes**. EAS keeps it for you. Later builds reuse it, so
  updates install over older versions.
- The build runs in a queue and takes roughly 10 to 20 minutes on the free
  plan. You can close the terminal; the build continues.
- When it finishes, the terminal prints a link, and the same build is listed at
  <https://expo.dev/builds>. Open the link on your phone to download the APK.

## Install on a phone

1. Open the download link on the phone and download the `.apk`.
2. Open the file. Android asks to allow installs from this source (your
   browser or file manager). Allow it for this install.
3. Tap Install.

## Share it

Attach the APK to a GitHub release so anyone can download it from the
repository:

1. On GitHub: Releases, then Draft a new release.
2. Choose a tag such as `v0.1.0`, upload the `.apk`, and publish.

Do not commit the APK to the repository itself.
