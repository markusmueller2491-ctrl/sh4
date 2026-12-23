"""Joins src/ and vendor/ into the single file index.html. Run: python3 build.py"""
import base64, pathlib
R = pathlib.Path(__file__).parent
rd = lambda p: (R / p).read_text(encoding="utf-8")
b64 = lambda n: base64.b64encode((R / "vendor" / n).read_bytes()).decode()
RANGES = [("jost-latin-ext-wght-normal.woff2", "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF"),
          ("jost-latin-wght-normal.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC")]
font = "<style>/* Jost, SIL Open Font License 1.1 */\n" + "".join(
    f"@font-face{{font-family:Jost;font-weight:100 900;src:url(data:font/woff2;base64,{b64(n)}) format('woff2');unicode-range:{u}}}\n"
    for n, u in RANGES) + "</style>"
page = (rd("src/page.html").replace("<!-- FONT -->", font)
        .replace("/* PEERJS */", rd("vendor/peerjs.min.js")).replace("/* QRCODE */", rd("vendor/qrcode.js")))
# One script on purpose: ui.js opens a block that main.js closes, so the parts share one scope.
script = "".join(rd(f"src/{f}.js") for f in ("engine", "ui", "phones", "main"))
(R / "index.html").write_text(page + script + "</script></body></html>\n", encoding="utf-8")
print("index.html written")
