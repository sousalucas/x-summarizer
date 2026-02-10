# X Storyteller

A full-stack application that transforms X (Twitter) threads into narrated audio stories using AI-powered text-to-speech.

Paste a thread URL, and the app fetches the tweets, assigns distinct voices to each author, and generates a seamless audio narration via ElevenLabs.

## Architecture

```
x-storyteller/
├── apps/
│   ├── mobile/          # Expo + React Native client
│   └── api/             # NestJS backend
├── packages/
│   └── shared/          # Shared types, constants, and validation schemas
├── .env.example         # Environment variable template
└── package.json         # npm workspaces root
```

| Layer | Stack |
|---|---|
| Mobile | Expo SDK 55, React Native 0.83, Expo Router, Zustand, TanStack React Query |
| API | NestJS 11, X/Twitter API v2, ElevenLabs TTS, Zod |
| Shared | TypeScript, Zod schemas |

## Prerequisites

- [Node.js](https://nodejs.org/) v18+ (LTS recommended)
- npm v9+
- An [X (Twitter) Developer](https://developer.x.com/) account with a Bearer Token
- An [ElevenLabs](https://elevenlabs.io/) API key
- For mobile development: [Expo Go](https://expo.dev/go) on your device, **or** iOS Simulator / Android Emulator

## Getting Started

### 1. Clone and install

```bash
git clone <repository-url>
cd x-storyteller
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in the required values:

| Variable | Description | Default |
|---|---|---|
| `X_BEARER_TOKEN` | X (Twitter) API Bearer Token | - |
| `ELEVENLABS_API_KEY` | ElevenLabs API key | - |
| `API_PORT` | API server port | `3001` |
| `API_HOST` | API server host | `0.0.0.0` |

Then create `apps/mobile/.env` for the mobile app:

```bash
EXPO_PUBLIC_API_URL=http://localhost:3001
```

> **Tip:** When running on a physical device, replace `localhost` with your machine's local IP address (e.g., `http://192.168.1.100:3001`).

### 3. Build the shared package

```bash
npm run build:shared
```

### 4. Start the API

```bash
npm run api
```

This builds the shared package and starts the NestJS server in watch mode on the configured port.

### 5. Start the mobile app

In a separate terminal:

```bash
npm run mobile
```

Then press:
- `i` - open on iOS Simulator
- `a` - open on Android Emulator
- `w` - open in web browser
- Scan the QR code with Expo Go on a physical device

## Available Scripts

All scripts are run from the monorepo root.

| Command | Description |
|---|---|
| `npm run api` | Build shared package and start the API in dev mode |
| `npm run mobile` | Start the Expo dev server for the mobile app |
| `npm run build:shared` | Compile the shared package |

### Per-workspace scripts

```bash
# API
npm run dev --workspace=apps/api        # Start in watch mode
npm run build --workspace=apps/api      # Production build
npm run start:prod --workspace=apps/api # Run production build
npm run typecheck --workspace=apps/api  # Type-check without emitting

# Mobile
npx expo start --cwd apps/mobile       # Start Expo dev server
npx expo lint --cwd apps/mobile        # Run linter

# Shared
npm run build --workspace=packages/shared     # Compile
npm run typecheck --workspace=packages/shared # Type-check
```

## Project Details

### API (`apps/api`)

NestJS backend that:
- Fetches and resolves X thread data via the Twitter API v2
- Assigns distinct ElevenLabs voices to thread participants
- Generates and caches audio narrations
- Exposes REST endpoints consumed by the mobile app

### Mobile (`apps/mobile`)

Expo + React Native app featuring:
- Thread URL input and tweet-by-tweet display
- Audio playback of generated narrations
- File-based routing with Expo Router
- State management with Zustand and data fetching via TanStack React Query

### Shared (`packages/shared`)

Common TypeScript package with:
- Type definitions shared across API and mobile
- Zod validation schemas
- Shared constants and utility functions

## Troubleshooting

| Issue | Solution |
|---|---|
| Network request failed (mobile) | Ensure the API is running and `EXPO_PUBLIC_API_URL` uses your LAN IP on physical devices |
| Metro bundler cache issues | Run `npx expo start -c` to clear the cache |
| Shared package type errors | Run `npm run build:shared` to recompile |
| Dependency issues | Delete all `node_modules` and run `npm install` again |
| API won't start | Verify `.env` exists at the root with valid API keys |
