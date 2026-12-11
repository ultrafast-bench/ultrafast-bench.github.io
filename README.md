# Ultrafast-Bench Project Page (`project-page` branch)

Static project website for **Ultrafast-Bench** (ready for GitHub Pages from branch root).

## Structure

```text
index.html                        Main project page (leaderboard, trajectories, Get Started, blog)
details.html                      Redirect shim -> index.html#more
assets/css/site.css               Stylesheet
assets/js/{data,main,traj,traj_acts}.js   Leaderboard data & interactive visualisations
assets/img/                       Vendor & partner icons (SVG / PNG)
standalone/ultrafast-bench.html   Self-contained home page (open directly in any browser)
standalone/ultrafast-bench-blog.html   Self-contained Blog page (the two link to each other)
scripts/export_standalone.py      Rebuilds standalone/ultrafast-bench.html from source files
```

## Local preview

```bash
python3 -m http.server 8080
# Open http://localhost:8080/
```

Or open [standalone/ultrafast-bench.html](standalone/ultrafast-bench.html) directly in a browser without a web server.

## Rebuild standalone HTML after edits

```bash
python3 scripts/export_standalone.py
```
