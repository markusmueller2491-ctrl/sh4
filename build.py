"""Joins src/ and vendor/ into one self-contained page per game: index.html (Secret Hitler for four)
and berlin/index.html (Berlin 1919). Run: python3 build.py"""
import base64, pathlib
R = pathlib.Path(__file__).parent
rd = lambda p: (R / p).read_text(encoding="utf-8")
b64 = lambda n: base64.b64encode((R / "vendor" / n).read_bytes()).decode()
RANGES = [("jost-latin-ext-wght-normal.woff2", "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF"),
          ("jost-latin-wght-normal.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC")]
font = "<style>/* Jost, SIL Open Font License 1.1 */\n" + "".join(
    f"@font-face{{font-family:Jost;font-weight:100 900;src:url(data:font/woff2;base64,{b64(n)}) format('woff2');unicode-range:{u}}}\n"
    for n, u in RANGES) + "</style>"
PAGES = {
    "classic": ("index.html", "Secret Hitler for four", 'Also here: <a href="berlin/">Berlin 1919</a>.',
                """<meta name="claude:search" content="An unofficial companion app for playing the social deduction board game Secret Hitler with four people on one shared laptop, with the computer as fifth player. Players can join on their phones with a room code, like a party game. It deals secret roles, passes hidden policy tiles between President and Chancellor, counts votes and keeps the board. Any seat can be a bot, a table mode works alongside the physical board, a no-computer mode has four seats, and a rules test plays thousands of bot games. Yellow, red, blue and black geometric poster look.">"""),
    "berlin": ("berlin/index.html", "Berlin 1919", 'Also here: <a href="../">Secret Hitler for four</a>.',
               """<meta name="claude:search" content="Berlin 1919, a social deduction game for 5 to 8 chairs, adapted from Secret Hitler. Social Democrats and Liberals defend the young Republic against Rosa Luxemburg and Karl Liebknecht, with an election calendar, the Freikorps, anonymous headlines, a general strike and secret goals. Players join on their phones with a room code, any seat can be a computer, and a street organ plays workers' songs of the time.">"""),
}
for game, (path, title, other, meta) in PAGES.items():
    page = (rd("src/page.html").replace("<!-- META -->", meta).replace("<!-- TITLE -->", title).replace("<!-- OTHER -->", other)
            .replace("<!-- FONT -->", font).replace("/* PEERJS */", rd("vendor/peerjs.min.js")).replace("/* QRCODE */", rd("vendor/qrcode.js")))
    # One script on purpose: ui.js opens a function that main.js closes, so the parts share one scope.
    parts = [rd(f"src/{f}.js") for f in ("engine", "ui", "phones", "main")]
    parts.insert(3, rd("src/music.js") if game == "berlin" else "const music=null; // only Berlin 1919 has music\n")
    (R / path).parent.mkdir(exist_ok=True)
    (R / path).write_text(page + f"const GAME='{game}';\n" + "".join(parts) + "</script></body></html>\n", encoding="utf-8")
    print(path, "written")
