# Personal AI Chat — Gemini Hydrogen

A personal Android AI chat application powered by **Google Gemini 4 Hydrogen**.  
Built with Nuxt 3, Vue 3, TypeScript, Pinia, SQLite (Capacitor), and packaged as an Android APK via Capacitor.

---

## Features

- 💬 AI chat powered by **Gemini 4 Hydrogen** (`gemini-4-hydrogen`)
- 🗄️ Persistent chat history stored locally in **SQLite** (survives app restarts)
- 📂 Up to **3 active conversations** (enforced at service layer)
- 🔍 **Cross-conversation history retrieval** — ask Gemini about previous discussions
- 📝 Markdown rendering with syntax highlighting in AI responses
- 📱 Android APK via Capacitor

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | Nuxt 3 + Vue 3 Composition API |
| Language | TypeScript |
| State | Pinia |
| Styling | SCSS + CSS Variables (no Tailwind) |
| Database | SQLite via `@capacitor-community/sqlite` |
| AI | Google Gemini API (`@google/genai`) |
| Mobile | Capacitor 6 |
| Markdown | `marked` + `highlight.js` |

---

## Project Structure

```
personal-ai-chat/
├── app/
│   ├── app.vue
│   ├── layouts/
│   │   └── default.vue
│   └── pages/
│       └── index.vue
├── assets/scss/
│   ├── _variables.scss
│   └── main.scss
├── components/
│   ├── chat/
│   │   ├── ChatHeader.vue
│   │   ├── ChatMessage.vue
│   │   ├── ChatInput.vue
│   │   └── ChatLoading.vue
│   └── conversation/
│       ├── ConversationList.vue
│       └── ConversationItem.vue
├── stores/
│   └── chat.ts
├── types/
│   ├── entities.ts
│   ├── api.ts
│   └── index.ts
├── application/
│   └── services/
│       ├── ChatService.ts
│       ├── ConversationService.ts
│       ├── ContextRetrievalService.ts
│       └── HistoryService.ts
├── infrastructure/
│   ├── ai/
│   │   └── GeminiProvider.ts
│   ├── database/
│   │   ├── sqlite/
│   │   │   └── DatabaseService.ts
│   │   └── migrations/
│   │       └── migrations.ts
│   └── repositories/
│       ├── ConversationRepository.ts
│       └── MessageRepository.ts
├── plugins/
│   └── database.client.ts
├── capacitor.config.ts
├── nuxt.config.ts
└── package.json
```

---

## Prerequisites

- **Node.js** v18+ (v20 LTS recommended)
- **npm** v9+
- **Android Studio** (for APK build)
- **Java JDK 17+**
- A **Google Gemini API Key** — get one at [Google AI Studio](https://aistudio.google.com)

---

## Setup & Build

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/personal-ai-chat.git
cd personal-ai-chat
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure API Key

Copy the example env file and fill in your Gemini API key:

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

> ⚠️ **Security note:** For personal APK use, the API key is embedded in the WebView JavaScript bundle at build time.
> Anyone with `apktool` and physical access to the device can extract it.
> This is acceptable for a personal-use app that you build and use yourself.
> For a distributed app, use a backend proxy (e.g. Cloudflare Worker) that holds the secret server-side.
> Never commit `.env` to Git — it is already in `.gitignore`.

### 4. Run in browser (development)

```bash
npm run dev
```

Open `http://localhost:3000`.

> Note: SQLite won't work in browser dev mode without `jeep-sqlite`. Use this mainly for UI development.
> For full testing including SQLite, build and run on Android.

### 5. Build for Android APK

**Step 1 — Generate static output:**

```bash
npm run generate
```

**Step 2 — Add Android platform (first time only):**

```bash
npm run cap:add:android
```

**Step 3 — Sync web assets to Android:**

```bash
npm run cap:sync
```

**Step 4 — Open in Android Studio:**

```bash
npm run cap:open
```

**Step 5 — Build APK in Android Studio:**

- In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
- The APK will be at: `android/app/build/outputs/apk/debug/app-debug.apk`

### 6. Install APK on your Android device

```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

Or transfer the APK file to your phone and install manually (enable "Install from unknown sources").

---

## How History Retrieval Works

When you send a message like:

> *"Waktu itu kita bahas soal project POS, apa kesimpulannya?"*

The app:

1. Detects that the message contains a history query pattern (`waktu itu`, `kita bahas`, etc.)
2. Extracts keywords (`project`, `POS`, `kesimpulan`)
3. Runs a **SQLite FTS5** full-text search across all 3 conversations
4. Retrieves the matching messages plus 2 messages of context around each hit
5. Formats the results as a context block and injects it into the Gemini request
6. Gemini answers based on the retrieved history

If no matching history is found, Gemini responds honestly that the information was not found.

---

## Conversation Limit

The app enforces a hard maximum of **3 active conversations**.

- When you reach 3, the "New Chat" button is disabled
- A warning is shown in the sidebar
- If you try to create a 4th, a modal appears explaining the limit
- Delete an existing conversation to free up a slot
- **No automatic deletion** — explicit user action required

---

## Database Schema

```sql
conversations (id, title, summary, created_at, updated_at)
messages      (id, conversation_id, role, content, sequence_number, created_at)
messages_fts  -- FTS5 virtual table for full-text search
```

All data persists in the device's local SQLite file at:
`/data/data/com.personal.aichat/databases/personal_ai_chat`

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run generate` | Build static output for Capacitor |
| `npm run cap:add:android` | Add Android platform (first time only) |
| `npm run cap:sync` | Generate + sync to Android |
| `npm run cap:open` | Open Android Studio |

---

## License

Personal use only.
