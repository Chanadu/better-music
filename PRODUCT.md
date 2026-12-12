# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Better Music serves people who listen to whole albums and keep a personal queue of what they want to hear. They open it to pick an album, record a listen, or save an album for later. A broader target audience is still open.

## Product Purpose

Help listeners repeat a simple cycle. Pick what to hear next, mark it as listened, give it a rating, add any notes, and put more albums in the queue. Success means the listener can move easily from a listening session to the next album.

## Positioning

Better Music is a self-hosted album queue and listening journal. The same record moves from the queue into listening history with the listener’s rating, notes, and listening date. Playback happens in Spotify or the listener’s preferred music player.

## Operating Context

- Home helps listeners pick an album from their queue and see recent activity. Listen holds the queue. Albums holds listening history, and Artists groups the library by artist. More includes statistics, import, export, sync, and account settings.
- Listeners can add an album through Spotify metadata search or enter it manually. A linked album can open in Spotify.
- The responsive interface runs in desktop and mobile browsers, as an installable PWA in supported browsers, and in packaged clients that use the same web interface.

## Capabilities and Constraints

- Each account has its own library. A listened album can have a rating of one to five whole stars, notes, and a listening date.
- After initial online sign-in and caching, listeners can browse and edit their local library offline. Pending changes sync when the device reconnects and the listener is signed in. Spotify metadata lookup and account changes require a connection.
- Better Music JSON files support library import and export. An export includes locally saved edits.

## Brand Commitments

- Use the name Better Music and the established feature names Home, Listen, Albums, Artists, and More.
- Follow the project’s UI conventions in [AGENTS.md](AGENTS.md), including Slate Glacier and the existing redesign references.

## Evidence on Hand

- The running product is represented by the [SvelteKit routes](frontend/src/routes). The album entry and listen-recording flows use the [create](frontend/src/lib/components/create) and [albums](frontend/src/lib/components/albums) components.
- The [project README](README.md) describes self-hosting and offline behavior. The [client README](client/README.md) describes the packaged clients. Existing [redesign references](docs/design) cover mobile and desktop surfaces.

## Product Principles

- Make it easy to choose the next album from the listener’s own queue.
- Keep marking a listen, rating it, and adding notes together in one flow.
- Make adding an album for later easy whenever the listener encounters one they want to hear.
- Use history, artist browsing, and statistics to help listeners revisit their library and make their next choice.
- Keep offline edits usable and make sync failures clear and recoverable.
