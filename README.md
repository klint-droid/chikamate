# ChikaMate — 3D Open-World & Tambayan Chikahan

A browser-based 3D multiplayer social hangout ("chikahan") built with **React Three Fiber (Three.js)**, **Colyseus**, and **WebRTC + Web Audio API 3D Spatial Voice**.

## Features

- **Open Plaza + Instanced 3D Tambayan Rooms**
  - **Open Plaza (`plaza`)**: Shared 3D town square with fountain benches, garden tables, and 3 physical storefront portals.
  - **Kapihan Café (`kapihan`)**: Cozy lo-fi café with espresso bar, rainy-night windows, and isolated table audio bubbles.
  - **Street Tambayan (`tambayan`)**: Filipino sunset hangout in front of *Aling Nena's Sari-Sari Store* with monobloc chair circles and string lights.
  - **Beach Bonfire (`bonfire`)**: Starry island shore with a crackling campfire ring for late-night deep talks.
- **Create & Join Rooms**: Public directory, 6-character shareable room codes (`?code=XXXXXX`), and optional secret PIN rooms.
- **3D Chibi Avatars & Chika Props**: Customize outfit colors, head accessories (Cap, Shades, Headset, Island Flower), and handheld props (Boba Milk Tea, Iced Barako, Street Isaw).
- **Spatial Proximity Voice & Table Isolation**: Built-in WebRTC peer audio routed through Web Audio `PannerNode` (HRTF 3D positioning). Sitting at a table focuses audio on tablemates while softening outside background chatter.
- **3D Speech Bubbles, Chika Emotes & Chika Deck**: Comic speech bubbles above characters' heads, 6 expressive chika emotes (`1`–`6`), and clickable **Chika Deck** icebreaker cards on every table.

## Quick Start

```bash
npm run dev
```

- **3D Web Client**: http://localhost:5173
- **Colyseus Multiplayer Server**: ws://localhost:2567 (REST directory at http://localhost:2567/api/rooms)

Open two browser tabs at `http://localhost:5173` to test multiplayer movement, room creation, sitting together, speech bubbles, emotes, and proximity voice!
