# Doodle Dash

An installable drawing and guessing game for a roomful of people on one phone or up to eight players on separate devices. [Play Doodle Dash](https://chrisawad.github.io/doodle-dash/). The GitHub Pages build connects browsers directly using WebRTC. A separate Node version is included for groups who prefer a central room service or want to stream video to Google's default Chromecast receiver.

## Play

- **Pass & play → Keep score** uses one phone. Enter both names and hand it to the named artist. The word hides automatically after the artist picks it. **Show word** toggles a private reminder on the phone.
- **Pass & play → Just for fun** lets anyone draw while everyone else guesses out loud. Tap **Guessed it!** or **Reveal word**, then pass the phone to whoever wants to draw next. Play unlimited turns without names or scores. The timer starts off.
- **2–8 phones → Private** lets a host choose settings and create a room. Others can scan the QR code, follow the invite link, or select **Join with a code** and enter their name and the five-character code.
- **2–8 phones → Public** lets you enter a nickname and tap **Join public game**. You'll join a waiting player with the same difficulty, round count and seconds per turn. If nobody matches, your phone opens a game and waits. Kids mode can differ between devices. The first match closes the public listing. People you don't know can see your nickname, drawings and guesses. Avoid sharing personal details.
- **Player 1**, your private room name and your public nickname share one saved name on this device. Edit it in any mode to update the others, or clear it to forget it. Player 2 has a separate saved name.
- After a correct guess, the TV shows who guessed the word and how many points they earned above the finished drawing.
- While the next artist picks a word, the last drawing loops on everyone else’s phones and the TV. **Settings → Replay speed** offers 1×, 2×, 4×, 8× and 16×. At the default 8×, a 60-second turn replays in 7.5 seconds. Each phone remembers its choice and controls the TV it connects to. A speed change restarts the current replay. Devices with reduced motion enabled show the finished picture.
- Open **Settings** from the top bar to put the landscape drawing pane on the **Left** or **Right**. The default is **Right**. You can switch mid-turn without losing your drawing. Portrait and TV layouts stay the same.
- With direct Chromecast, game sounds play only on the TV in Pass & play and private rooms. In public games, only the casting phone goes quiet. The casting phone’s sound button controls the TV effects. Spoken Kids clues stay on the artist’s device. Stopping the cast restores each phone’s sound preference.
- When you return to a game, Doodle Dash checks the saved Cast session and sends the current drawing to the TV again. If the TV no longer responds, tap **Cast to TV → Choose Chromecast** to reconnect.
- If the TV list fails to open, tap **Try again** or **Reset Cast**. Reset is also available after six seconds if the picker stalls. It reloads the app, restores your game or setup and reopens the Cast dialog. Tap **Choose Chromecast** again. The timer keeps running.
- **QR** opens a large invite on a player's phone or a small TV screen. Large TV views show the invite alongside the game. Anyone who scans the code can join. The first two players start playing. Up to six more can watch and wait for the next game. The host can finish the current game or choose **QR → Start next game** to bring everyone in early. A new game starts in round one with all scores at zero.
- On **Final scores**, the host of a private or public room can choose **Change game settings**, adjust difficulty, rounds and seconds per turn, then tap **Start next game**. Everyone stays connected, waiting players join and scores reset. **Play again** keeps the same settings.
- **Leave** removes a player and their score from a group. Everyone else keeps playing. If the artist leaves, the next artist draws. If only one active player remains and others are waiting, the next game starts with them. A game needs at least two people. Leaving a two-person game with nobody waiting closes the room.
- Tap **Guessed it!** for a correct spoken answer and select the winner when several people are guessing. There is no microphone or voice recording. Other players can also type an answer on their phones. The first correct guess ends the turn.
- Pick easy, medium or hard. Scored games have 1–10 rounds with three by default. Each player draws once per round. Every turn offers three prompts. Choosing one starts the clock if enabled. Set **Seconds per turn** from 1 to 3,600 before play. The default is 60.
- **Kids mode** starts on for new players. Toggle it during setup, at handoff or on **Pick a word**. Switching keeps all three choices and stops any spoken clue. Each device remembers its own choice. It works with the same words, difficulty and scoring. Tap a speaker to hear the word using the browser’s speech synthesis. Headphones keep it private. Speech depends on the device’s English voices and the game’s sound setting.
- Easy, Medium and Hard each have 1,792 prompts. Each turn offers three choices. Even with eight players and ten rounds, all 240 choices come from the same shuffled deck without repeats.
- Each word starts with a picture icon. Tap it to see a large picture and reveal just that thumbnail. All 5,376 prompts have offline pictures made with device emoji and small vector drawings. No image search or voice library is needed. Only the artist sees these controls. Looking before choosing a word keeps the timer stopped. During drawing, the clock keeps running.
- **Settings → Background music** controls an original, looping tune called *Pencil Parade*. It starts with play, continues between turns and fades out at final scores. The game makes the music on the device, so it works offline. In a private room only the host plays music by default. Guests can turn it on in Settings. Direct Cast moves the music to the TV, where the casting phone controls it. The main sound button mutes both music and effects.
- Tap **?** for scoring and rules. A correct guess earns the artist 50 points and the guesser 100 plus one point per second left in the first minute. Shorter turns award only the seconds left on the clock. On a 90-second turn a guess after 10 seconds earns 150 points, and a guess after 70 seconds earns 100. A timeout earns neither player any points.
- Draw with a finger, mouse or pen. With a keyboard, focus the canvas and press Space to lower or lift the pen. Move with the arrow keys and hold Shift for larger steps. Use the toolbar arrow keys to pick a color or tool.

## Updates

When a new version has downloaded, **Update available** appears on the setup screen. Choose **Update now** to reload this tab, or **Later** to keep playing. An **Update now** button stays on the setup screen. The prompt waits until you leave a game or disconnect a TV. Closing all copies of the game can also let the browser finish updating automatically.

## GitHub Pages

This site is built by the workflow in `.github/workflows/pages.yml`. In the repository’s **Settings → Pages**, select **GitHub Actions** as the publishing source. A push to `main` or a manual run of **Deploy Doodle Dash to GitHub Pages** installs pinned dependencies, tests the game, builds the PWA, verifies the production files in Chromium and deploys only `dist/`. The workflow obtains the path from GitHub Pages, so invite links, the service worker and the manifest stay within the project site.

For a local check of the published layout, use Node.js 24 and npm with Git subdirectory support (tested with npm 11.21.3) on Linux or macOS. The lockfile pins the multiplayer package to a specific commit.

```sh
npm ci
npx playwright install chromium
npm run build:pages
npm run test:pages
```

The default test path is `/doodle-dash/`. Use the same `VITE_BASE_PATH` for the build and tests if testing another path. To play that build locally, run `VITE_BASE_PATH=/doodle-dash/ npx vite preview` and open the URL it prints with that path.

The Pages tests use a local signaling fixture and Chromium’s WebRTC data channels. In a managed browser that blocks WebRTC, use `SIMULATE_RTC=1 npm test` and `SIMULATE_RTC=1 npm run test:pages` to check the game with simulated data channels. GitHub Actions uses the browser’s native channels. The receiver test simulates the Cast SDK. Neither test makes a connection to a public room or a physical TV.

### Live rooms on Pages

The static client uses [@chrisawad/multiplayer](https://github.com/chrisawad/Tic-Tac-Toe/tree/main/src/multiplayer) through `createGroupMultiplayer`. The package owns matchmaking, player and viewer connections, seat recovery, host handoff and relay access. [Doodle Dash’s adapter](src/peer.ts) supplies the game rules, prompt filtering, drawing limits and saved board format. The game keeps the original room addresses, public settings keys and resume tokens so older installs can join or update during a game.

The host phone keeps the game state and timer. PeerJS Cloud introduces the browsers, which exchange moves over encrypted WebRTC data channels. Public discovery supports eight simultaneous waiting hosts per site for each combination of game settings. A waiting slot carries only a room code and is released on match or departure. Private hosts and TV sessions never advertise. Network addresses and connection metadata are visible to the signaling infrastructure and peers. Restrictive networks can prevent a direct connection. Pass & play works offline.

### Backup connection

Phones and browser TVs try a direct connection first. If the host answers but the network blocks the connection, both screens can complete **Verify to connect**. The game then tries an encrypted WebRTC connection through Cloudflare TURN. A returning player keeps their saved seat and score. If you cancel verification during a reconnect, use **Retry now** when both screens are ready. Offline Pass & play and direct Chromecast need no relay.

The Pages workflow uses the public Actions variable `TURN_WORKER_URL` for `VITE_TURN_WORKER_URL`. Doodle Dash shares the [Tic-Tac-Toe relay service](https://github.com/ChrisAwad/Tic-Tac-Toe/tree/main/turn-worker) with Boxes. The shared package uses the v1 admission protocol for each link, including returning players and browser TVs. A host can request seven guests and a TV in one minute. If a shared address reaches the credential limit, the game waits one minute and requests a fresh verification once. The host sees one prompt at a time. A returning guest proves possession of their saved seat without putting the token in signaling or Worker requests. Each browser keeps its own temporary credentials in memory. The TURN key and Turnstile secret stay on the Worker.

For a separate deployment, configure the Worker's allowed origin and the Turnstile hostname for your site. Leave the URL unset to use the standard PeerJS configuration. For the isolated browser tests set `VITE_TURN_WORKER_URL=https://relay.example` in the environment of both the build and test commands. The tests intercept the Worker and verification requests and use local WebRTC channels.

### Returning to a game

Wake your phone or reopen the game in the same browser profile. The game asks the host for the latest drawing and scores. If the connection has gone quiet, it automatically reconnects using your saved seat. The original turn clock keeps running while a screen sleeps.

If you see **Reconnecting to your room…**, keep the host’s game open and tap **Retry now** to start a fresh attempt. If that stalls, guests with a saved seat can tap **Reload & rejoin**. This reopens the same seat without leaving the room or scanning the QR code again.

The game saves progress in the tab. If the tab closes, the game can restore a copy on the device for two hours after the last save. It includes the local game or the player's seat. A host also stores the board, scores, remaining words and room credentials. Leaving clears the active recovery copy. Private browsing, disabled storage, clearing site data or switching browsers can prevent recovery. Closing a tab does not send a departure. Use **Leave** while connected so the remaining group can continue and a connected player can take over hosting.

### Chromecast on Pages

The browser TV view works without additional configuration. Open the TV view on desktop Chrome and cast the TV tab to your Chromecast. The artist can keep drawing on their phone.

To launch the TV view directly from a phone, register a **Custom Web Receiver** with Google Cast using the public site's `receiver.html` URL, including the repository subpath. Set **Settings → Secrets and variables → Actions → Variables → CAST_APP_ID** to its public receiver app ID, then rerun the Pages workflow. Follow Google's receiver testing and publishing process for the intended devices. The sender sends the public board, timer and scores directly to the receiver. Game sounds go to the TV while casting. Kids mode speech stays local. The receiver allows up to 700 milliseconds for its audio output to resume, and discards muted or superseded sounds. The default Pages build leaves this option off until a receiver is registered. GitHub Actions is only used for testing and deployment.

## Run the alternative Node server locally

Use Node.js 24 and npm. Install FFmpeg with the libx264 encoder for Chromecast video. The rest of the game, including the browser TV view, runs without FFmpeg.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:3000 on the computer running the server. For two phones on the same trusted Wi-Fi, open the computer’s LAN address on both, for example http://192.168.1.15:3000. Use the LAN address on the host phone before creating the room so its QR code points to the right place. Regular HTTP on the LAN is suitable for local gameplay. Use HTTPS for installation and the Cast SDK.

For frontend development, keep the server running on 3000 and use `npm run dev` in another terminal. Vite proxies the game and video requests. The production build includes the service worker.

## Install

Open the HTTPS site in a full browser and tap **Install** beside the Cast button at the top of setup. The button hides in the installed app and when the browser confirms installation. On iOS, use Safari’s Share menu and select **Add to Home Screen**. After a successful first load, pass-and-play works offline. The live room, TV and casting features require a network.

If an older copy gets stuck opening or updating, open the [recovery link](https://chrisawad.github.io/doodle-dash/play.html) online in the same browser profile. It opens the game from a separate address and keeps the original app identity, saved names and settings. Return to the installed app and reopen it. There is no need to clear site data.

The game, styles, fonts and drawing assets ship together in the HTML. The worker keeps the last complete version available while it checks for updates. It verifies a new document against the build’s SHA-256 before offering it. The Pages workflow checks the live responses against the tested files after deployment, including the root and the recovery copy.

## TV options with the Node server

**Chromecast** works in a compatible Chrome browser on Android or desktop on the same Wi-Fi as the receiver. From the game, select **Cast to TV → Choose Chromecast** and select a TV. The app uses Google's Web Sender SDK and Default Media Receiver to play an on-demand 720p H.264 HLS feed. Expect a few seconds of video buffering. The TV must be able to fetch the stream over HTTPS without a browser sign-in page. The receiver sees a temporary unguessable media URL. Only the artist can see the secret before the result.

**Browser TV view** updates directly over WebSocket. Open **Cast to TV** on the artist's device and use the TV link on another screen. Alternatively, open **Cast to TV → Watch on TV** on the second screen and enter the displayed TV code. Use the full-screen control on the viewing screen. To cast, open the TV view in desktop Chrome and cast just that tab using Chrome's Cast menu. Casting the artist's tab would expose the prompts.

## Host the Node version on HTTPS

Use one long-lived server or container with a trusted HTTPS domain. The app serves the UI and its own backend on the same port. The central WebSocket room service and FFmpeg video encoder require a server.

```sh
docker build -t doodle-dash .
docker run --init --name doodle-dash -p 127.0.0.1:3000:3000 doodle-dash
```

A reverse proxy such as Caddy can terminate TLS and forward WebSocket upgrades. Example Caddyfile, replacing the sample domain with one pointing to your host.

```caddyfile
draw.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

Keep the original Host or supply a trusted X-Forwarded-Host, pass WebSocket upgrades through on /play, and forward /cast without caching or buffering live segments. The service binds to 0.0.0.0 and honors the PORT environment variable. Only the temporary media paths under /cast need unauthenticated cross-origin reads for the receiver.

Rooms and scores live in memory on this one instance and expire after two idle hours. A server restart clears them. Keep room codes private. Anyone with the code can view that room, and the first guest to join an open game takes its second seat. The server caps rooms at 256 and concurrent video feeds at four. Encoders stop after 30 seconds without a media request. This configuration is intended for small groups. Limit traffic at the proxy if running a public service.

## Verify

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser suite uses system Chromium when available, or set CHROMIUM_PATH. It covers two independent player contexts, the spectator screen, live strokes, undo, reconnects, spoken and typed answers, timeouts, responsive layouts and offline navigation. The sender test simulates the Google Cast session and uses a real encoded playlist. The video test decodes an actual segment to check for a newly drawn stroke. Physical discovery and playback require a Chromecast on your network.
