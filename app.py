import base64
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="Star Fashion Sadipur", page_icon="⭐", layout="wide")

# Hide Streamlit's own header, menu and padding so the store fills the page
st.markdown(
    """
    <style>
      #MainMenu, header, footer {visibility: hidden;}
      .block-container {padding: 0 !important; max-width: 100% !important;}
    </style>
    """,
    unsafe_allow_html=True,
)

ROOT = Path(__file__).parent


@st.cache_data
def build_page() -> str:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css" / "style.css").read_text(encoding="utf-8")
    data_js = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
    app_js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")

    # Put the CSS and JS directly inside the page
    html = html.replace('<link rel="stylesheet" href="css/style.css">', f"<style>{css}</style>")
    html = html.replace('<script src="js/data.js"></script>', f"<script>{data_js}</script>")
    html = html.replace('<script src="js/app.js"></script>', f"<script>{app_js}</script>")

    # Swap every image path for an embedded copy of the photo
    for img in (ROOT / "images").glob("*.*"):
        ext = img.suffix.lower().lstrip(".")
        mime = "jpeg" if ext in ("jpg", "jpeg") else ext
        b64 = base64.b64encode(img.read_bytes()).decode()
        html = html.replace(f"images/{img.name}", f"data:image/{mime};base64,{b64}")
    return html


try:
    components.html(build_page(), height=2200, scrolling=True)
except FileNotFoundError as e:
    st.error(f"File missing in the repository: {e.filename}. "
             "Check that index.html, css/, js/ and images/ are at the top level.")
