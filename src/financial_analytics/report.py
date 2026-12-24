"""Build the dashboard as one self-contained HTML file."""

import json
from importlib.resources import files
from typing import Any

SCRIPTS = ("format.js", "stats.js", "charts.js", "dashboard.js", "upload.js", "main.js")


def render_dashboard(analyses: list[dict[str, Any]]) -> str:
    """Insert the styles, scripts and results into the page template."""
    web = files("financial_analytics") / "web"
    read = lambda name: (web / name).read_text(encoding="utf-8")  # noqa: E731

    # "</" is escaped so that no company name can close the script tag early.
    data = json.dumps(analyses, allow_nan=False).replace("</", "<\\/")
    return (
        read("dashboard.html")
        .replace("/* {{ styles }} */", read("styles.css"))
        .replace("/* {{ scripts }} */", "\n".join(read(name) for name in SCRIPTS))
        .replace("/* {{ data }} */ []", data)
    )
