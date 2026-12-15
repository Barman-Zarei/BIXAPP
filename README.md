# <div align="center"> BIXAPP

**One App. Six Tabs. Endless Possibilities.**

**A Persian-first, RTL super app powered by Cloudflare Workers.**

**Messaging, social networking, mini-apps, Brokipedia, and Brok — all in one unified application.**

**"Features" (#-features) · "Architecture" (#-architecture) · "Deployment" (#-deployment) · "Development" (#-development) · "Security" (#-security)**

"Status" (https://img.shields.io/badge/status-in%20development-orange)
"Platform" (https://img.shields.io/badge/platform-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white)
"Database" (https://img.shields.io/badge/database-Cloudflare%20D1-blue)
"Frontend" (https://img.shields.io/badge/frontend-Vanilla%20JavaScript-yellow?logo=javascript)
"Language" (https://img.shields.io/badge/language-Persian%20%7C%20RTL-green)

</div>---

🚀 Overview

BIXAPP is a Persian-first super application designed to bring multiple digital experiences together in a single platform.

It combines a messaging system, social networking features, an extensible mini-app ecosystem, and integrated access to Brokipedia and Brok.

The application is built for Cloudflare Workers, with both its backend and frontend bundled into a single deployable "worker.js" file.

Core Design Principles

- Unified Experience: Six dedicated bottom-navigation tabs in one application.
- Lightweight Deployment: The entire application is delivered through a single Worker.
- Serverless Architecture: Powered by Cloudflare Workers and D1.
- Persian-First Design: Native right-to-left (RTL) interface support.
- Extensibility: A permission-based mini-app ecosystem.
- Security: Strict Content Security Policy, isolated execution environments, and validated user input.

✨ Features

💬 Messaging

A comprehensive messaging experience supporting:

- Private one-to-one conversations.
- Group chats and public or private channels.
- Invitation links, comments, and channel statistics.
- Replying, editing, deleting, and forwarding messages.
- Message reactions, pinning, and search.
- Polls and quizzes.
- Scheduled and disappearing messages.
- Chat folders and stickers.
- Location and contact sharing.
- Voice messages.
- One-to-one voice and video calls powered by WebRTC.

🌐 Social Networking

A social platform with features including:

- Image posts and multi-image carousels.
- Short-form video content (Reels).
- Stories with Close Friends and Highlights.
- Explore and hashtag discovery.
- Notifications.
- Private accounts.

🧩 Mini Apps

An extensible ecosystem for third-party applications:

- Integrated mini-app marketplace.
- Isolated mini-app execution.
- Dedicated SDK and permission system.
- Application ratings.
- Developer publishing capabilities.
- Administrative review and approval.

🔐 Account & Authentication

Account management and security features:

- Registration and login using Jamil OAuth 2.0 with PKCE.
- Password-based authentication when OAuth is not configured.
- Two-factor authentication (TOTP).
- Session management.
- Privacy settings.
- Personal data export.
- Account deletion.

🤖 Integrated Services

BIXAPP provides two dedicated application sections:

- Brokipedia: Integrated access to the Brokipedia platform.
- Brok: Integrated access to the Brok AI platform.

Both services are accessible through independent tabs within the application.

🏗️ Architecture

BIXAPP uses a lightweight serverless architecture built around Cloudflare infrastructure.

                 ┌──────────────────────┐
                 │     Web Client       │
                 │  Vanilla JavaScript  │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │   Cloudflare Worker │
                 │    API + Frontend   │
                 └──────────┬───────────┘
                            │
                  ┌─────────┴─────────┐
                  ▼                   ▼
          ┌──────────────┐    ┌──────────────┐
          │ Cloudflare D1│    │ Cloudflare R2│
          │  Main Data   │    │ Large Media  │
          └──────────────┘    └──────────────┘
                                Optional

Technology Stack

Component| Technology
Runtime| Cloudflare Workers
Database| Cloudflare D1
Object Storage| Cloudflare R2 (Optional)
Backend| JavaScript
Frontend| Vanilla JavaScript
Real-time Updates| D1 Long Polling
Voice & Video Calls| WebRTC
Authentication| OAuth 2.0 + PKCE
Two-Factor Authentication| TOTP
Build System| Node.js
Testing| workerd + Chromium

Project Structure

BIXAPP/
├── src/
│   ├── auth/
│   ├── chat/
│   ├── social/
│   ├── apps/
│   ├── calls/
│   ├── admin/
│   ├── media/
│   ├── events/
│   └── schema/
│
├── client/
│   ├── core/
│   ├── auth/
│   ├── chat/
│   ├── social/
│   ├── apps/
│   ├── settings/
│   ├── main/
│   └── styles/
│
├── tests/
│   ├── integration/
│   └── browser/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── build.mjs
├── worker.js
├── wrangler.jsonc
└── package.json

Build architecture:

- "src/" contains backend modules.
- "client/" contains frontend modules and assets.
- "tests/" contains integration and real-browser tests.
- "build.mjs" bundles the source code into "worker.js".
- "worker.js" is the final deployment artifact and is committed to the repository.

The frontend uses a strict Content Security Policy (CSP) without inline scripts or styles.

☁️ Deployment

BIXAPP supports two deployment methods.

Method 1: Cloudflare Dashboard

<badge color="success">Recommended for beginners</badge>

1. Open the Cloudflare Dashboard.

2. Navigate to Workers & Pages.

3. Create a new D1 database named:
   
   bixapp-db

4. Create a new Worker using Hello World.

5. Open Edit Code.

6. Replace the default code with the complete contents of "worker.js".

7. Deploy the Worker.

8. Navigate to Settings → Bindings.

9. Add a D1 database binding:
   
   Setting| Value
   Variable name| "DB"
   Database| "bixapp-db"

Your Worker is now configured to access the D1 database.

Method 2: GitHub Repository Integration

1. Open Workers & Pages in Cloudflare.

2. Select Create → Import a repository.

3. Connect your GitHub account and select the BIXAPP repository.

4. Configure the build settings:
   
   Build command:
   
   npm run build
   
   Deploy command:
   
   npx wrangler deploy

5. Add your D1 database ID to "database_id" in "wrangler.jsonc".

6. Configure the required bindings and secrets.

7. Deploy the application.

Database initialization: Tables are automatically created when the application receives its first request.

⚙️ Configuration

Configure environment variables and secrets through:

Cloudflare Dashboard → Worker → Settings → Variables and Secrets

Jamil OAuth Configuration

Variable| Description
"JAMIL_CLIENT_ID"| OAuth client ID
"JAMIL_CLIENT_SECRET"| OAuth client secret (Secret)
"JAMIL_AUTH_URL"| Authorization endpoint
"JAMIL_TOKEN_URL"| Token endpoint
"JAMIL_USERINFO_URL"| User information endpoint

Optional configuration:

Variable| Description
"JAMIL_SCOPE"| OAuth permission scopes
"JAMIL_ID_FIELD"| User identifier field
"JAMIL_NAME_FIELD"| User display-name field
"JAMIL_AUTH_STYLE"| Authentication style ("basic" when required)

When Jamil OAuth is configured, password-based registration is disabled.

OAuth Redirect URI:

https://<worker>.<subdomain>.workers.dev/api/auth/jamil/callback

Media Storage

For larger media uploads, configure a Cloudflare R2 bucket:

Setting| Value
Binding name| "MEDIA"
Storage| Cloudflare R2
Maximum file size| 50 MB

R2 is optional. Without it, the default upload limit is 8 MB.

WebRTC TURN Configuration

For calls across NAT-restricted networks, configure either:

Cloudflare TURN credentials:

Variable| Description
"TURN_KEY_ID"| TURN key ID
"TURN_KEY_API_TOKEN"| TURN API token (Secret)

Or configure a custom TURN server:

Variable| Description
"TURN_URLS"| TURN server URLs
"TURN_USERNAME"| TURN username
"TURN_CREDENTIAL"| TURN credential

Administrative Access

Variable| Description
"ADMIN_USERNAMES"| Comma-separated administrator usernames

Administrators can access the management panel and review submitted mini-apps.

Integrated Services

Variable| Description
"BROKIPEDIA_URL"| Brokipedia application URL
"BROK_URL"| Brok application URL

«Security Notice: Never commit API keys, passwords, OAuth secrets, or other sensitive credentials to the repository. Always use Cloudflare Secrets for confidential values.»

🛠️ Development

Requirements

- Node.js
- npm
- A Cloudflare account for deployment

Installation

Clone the repository:

git clone <YOUR_REPOSITORY_URL>
cd BIXAPP

Install dependencies:

npm install

Local Development

Start the local development environment:

npm run dev

This command builds the application and starts a local development server using local D1 storage.

Building

After modifying files in "src/" or "client/", rebuild the deployment artifact:

npm run build

This regenerates "worker.js".

«Do not manually edit "worker.js". Make changes in the source directories and regenerate the bundle.»

Running Tests

Execute the complete test suite:

npm test

The test suite uses:

- Real "workerd" runtime.
- Local D1 and R2 environments.
- Real Chromium browser testing.
- WebRTC call tests.
- Audio recording tests.
- CSP verification.
- Mini-app sandbox isolation tests.

The complete test suite may take several minutes to finish.

Committing Changes

The generated "worker.js" must also be committed:

git add -A
git commit -m "Update BIXAPP"
git push

Continuous Integration

GitHub Actions CI is configured in:

.github/workflows/ci.yml

The workflow verifies that:

- "worker.js" is up to date.
- The generated deployment artifact is committed.
- Automated tests pass.

Database Schema Changes

When adding a new database table or column:

1. Update "src/schema.js".
2. Add a corresponding entry to "MIGRATIONS" for existing databases.
3. Increment "SCHEMA_VERSION".

This ensures that existing deployments can receive database updates.

🔒 Security

Security is an important part of BIXAPP's architecture.

Implemented security measures include:

- Password hashing using PBKDF2.
- Input validation.
- Safe text rendering through "textContent".
- File upload validation based on file type and content.
- Request rate limiting.
- Strict Content Security Policy.
- Isolated mini-app execution inside sandboxed iframes.
- No direct network access for mini-apps.
- Permission-controlled communication through a "postMessage" bridge.
- Explicit user authorization for mini-app capabilities.

Important Security Limitation

BIXAPP does not currently implement End-to-End Encryption (E2EE).

This means messages are not protected by end-to-end encryption.

Reporting Security Vulnerabilities

Please report security vulnerabilities through a private issue or by contacting the repository owner directly.

Avoid publicly disclosing sensitive vulnerability details.

⚠️ Known Limitations

BIXAPP is subject to the following technical limitations:

- Real-time updates use D1 long polling, with an approximate one-second polling interval, rather than WebSockets.
- Group voice and video calls are not supported.
- Voice and video calls are limited to one-to-one communication.
- Jamil OAuth integration has only been tested using mock services.
- Real TURN API integration has only been tested using mock services.
- iOS Safari has not yet been tested.

These limitations should be considered when evaluating the application's current capabilities.

📜 License

The project owner determines the licensing terms for BIXAPP.

A "LICENSE" file must be added to the repository to specify the applicable license.

---

<div align="center">BIXAPP

One App. Six Tabs. Endless Possibilities.

Built with JavaScript and powered by Cloudflare Workers.

</div>