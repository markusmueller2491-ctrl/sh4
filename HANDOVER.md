# Handover: Secret Hitler for four

An unofficial companion app that lets four people play Secret Hitler, with the computer as the fifth player. A laptop shows the shared screen. Each player uses their own phone for their role, votes and policy tiles, as in Jackbox. It is meant to be used alongside the physical board.

**Status:** built and tested locally. Not deployed yet. Never tried with real phones over the internet.

## First task: put it on GitHub Pages

The owner wants GitHub only, with no Cloudflare or other server accounts.

1. Run `npm install`, `npm run build` and `npm test`.
2. Confirm the repository name with the owner (suggested: `sh4`). Remind them that free GitHub Pages needs a **public** repository, and that their username appears in the web address. Get a yes before creating it.
3. Create the repository, push, and turn on Pages from the root of `main`:

   ```sh
   git init -b main && git add -A && git commit -m "Secret Hitler for four"
   gh repo create sh4 --public --source . --push
   gh api -X POST "repos/{owner}/sh4/pages" -f "source[branch]=main" -f "source[path]=/"
   ```

   If the last command fails, use Settings > Pages > Branch: `main`, folder `/ (root)`.
4. Wait a minute or two, then open `https://<username>.github.io/sh4/`.

### Done when

- The live page opens on the laptop, and **Open the room** shows a code and a QR code with no connection error.
- Two real phones, ideally one iPhone and one Android, join by QR code and see their roles. Set the other two people to Computer for this test.
- One phone is locked for 30 seconds, then reconnects to the same chair.
- One round works from nomination to an enacted policy.

Only the owner can do the phone checks. Ask them for the results rather than assuming they passed.

## Files

| Path | What it is |
|---|---|
| `index.html` | Secret Hitler for four, built as one self-contained file. Never edit it by hand |
| `berlin/index.html` | Berlin 1919, built the same way. Never edit it by hand |
| `build.py` | Joins `src/` and `vendor/` into the two pages |
| `src/engine.js` | Rules and computer players. Pure state, no page code |
| `src/ui.js` | Setup, table mode, on-screen board and pass-the-laptop screens |
| `src/phones.js` | Room, connections, what each phone may see, phone screens |
| `src/music.js` | The street organ and its songs. Only in the Berlin 1919 page |
| `src/main.js` | Drawing, button handlers, saving and start-up |
| `src/page.html` | Page shell and all styles |
| `vendor/` | PeerJS 1.5.4, qrcode-generator 1.4.4 and the Jost font |
| `tests/engine.test.js` | Random games, rule checks, role fairness and win rates |
| `tests/berlin.test.js` | The same for Berlin 1919, with every table size |
| `tests/phones_e2e.py` | One laptop and four phones play full games |

`ui.js`, `phones.js` and `main.js` share one function: `ui.js` opens it and `main.js` closes it. It must not be a bare `{ }` block. Until 2026-12-24 it was, and neither game started in Safari. They are not modules and do not run alone.

## How it works

- **The laptop is the host and holds the whole game.** Phones connect straight to it with PeerJS (WebRTC). PeerJS's free cloud service only introduces the devices to each other.
- `viewFor(seat)` builds everything a phone receives. **Any new secret must pass through it**, for that seat only.
- `obey(seat, message)` checks every phone action against the seat, the phase and a step number, which drops late or repeated taps.
- Each phone keeps a random token in its browser. The token gets it back into its chair after a reload.
- The game is saved in the laptop's browser under `sh4-v3`. After a reload the app asks whether to continue or deal new roles. A new deal is the main choice if nobody has voted yet or the game is over an hour old. Changing the key discards every saved game. **Reshuffle roles** deals a new game to the same chairs at any time, after a second tap. On the setup screen it shuffles the roles that the next game will use.
- Computer players use only what their seat may know. They reason from the tiles they handled and which governments enacted what. They ignore votes and what people say.
- A Fascist computer plans by stage. **Early** it votes and nominates as a Liberal would, gives a Liberal Chancellor two Liberal tiles when it can, and rarely plays a Fascist tile when the President would know. **In the middle** it takes more chances. **Late** (one Liberal policy or two Fascist policies from the end) it backs its partner openly and blocks Liberal teams. A computer Hitler sabotages less, to stay electable. The numbers are in `sabotage` and `fascistVote`.
- Opened as a local file, the app turns phones off and works offline with one shared laptop.

## Berlin 1919

A second game built from the same code, with its own address: https://markusmueller2491-ctrl.github.io/sh4/berlin/. The Coalition (Social Democrats and Liberals) plays against the Spartacists (Luxemburg, Liebknecht, and Jogiches with 7 or 8 chairs). It has 5 to 8 chairs and no table mode.

