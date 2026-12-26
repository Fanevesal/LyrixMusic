# LYRIX

LYRIX is a music discovery and playback app. The supplied `files.zip` frontend is installed as the public UI and connected to the existing Node.js music backend.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder, run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3030`.

## Features

- Music search through YouTube Music.
- Stream playback through the LYRIX server.
- Queue, recent listening, playlists, likes, lyrics panel, and player controls.
- Download tracks to the server's local `downloads/` folder; downloads remain available across browser sessions and devices using that server.
- Preloads the upcoming queued track while the current song plays.
- Genre previews use the existing `public/genres/<genre>.(mp3|m4a|wav|ogg)` assets only.

The profile/onboarding preferences and imported local files are stored in the browser. Search, streaming, and downloaded tracks use the server API. Downloaded audio and its index are stored in `downloads/` beside `server.js`.
