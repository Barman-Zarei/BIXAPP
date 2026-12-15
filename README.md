BIXAPP

<div align="center">One App. Six Tabs. Endless Possibilities.

A Persian-first, RTL super app powered by Cloudflare Workers.

Messaging, social networking, mini apps, Brokipedia, and Brok — bringing multiple digital experiences together in one unified application.

"Features" (#-features) · "Architecture" (#️-architecture) · "Deployment" (#️-deployment) · "Configuration" (#️-configuration) · "Development" (#️-development) · "Security" (#-security)

"Status" (https://img.shields.io/badge/status-in%20development-orange)
"Platform" (https://img.shields.io/badge/platform-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white)
"Database" (https://img.shields.io/badge/database-Cloudflare%20D1-blue)
"Frontend" (https://img.shields.io/badge/frontend-Vanilla%20JavaScript-yellow?logo=javascript)
"Language" (https://img.shields.io/badge/language-Persian%20%7C%20RTL-green)

</div>---

🚀 Overview

BIXAPP is a Persian-first super application designed to bring messaging, social networking, mini applications, and AI-powered services together in a single, unified platform.

Built on Cloudflare Workers, BIXAPP combines its backend and frontend into a single deployable "worker.js" artifact, providing a lightweight serverless deployment model.

The application features six dedicated bottom-navigation sections, offering users access to:

- Messaging — Private conversations, groups, and channels.
- Social — Posts, stories, short-form videos, and content discovery.
- Mini Apps — An extensible ecosystem of integrated applications.
- Brokipedia — Direct access to the Brokipedia platform.
- Brok — Direct access to the Brok AI platform.
- Settings — Account management, privacy, and application preferences.

Core Design Principles

- Unified Experience: Six dedicated sections accessible through a consistent bottom-navigation interface.
- Lightweight Deployment: Backend and frontend bundled into a single Cloudflare Worker.
- Serverless Infrastructure: Cloudflare Workers and D1 provide the core application infrastructure.
- Persian-First Interface: Native right-to-left (RTL) layout and Persian-language support.
- Extensibility: A mini-app ecosystem built around application permissions and isolation.
- Security by Design: Strict Content Security Policy (CSP), sandboxed execution, input validation, and controlled application capabilities.

---

✨ Features

💬 Messaging

A feature-rich messaging system supporting private conversations, groups, and channels.

Conversations and Channels

- Private one-to-one conversations.
- Group conversations.
- Public and private channels.
- Channel invitation links.
- Channel comments and statistics.

Message Management

- Reply to messages.
- Edit and delete messages.
- Forward messages.
- React to messages.
- Pin important messages.
- Search messages.
- Schedule messages.
- Send disappearing messages.

Additional Messaging Features

- Chat folders.
- Stickers.
- Polls and quizzes.
- Location sharing.
- Contact sharing.
- Voice messages.

Voice and Video Communication

- One-to-one voice calls.
- One-to-one video calls.
- WebRTC-based real-time communication.

🌐 Social Networking

A built-in social experience for sharing content and discovering other users.

- Posts: Publish image posts and multi-image carousels.
- Reels: Share short-form video content.
- Stories: Publish temporary stories.
- Close Friends: Share stories with a selected audience.
- Highlights: Preserve selected stories on profiles.
- Explore: Discover content and accounts.
- Hashtags: Find content through hashtag discovery.
- Notifications: Receive activity notifications.
- Private Accounts: Control profile visibility.

🧩 Mini Apps

An extensible mini-app ecosystem designed to support third-party applications within BIXAPP.

- Integrated mini-app marketplace.
- Isolated mini-app execution.
- Dedicated Software Development Kit (SDK).
- Permission-based application capabilities.
- Application ratings.
- Developer application publishing.
- Administrative review and approval.

🔐 Account and Authentication

Account management and authentication features include:

- Jamil OAuth 2.0 authentication with PKCE.
- Password-based registration and login when OAuth is not configured.
- Two-factor authentication (TOTP).
- Session management.
- Privacy settings.
- Personal data export.
- Account deletion.

«Authentication behavior: When Jamil OAuth is configured, password-based registration is disabled.»

🤖 Integrated Services

BIXAPP provides dedicated application sections for two integrated platforms:

Service| Description
Brokipedia| Integrated access to the Brokipedia platform.
Brok| Integrated access to the Brok AI platform.

Both services are accessible through independent sections within the application.

---

🏗️ Architecture

BIXAPP follows a lightweight, serverless architecture built around Cloudflare infrastructure.

System Overview

                 ┌────────────────────────┐
                 │       Web Client      │
                 │   Vanilla JavaScript  │
                 └────────────┬───────────┘
                              │
                              ▼
                 ┌────────────────────────┐
                 │    Cloudflare Worker  │
                 │     API + Frontend    │
                 └────────────┬───────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
           ┌────────────────┐  ┌────────────────┐
           │ Cloudflare D1  │  │ Cloudflare R2  │
           │  Main Database │  │  Media Storage │
           └────────────────┘  └────────────────┘
                                      Optional

Technology Stack

Component| Technology
Runtime| Cloudflare Workers
Database| Cloudflare D1
Object Storage| Cloudflare R2 (Optional)
Backend| JavaScript
Frontend| Vanilla JavaScript
Real-Time Updates| D1 Long Polling
Voice and Video Calls| WebRTC
Authentication| OAuth 2.0 + PKCE
Two-Factor Authentication| TOTP
Build System| Node.js
Testing| workerd + Chromium

Real-Time Communication

BIXAPP currently uses D1-based long polling for real-time updates, with an approximate polling interval of one second.

WebSockets are not currently implemented.

Frontend Security

The frontend uses a strict Content Security Policy (CSP) and avoids inline JavaScript and CSS.

---

📁 Project Structure

BIXAPP/
│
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

Build Architecture

Path| Purpose
"src/"| Backend application modules.
"client/"| Frontend modules and assets.
"tests/"| Integration and real-browser tests.
"build.mjs"| Bundles the source code into the deployment artifact.
"worker.js"| Generated, deployable application bundle.
"wrangler.jsonc"| Cloudflare Worker configuration.
"package.json"| Dependencies and project scripts.

The build process combines the backend and frontend source files into a single "worker.js" file.

Important: "worker.js" is the generated deployment artifact and must be committed to the repository. Source changes should be made in "src/" or "client/", not directly in the generated bundle.

---

☁️ Deployment

BIXAPP supports two deployment methods.

Method 1: Cloudflare Dashboard

<details>
<summary><strong>Step-by-step deployment instructions</strong></summary>1. Open the "Cloudflare Dashboard" (https://dash.cloudflare.com/).

2. Navigate to Workers & Pages.

3. Create a new D1 database named:
   
   bixapp-db

4. Create a new Worker using the Hello World template.

5. Open the Worker editor by selecting Edit Code.

6. Replace the default code with the complete contents of "worker.js".

7. Deploy the Worker.

8. Navigate to Settings → Bindings.

9. Add a D1 database binding with the following configuration:
   
   Setting| Value
   Variable name| "DB"
   Database| "bixapp-db"

10. Save the binding configuration.

Your Worker is now configured to access the D1 database.

</details>Method 2: GitHub Repository Integration

1. Open Workers & Pages in the Cloudflare Dashboard.

2. Select Create → Import a repository.

3. Connect your GitHub account and select the BIXAPP repository.

4. Configure the build settings:
   
   Build command
   
   npm run build
   
   Deploy command
   
   npx wrangler deploy

5. Add your D1 database ID to the "database_id" field in "wrangler.jsonc".

6. Configure the required bindings and secrets.

7. Deploy the application.

Database Initialization

Database tables are automatically created when the application receives its first request.

---

⚙️ Configuration

Configure environment variables, bindings, and secrets through:

Cloudflare Dashboard → Workers & Pages → Your Worker → Settings → Variables and Secrets

1. Jamil OAuth Configuration

Configure the following variables to enable Jamil OAuth authentication.

Variable| Description
"JAMIL_CLIENT_ID"| OAuth client ID.
"JAMIL_CLIENT_SECRET"| OAuth client secret. Must be stored as a Secret.
"JAMIL_AUTH_URL"| Authorization endpoint.
"JAMIL_TOKEN_URL"| Token endpoint.
"JAMIL_USERINFO_URL"| User information endpoint.

Optional variables

Variable| Description
"JAMIL_SCOPE"| OAuth permission scopes.
"JAMIL_ID_FIELD"| User identifier field.
"JAMIL_NAME_FIELD"| User display-name field.
"JAMIL_AUTH_STYLE"| Authentication style. Use "basic" when required.

OAuth Redirect URI

Register the following callback URL with your OAuth provider:

https://<worker>.<subdomain>.workers.dev/api/auth/jamil/callback

Replace the placeholders with your actual Worker hostname and Cloudflare subdomain.

«When Jamil OAuth is configured, password-based registration is disabled.»

2. Media Storage (Cloudflare R2)

Cloudflare R2 is optional and can be configured for larger media uploads.

Setting| Value
Binding name| "MEDIA"
Storage service| Cloudflare R2
Maximum upload size| 50 MB

Without an R2 binding, the default upload limit is 8 MB.

3. WebRTC TURN Configuration

For voice and video calls across NAT-restricted networks, configure either Cloudflare TURN credentials or a custom TURN server.

Option A — Cloudflare TURN

Variable| Description
"TURN_KEY_ID"| TURN key ID.
"TURN_KEY_API_TOKEN"| TURN API token. Must be stored as a Secret.

Option B — Custom TURN Server

Variable| Description
"TURN_URLS"| TURN server URLs.
"TURN_USERNAME"| TURN username.
"TURN_CREDENTIAL"| TURN credential.

4. Administrative Access

Variable| Description
"ADMIN_USERNAMES"| Comma-separated list of administrator usernames.

Administrators can access the management panel and review submitted mini-apps.

5. Integrated Services

Variable| Description
"BROKIPEDIA_URL"| Brokipedia application URL.
"BROK_URL"| Brok application URL.

🔒 Secrets and Credentials

«Security notice: Never commit API keys, passwords, OAuth secrets, TURN credentials, or other sensitive values to the repository. Store confidential configuration values using Cloudflare Secrets.»

---

🛠️ Development

Requirements

- Node.js
- npm
- A Cloudflare account for deployment

Installation

Clone the repository:

git clone <YOUR_REPOSITORY_URL>
cd BIXAPP

Install project dependencies:

npm install

Local Development

Start the local development environment:

npm run dev

This command builds the application and starts a local development server using local D1 storage.

Building the Application

After modifying files in "src/" or "client/", regenerate the deployment artifact:

npm run build

This command rebuilds "worker.js" from the source files.

«Important: Do not manually edit "worker.js". Make changes in the source directories and regenerate the bundle using the build command.»

Running Tests

Execute the complete test suite:

npm test

The test suite includes:

- Real "workerd" runtime testing.
- Local D1 and R2 environments.
- Real Chromium browser testing.
- WebRTC call tests.
- Audio recording tests.
- Content Security Policy (CSP) verification.
- Mini-app sandbox isolation tests.

The complete test suite may take several minutes to finish.

Committing Changes

The generated "worker.js" file must also be committed to the repository.

git add -A
git commit -m "Update BIXAPP"
git push

Continuous Integration

BIXAPP includes a GitHub Actions workflow located at:

.github/workflows/ci.yml

The workflow verifies that:

- The generated "worker.js" is up to date.
- The deployment artifact is committed to the repository.
- Automated tests complete successfully.

Database Schema Changes

When adding a new database table or column:

1. Update "src/schema.js".
2. Add the corresponding migration to "MIGRATIONS" for existing databases.
3. Increment "SCHEMA_VERSION".

This ensures that existing deployments can receive database schema updates.

---

🔒 Security

Security is an important part of BIXAPP's architecture.

Implemented Security Measures

- Password Security: Password hashing using PBKDF2.
- Input Validation: Validation of incoming user input.
- Safe Rendering: User-provided text is rendered using "textContent".
- Upload Validation: File uploads are validated using file type and content.
- Rate Limiting: Request rate limiting to help prevent abuse.
- Content Security Policy: Strict CSP configuration.
- Mini-App Isolation: Mini apps execute inside sandboxed iframes.
- Network Restrictions: Mini apps have no direct network access.
- Controlled Communication: Mini-app communication is handled through a permission-controlled "postMessage" bridge.
- User Authorization: Explicit user authorization is required for mini-app capabilities.

End-to-End Encryption Status

<blockquote>
<strong>Important:</strong> BIXAPP does not currently implement End-to-End Encryption (E2EE).Messages are therefore not protected by end-to-end encryption. This limitation should be considered when evaluating the application's privacy and security properties.

</blockquote>Reporting Security Vulnerabilities

If you discover a security vulnerability, please report it through a private issue or by contacting the repository owner directly.

Please avoid publicly disclosing sensitive vulnerability details before they can be reviewed.

---

⚠️ Known Limitations

BIXAPP is currently subject to the following technical limitations:

Area| Current Limitation
Real-Time Updates| Uses D1 long polling with an approximate one-second polling interval instead of WebSockets.
Group Calls| Group voice and video calls are not supported.
Voice and Video| Calls are limited to one-to-one communication.
Jamil OAuth| Real OAuth integration has only been tested using mock services.
TURN Integration| Real TURN API integration has only been tested using mock services.
iOS Compatibility| iOS Safari has not yet been tested.
Message Encryption| End-to-End Encryption (E2EE) is not currently implemented.

These limitations reflect the current implementation and should be considered when evaluating BIXAPP's capabilities.

---

📜 License

The licensing terms for BIXAPP are determined by the project owner.

A "LICENSE" file must be added to the repository to specify the applicable license.

Until a license is added, the project's licensing terms should be considered unspecified.

---

<div align="center">BIXAPP

One App. Six Tabs. Endless Possibilities.

A unified digital experience built with JavaScript and powered by Cloudflare Workers.

---

Built for a more connected digital experience.

</div>