- **Two pages, one source.** `build.py` sets `GAME` to `classic` or `berlin`. It decides the title, the rules on offer, the music and the save key. The owner wants the Secret Hitler address to stay as it is, with only that game.
- **Separate saves.** Both pages share one web origin, so Berlin 1919 saves under `berlin-v1`. Each page ignores a saved game that belongs to the other.
- **Music:** `src/music.js` plays five workers' songs as a Berlin street organ, on the laptop only: Die Internationale, Brüder zur Sonne zur Freiheit, Warszawianka, Bandiera rossa and Auf, auf zum Kampf. It plays written notes, so there are no recordings to license. The first four melodies come from the scores on Wikipedia, the last from a sheet the owner supplied (a folk tune). Only the tunes are used, no words. It starts with the room or the deal, because browsers block sound before a click. Auf, auf zum Kampf always opens, then the rest follow in random order. **Next song** skips. If the browser blocks the sound, the board says so and any click starts it. The button in the header turns it off, and the laptop remembers that (`berlin-music`). Do not add the Einheitsfrontlied: it is from 1934 and probably still protected.
- **Same engine.** `berlin(chairs, extras)` returns a rule set like the ones in `PRESETS`. Inside, `L` is the Coalition and its Republic policies, `F` the Council policies, `H` Liebknecht. Words come from `WORDS`, colors from `[data-theme=berlin]`. The original game does not change.
- **Election:** the eighth policy enacted by a government brings the election, and the Coalition wins. Failed votes must not move the calendar. If they did, the Coalition could win by always voting Nein.
- **Freikorps:** the fourth and fifth Council policies let the President call them, if the Chancellor agrees. The first call removes a player. The second makes everyone lose.
- **Headlines:** one unsigned headline per player, two for Luxemburg. They appear before the next President. `plant` and `edition` handle them. The author is kept only in `queue` and `print`, never in the log or on another phone. Computers write headlines too, and believe them a little (`RUMOR`).
- **General strike:** after three failed governments. If more than half strike, there is no tile and the election moves back by one government. It works once per game, or a Coalition that always votes Nein and strikes could go on forever.
- **Rival allies:** a secret goal for everyone in the Coalition (`GOALS`). It never changes who wins. Computers get goals but do not play for them.
- The strike and the rival allies start switched on from 6 chairs, at the owner's request. Headlines and strikes need phones.
- **Tone:** the Spartacists are a side with their own cause, not stand-ins for the Nazis. The end screen says what really happened.

| Chairs | Coalition | Spartacists | Council tiles | Start |
|---|---|---|---|---|
| 5 | 3 | 2 | 14 | Empty board |
| 6 | 4 | 2 | 13 | One Council policy |
| 7 | 4 | 3 | 11 | Empty board |
| 8 | 5 | 3 | 14 | Empty board |

## Decisions to keep

- **Five seats, official 5-player rules:** 3 Liberals, 1 Fascist and Hitler, with 6 Liberal and 11 Fascist tiles. The Fascist and Hitler know each other.
- **No 2 against 2 mode.** It was removed because two Fascists who always vote No can block every government. Liberals then won about 38% of games on luck alone.
- **Lone Hitler** is a four-seat house rule without a computer: 5 Liberal and 11 Fascist tiles, and both sides need 5 policies.
- **"Hitler is always a person"** is on by default, at the owner's request. The computer can still be the Fascist, in about 1 game in 4. The computer players are not told about this setting.
- **The people never all get the same roles two games in a row**, at the owner's request. One of them can still get the same role again. Lone Hitler is exempt, because there it would tell everyone that the last Hitler is now a Liberal.
- **Votes stay hidden until everyone has voted.** Then all votes are shown, as in the real game.
- **With phones, people type their names on their phones.** The laptop only sets which chairs are people. Without phones, names are typed on the laptop. Chair numbers are the same on the laptop and the phones. Before the deal, the arrows on the join screen change the order, computer included.
- **The app is the draw pile**, because the computer cannot see cardboard tiles.
- **Role screens look the same for every role**, so color cannot give anyone away.
- **Play without phones** must keep working. It is the fallback if a phone or the network fails mid-game.
- **Text style:** short, plain sentences in sentence case. No em dashes.
- **Look:** yellow, red, blue and black, the Jost typeface, a circle for Liberals and a triangle for Fascists.

## Tests

```sh
npm install
npm test                                   # about 30 seconds
pip install playwright && playwright install chromium
npm run test:phones                        # about 1 to 2 minutes
```

Set `CHROME=/path/to/chrome` to use an installed Chrome. Screenshots go to `tests/out/`.

Last results:

- **Rules:** 80,000 random games with no broken rules. When only computers play, Liberals win about 53%.
- **Berlin 1919:** 24,000 random games with no broken rules. When only computers play, the Coalition wins about 48 to 54% at every table size. If it always votes Nein, it wins 4 to 12%. Three phones and three computers played full games in browser tabs, with headlines, a strike and the Freikorps. `phones_e2e.py` does not cover this game yet.
- **Music:** each song was rendered and measured. The notes were on pitch, the volume was then raised, because the owner could not hear it (the loudest peak is now about half of full volume), and the melody and chords have the same length. Nobody has judged it by ear yet.
- **Phones:** 10 full games with no errors. 2,295 messages were checked and no phone received another player's secrets. A reloaded phone and a reloaded laptop both rejoined with the same roles.

## Not tested, and known limits

- **PeerJS's real cloud service.** The tests use a local stand-in, because the build environment blocked the real one.
- **Real iPhones.** On 2026-12-24 both games ran from start to finish in macOS's WebKit (Safari 17's engine), with one simulated phone joining over the real PeerJS service. No real iPhone has been tried. Check that both pages start in Safari after every change: Chrome accepts code that Safari refuses.
- **Difficult networks.** Some company, guest or mobile networks may block direct connections. The same Wi-Fi is the safest choice. If this happens, look at PeerJS's `config.iceServers` with a relay (TURN) server.
- **The laptop must stay awake with the page open.** After a laptop reload, phones took about 11 seconds to return.
- **The host is trusted.** Someone using developer tools on the laptop could read all roles.

`window.PEER_OPTS` overrides the PeerJS settings. The tests use it to reach the local server.

## License

Adapted from [Secret Hitler](https://www.secrethitler.com) by Mike Boxleiter, Tommy Maranges, Max Temkin and Mac Schubert, under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Keep the credit in the footer, keep the project non-commercial, and share changes under the same license.

PeerJS and qrcode-generator use the MIT License. Jost uses the SIL Open Font License 1.1.
