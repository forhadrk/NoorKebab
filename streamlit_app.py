"""
Noor's Kebab & Pizza House – website design demo on Streamlit.

Streamlit cannot serve plain .html files with working links between them,
so this app:
  1. reads index.html and the four design pages,
  2. inlines the shared JS files and the snapshot images into each page,
  3. shows them inside one viewer with a top bar to switch between pages.

Links inside the pages (e.g. "Open design" on index.html) switch the viewer
to that page instead of trying to load a separate file.

Run locally:   streamlit run streamlit_app.py
"""

import base64
import hashlib
import json
import re
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

ROOT = Path(__file__).parent

PAGES = {
    "index": ("All designs", "index.html"),
    "design-1": ("1 · Bold Pop", "design-1.html"),
    "design-2": ("2 · Night Grill", "design-2.html"),
    "design-3": ("3 · Fresh & Clean", "design-3.html"),
    "design-4": ("4 · App Style", "design-4.html"),
}

# Injected into every page: page links switch the viewer instead of navigating.
LINK_INTERCEPT = """
<script>
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[href]");
  if (!a) return;
  var m = (a.getAttribute("href") || "").match(/^(index|design-[1-4])\\.html$/);
  if (m && window.parent && window.parent.showPage) {
    e.preventDefault();
    e.stopPropagation();
    window.parent.showPage(m[1]);
  }
}, true);
</script>
"""


def read_text(path: Path) -> str:
    # utf-8-sig also strips a BOM if a file was saved with one
    return path.read_text(encoding="utf-8-sig")


def site_version() -> str:
    """Fingerprint of every file the pages are built from.

    It is passed into the cached functions below, so when a push changes any
    HTML, JS or snapshot (even with streamlit_app.py unchanged) the cache key
    changes and the pages are rebuilt instead of served from the old cache.
    """
    h = hashlib.sha1()
    files = [ROOT / f for _, f in PAGES.values()]
    files += sorted((ROOT / "shared").glob("*.js")) + sorted((ROOT / "snapshots").glob("*.png"))
    for f in files:
        if f.exists():
            h.update(f.name.encode())
            h.update(f.read_bytes())
    return h.hexdigest()


@st.cache_data(show_spinner=False, max_entries=20)
def build_page(filename: str, version: str) -> str:
    html = read_text(ROOT / filename)

    # Inline <script src="shared/xxx.js"></script>
    def inline_script(match: re.Match) -> str:
        js = read_text(ROOT / match.group(1))
        return "<script>\n" + js + "\n</script>"

    html = re.sub(r'<script src="(shared/[^"]+\.js)"></script>', inline_script, html)

    # Inline snapshot images as base64 data URIs
    def inline_img(match: re.Match) -> str:
        data = base64.b64encode((ROOT / match.group(1)).read_bytes()).decode()
        return f'src="data:image/png;base64,{data}"'

    html = re.sub(r'src="(snapshots/[^"]+\.png)"', inline_img, html)

    # Add the link interceptor just before </body>
    return html.replace("</body>", LINK_INTERCEPT + "</body>", 1)


@st.cache_data(show_spinner=False, max_entries=20)
def build_viewer(start: str, version: str) -> str:
    pages = {key: build_page(file, version) for key, (_, file) in PAGES.items()}
    # Safe to embed inside <script>: escape "</" so pages can't close the tag
    pages_json = json.dumps(pages).replace("</", "<\\/")
    tabs = "".join(
        f'<button data-p="{key}">{label}</button>' for key, (label, _) in PAGES.items()
    )
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  *{{box-sizing:border-box;margin:0;padding:0}}
  html,body{{height:100%;background:#2A272C;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}}
  .bar{{height:52px;display:flex;align-items:center;gap:8px;padding:0 12px;background:#2A272C;
        overflow-x:auto;scrollbar-width:none;white-space:nowrap}}
  .bar::-webkit-scrollbar{{display:none}}
  .brand{{color:#FCDA25;font-weight:800;letter-spacing:1px;margin-right:6px;font-size:14px}}
  .bar button{{flex:0 0 auto;border:1px solid rgba(255,246,214,.25);background:transparent;color:#FFF6D6;
               padding:7px 14px;border-radius:999px;font:600 13px system-ui,sans-serif;cursor:pointer}}
  .bar button.on{{background:#FCDA25;border-color:#FCDA25;color:#2A272C}}
  iframe{{display:block;width:100%;height:calc(100% - 52px);border:0;background:#fff}}
</style></head>
<body>
  <div class="bar"><span class="brand">NOOR'S</span>{tabs}</div>
  <iframe id="view" title="Website preview"></iframe>
<script>
  var PAGES = {pages_json};
  var view = document.getElementById("view");
  function showPage(key) {{
    if (!PAGES[key]) key = "index";
    view.srcdoc = PAGES[key];
    document.querySelectorAll(".bar button").forEach(function (b) {{
      b.classList.toggle("on", b.dataset.p === key);
      if (b.dataset.p === key) b.scrollIntoView({{inline: "center", block: "nearest"}});
    }});
  }}
  window.showPage = showPage;
  document.querySelectorAll(".bar button").forEach(function (b) {{
    b.onclick = function () {{ showPage(b.dataset.p); }};
  }});
  showPage({json.dumps(start)});
</script>
</body></html>"""


st.set_page_config(
    page_title="Noor's Kebab & Pizza House – Website Designs",
    page_icon="🥙",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Full-screen viewer: hide Streamlit chrome and let the iframe fill the window
st.markdown(
    """
    <style>
      [data-testid="stHeader"], [data-testid="stToolbar"], footer {display:none !important;}
      [data-testid="stMainBlockContainer"], .block-container {padding:0 !important; max-width:100% !important;}
      [data-testid="stAppViewContainer"] {background:#2A272C;}
      [data-testid="stVerticalBlock"] {gap:0 !important;}
      iframe {height:100vh !important; height:100dvh !important; width:100% !important; display:block;}
    </style>
    """,
    unsafe_allow_html=True,
)

# Optional deep link, e.g. ...streamlit.app/?page=design-2
start_page = st.query_params.get("page", "index")
if start_page not in PAGES:
    start_page = "index"

components.html(build_viewer(start_page, site_version()), height=900, scrolling=False)
