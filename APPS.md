# Windows and Android apps: how this repository works

* The website files in this repository are bundled INSIDE the apps by `.github/workflows/release.yml`.
* Push a version tag (`v1.0.0`, later `v1.0.1`, ...) and GitHub builds a Windows installer and a signed Android APK and
  attaches them to a Release (Code → Releases).
* Edits you make in the admin (text, books, images, articles...) show up in the apps instantly, because that content lives in Supabase.
  Only code, design or asset changes need a new tag.
* Windows updates itself. Android shows an "Update" banner that opens the new APK.
* Never put a keystore, its password or a Supabase secret key in this repository. The three signing values go in
  GitHub → Settings → Secrets and variables → Actions only (ANDROID_KEYSTORE_B64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS).
* Application ID: com.segunogunsunlade.portfolio. It is permanent once you release.
* The site files that go into the apps are listed in WEB_ITEMS at the top of the workflow file. If you add a new top-level
  folder to the site, add it to that list.
