"""Build the web font from the packaged OFL original with fonttools[woff]."""
from pathlib import Path
from fontTools import subset

web = Path(__file__).resolve().parents[1] / "web"
fonts = web / "public" / "fonts"
chars = set("".join(
    path.read_text() for path in [web / "index.html", *(web / "src").rglob("*")]
    # Long, lazy-loaded game records use the system serif. Avoid shipping
    # thousands of unused characters in the menu font on every visit.
    if path.name not in ("classics.json", "journey.json")
    and path.suffix in (".ts", ".html", ".css", ".json")
))
options = subset.Options()
options.flavor = "woff2"
font = subset.load_font(str(fonts / "MaShanZheng.ttf"), options)
cut = subset.Subsetter(options)
cut.populate(text="".join(sorted(chars)))
cut.subset(font)
subset.save_font(font, str(fonts / "jade-brush.woff2"), options)
