# Meridian

Meridian is a map-based world geography quiz with a 15-minute challenge and untimed practice. Name 197 countries, explore the interactive atlas, and use History to review scores, continent performance, and commonly missed countries.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm run build` to build the static site into `dist/`. Progress and history are saved in this browser.

## Map data

The map uses public-domain [Natural Earth 1:10m Admin 0 Countries, version 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_admin_0_countries.geojson). The generated asset is checked in so the map has no runtime dependency on a third-party server.

To regenerate it, download the source GeoJSON, simplify its shared borders, then project it into the quiz atlas.

```sh
curl -fsSL https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson -o /tmp/meridian-ne-countries.geojson
npx --yes mapshaper@0.8.21 -i /tmp/meridian-ne-countries.geojson -filter-fields ADM0_A3,ISO_A2_EH,LABEL_X,LABEL_Y -simplify 14% keep-shapes -o /tmp/meridian-ne-simplified.geojson force
node scripts/build-map.mjs /tmp/meridian-ne-simplified.geojson
```

## Host a two-player match

Run `npm run host` on your Mac. Open [Meridian](http://localhost:5173/) and choose **Competitive → Create room**. Share the invite link with the other player while both devices are on the same Wi-Fi. They can open the network URL printed in the terminal and enter your room code manually.

Each player has a separate map. The host starts the shared 15-minute timer. Finish early to lock your score while the other player keeps guessing. The match ends when both players finish, one player names every country, or the timer runs out. The host can reset the room for a rematch. Keep the server running during play. Rooms and match results live in that server session.
