# Toilet Royale

A short-form, illustrated restroom decision game. Choose your spot, protect your dignity.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Motion for React
- Client-side game state and localStorage persistence

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production

```bash
npm run build
npm start
```

Deploy by importing this repository into Vercel. No environment variables or database are required.

## Gameplay

Play ten authored scenarios, make one of four choices in each, and receive a final score across Dignity, Bro Code, Survival, and Confidence. The optional timer can be enabled from the landing screen. Results and best scores are stored locally in the browser.

## Content and assets

Scenario illustrations are original inline SVG artwork included in the app. Scenario copy and outcomes live in `src/data/scenarios.ts`; scoring and archetype selection live in `src/lib/game.ts`.
