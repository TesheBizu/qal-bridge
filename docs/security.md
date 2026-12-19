# Security review

Qal Bridge has no server, no accounts and no network calls: the dictionary is a
read-only SQLite file inside the app, and favorites, history and settings stay
on the device. Most web-app holes therefore have nothing to attack. This is how
each common one applies (checked on 2026-12-19).

| Risk                        | In Qal Bridge                                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SQL injection               | Every query binds its values (`?`). Typed text reaches FTS5 only as quoted terms (`search.ts`).                                                                                                 |
| Cross-site scripting        | Text is drawn by React Native, which escapes it. No `innerHTML`, `eval` or WebView.                                                                                                             |
| Cross-site request forgery  | No server, no cookies, no requests.                                                                                                                                                             |
| Server-side request forgery | No server. The app makes no network requests.                                                                                                                                                   |
| Misconfigured CORS          | No API to configure.                                                                                                                                                                            |
| Remote code execution       | No code is downloaded or evaluated. The dictionary is data only.                                                                                                                                |
| Prompt injection            | No AI model in the app.                                                                                                                                                                         |
| Session hijacking           | No sessions or sign-in.                                                                                                                                                                         |
| Exposed API keys            | None exist. The repository is checked for keys and tokens.                                                                                                                                      |
| Unauthenticated endpoints   | No endpoints.                                                                                                                                                                                   |
| Mass assignment             | No server-side objects. Saved data is parsed field by field and anything unknown is dropped.                                                                                                    |
| Unverified webhooks         | None.                                                                                                                                                                                           |
| Public storage buckets      | None. The web build is static files.                                                                                                                                                            |
| No input validation         | Links and notifications only open `/word` or `/english` with a key, looked up as a bound value. Saved data from older versions is checked before use. Outside links open only `https://` pages. |
| No file upload validation   | No uploads.                                                                                                                                                                                     |
| Excessive AI permissions    | No AI. The only Android permission is for the optional daily notification, asked for when turned on.                                                                                            |
| Privilege escalation        | No roles or accounts.                                                                                                                                                                           |
| Authentication bypass       | No authentication.                                                                                                                                                                              |

CI runs with read-only repository access (`permissions: contents: read`).

## Dependencies

`npm audit` reports moderate advisories in `glob`, `minimatch` and `css-what`.
They come with Expo's command-line tools and `react-native-svg`, are used at
build time or on the app's own SVG files, and never see outside input. They
will be fixed by updating Expo when a release includes the fixes. Do not run
`npm audit fix --force`: it would install an older Expo.

## Reporting a problem

Open an issue at <https://github.com/TesheBizu/qal-bridge/issues>.
