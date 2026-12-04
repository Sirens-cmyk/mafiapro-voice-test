# MafiaPro Voice Test

A separate, temporary LiveKit room tester. It does not connect to the Mafia Pro game, Supabase, wallets, payments, or production.

## Requirements
- Node.js 20+
- A LiveKit Cloud project with **Development token server** enabled

## Run locally
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Create a NEW GitHub repository, for example `mafiapro-voice-test`.
2. Upload the contents of this folder to that repository's root.
3. Import that new repository into Vercel as a NEW project.
4. Framework: Vite; Build command: `npm run build`; Output directory: `dist`.
5. No API key or API secret is required.

## Use
- Open the deployed URL on each phone.
- Enter the Development token server ID shown under LiveKit Cloud > Project Settings.
- Enter a different participant name on each phone.
- Use the same room name on all phones, e.g. `mafia-test-01`.
- Press Connect, then enable microphone after joining.

## Security
This app uses LiveKit's Development Token Server. LiveKit explicitly says it is for development/testing only and is insecure for production because any frontend can request tokens with broad permissions. Do not use this app as the voice system for the real game. For production, implement a backend token endpoint integrated with verified Telegram identity and server-side room/role authorization.

The token server ID is a project identifier, not an API secret. Never place your LiveKit API Secret or bot token in this frontend.
