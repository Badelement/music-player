# Music Player

A minimalist web music player built with Next.js, React, TypeScript, and Zustand.

## Features

- Upload local audio files from the browser
- Read track metadata from supported files
- Store tracks and playlists in IndexedDB
- Play, pause, seek, mute, and adjust volume
- Navigate tracks with repeat and shuffle modes
- Create playlists and add or remove tracks from them

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Zustand
- Tailwind CSS 4

## Development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` starts the local development server
- `npm run build` builds the production bundle
- `npm run start` runs the production server
- `npm run lint` runs ESLint

## Notes

- Audio files and playlists are stored in the browser, not uploaded to a backend.
- Supported formats depend on browser audio support and the file metadata parser.
