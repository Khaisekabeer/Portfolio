"""Writes the Projects section and the projects folder dialog into index.html.

    python tools/build_projects.py index.html      (from the site folder)

Edit the projects in tools/projects_data.py, then run that.

Replaces everything between the <!-- ─── Projects ─── --> and
<!-- ─── Experience ─── --> comments, the <!-- vault --> block before </body>,
and the stack dock between <!-- dock --> and <!-- /dock --> in Focus Areas.
"""
import json
import os
import re
import sys
from html import escape as e

sys.path.insert(0, __import__("os").path.dirname(__file__))
from projects_data import P, CATS, STACK, SKILL_META  # noqa: E402

INDEX = sys.argv[1]
FEATURED = [p for p in P if p.get("featured")]
N = len(P)
AWARDS = sum(1 for p in P if any(w in p["badge"] for w in ("First", "Third")))
REPOS = sum(1 for p in P if any("github.com" in u for _, u in p["links"]))
ICONS = json.load(open(os.path.join(os.path.dirname(__file__), "stack_icons.json"), encoding="utf-8"))


def uses(p, terms):
    """Does the project list this tool? Whole words: "React" matches "React Native", not "Reactor"."""
    text = " | ".join(p["tools"])
    return any(re.search(r"(?<![\w.])" + re.escape(t) + r"(?![\w])", text) for t in terms)


TOOLS_OF = {p["id"]: [slug for slug, _, terms in STACK if uses(p, terms)] for p in P}


def ind(text, n):
    pad = " " * n
    return "\n".join(pad + l if l.strip() else "" for l in text.strip("\n").split("\n"))


def badge(p):
    cls = "badge badge--live" if p.get("live") else "badge"
    dot = '<span class="badge__dot" aria-hidden="true"></span>' if p.get("live") else ""
    return f'<span class="{cls}">{dot}{e(p["badge"])}</span>'


def links(p, cls="chip chip--link"):
    out = []
    for label, url in p["links"]:
        out.append(
            f'<a class="{cls}" href="{e(url)}" target="_blank" rel="noopener">{e(label)}'
            f'<span class="visually-hidden"> for {e(p["title"])} (opens in a new tab)</span>'
            f'<span class="chip__arrow" aria-hidden="true">↗</span></a>'
        )
    return "\n".join(out)


def stat(label, was, now):
    if was:
        value = (f'<span class="stat__was"><span class="visually-hidden">from </span>{e(was)}</span>'
                 f'<span class="stat__arrow" aria-hidden="true">→</span>'
                 f'<span class="visually-hidden"> to </span>{e(now)}')
    else:
        value = e(now)
    return (f'<div class="stat">\n  <dt class="stat__label">{e(label)}</dt>\n'
            f'  <dd class="stat__value">{value}</dd>\n</div>')


def media(p, cls, overlay=False):
    """The project's picture or video, or (until there is one) its headline number."""
    m = p.get("media")
    stat_html = ""
    if overlay and p.get("hero"):
        v, l = p["hero"]
        stat_html = (f'<p class="hero-stat">'
                     f'<span class="hero-stat__value">{e(v)}</span>'
                     f'<span class="hero-stat__label">{e(l)}</span></p>')
    if m and m.get("kind") == "video":
        poster = f' poster="{e(m["poster"])}"' if m.get("poster") else ""
        extra = f" {cls}--photo" if stat_html else ""
        return (f'<div class="{cls}{extra}"><video src="{e(m["src"])}"{poster} muted loop playsinline '
                f'preload="metadata" data-autoplay aria-label="{e(m.get("alt", ""))}"></video>{stat_html}</div>')
    if m:
        extra = f" {cls}--photo" if stat_html else ""
        if m.get("shot"):
            extra += f" {cls}--shot"
        w = m.get("w", 960)
        h = m.get("h", 600)
        return (f'<div class="{cls}{extra}"><img src="{e(m["src"])}" width="{w}" height="{h}" '
                f'alt="{e(m.get("alt", ""))}" loading="lazy" decoding="async">{stat_html}</div>')
    if p.get("hero"):
        v, l = p["hero"]
        return (f'<div class="{cls} {cls}--hero"><p class="hero-stat">'
                f'<span class="hero-stat__value">{e(v)}</span>'
                f'<span class="hero-stat__label">{e(l)}</span></p></div>')
    return ""


def doc_stats(p):
    if not p.get("stats"):
        return ""
    body = "\n".join(stat(*x) for x in p["stats"])
    return f'<dl class="doc__stats">\n{ind(body, 2)}\n</dl>'


def deck_card(i, p):
    m = p.get("media")
    bg = ""
    if m and m.get("kind") != "video":
        bg_cls = "deck__bg deck__bg--shot" if m.get("shot") else "deck__bg"
        w = m.get("w", 960)
        h = m.get("h", 600)
        bg = (f'\n    <img class="{bg_cls}" src="{e(m["src"])}" width="{w}" height="{h}" '
              f'alt="" aria-hidden="true" loading="lazy" decoding="async">')
    return f'''
<li class="deck__item" style="--i: {i}">
  <article class="deck__card glass" aria-labelledby="deck-{p["id"]}" data-file-card="{p["id"]}">{bg}
    <span class="deck__sheen" aria-hidden="true"></span>
{ind(media(p, "deck__media", overlay=True), 4)}
    <div class="deck__main">
      <div class="deck__meta">
        <span class="deck__index" aria-hidden="true">{i + 1:02d} <span>/ {len(FEATURED):02d}</span></span>
        {badge(p)}
      </div>
      <h3 class="deck__title" id="deck-{p["id"]}">{e(p["title"])}</h3>
      <p class="deck__kicker">{e(p["kicker"])}</p>
      <p class="deck__desc">{e(p["line"])}</p>
      <div class="deck__actions">
        <button class="chip chip--link chip--open" type="button" data-open-file="{p["id"]}" aria-haspopup="dialog">Open file<span class="visually-hidden">: {e(p["title"])}</span><span class="chip__arrow" aria-hidden="true">→</span></button>
{ind(links(p), 8)}
      </div>
    </div>
  </article>
</li>'''


FOLDER_PATH = ("M0 30a14 14 0 0 1 14-14h62c5.6 0 8.6 1.9 11.8 6.2l6.4 8.6c3.2 4.3 6.2 6.2 11.8 6.2"
               "H226a14 14 0 0 1 14 14V166a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14Z")


def folder():
    papers = []
    for k, p in enumerate(FEATURED[:3]):
        papers.append(
            f'<span class="folder__paper folder__paper--{k + 1}">'
            f'<span class="folder__ptitle">{e(p["title"])}</span>'
            '<i></i><i></i><i></i><i></i><i></i></span>')
    return f'''
<a class="folder" href="https://github.com/Khaisekabeer" data-open-vault>
  <span class="folder__stage" aria-hidden="true">
    <span class="folder__body">
      <svg class="folder__back" viewBox="0 0 240 180" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="folder-back-fill" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" class="folder__stop folder__stop--1"/>
            <stop offset="1" class="folder__stop folder__stop--2"/>
          </linearGradient>
        </defs>
        <path d="{FOLDER_PATH}" fill="url(#folder-back-fill)"/>
        <path class="folder__back-rim" d="{FOLDER_PATH}" fill="none" vector-effect="non-scaling-stroke"/>
      </svg>
{ind(chr(10).join(papers), 6)}
      <span class="folder__front">
        <span class="folder__name">/projects</span>
        <span class="folder__count">{N} files</span>
      </span>
    </span>
    <span class="folder__floor"></span>
  </span>
  <span class="visually-hidden">Open the projects folder: all {N} projects</span>
</a>'''


def section():
    deck = "\n".join(deck_card(i, p) for i, p in enumerate(FEATURED))
    return f'''    <!-- ─── Projects ─── -->
    <!-- Generated from the CV and GitHub (tools/build_projects.py). -->
    <section class="section section--projects" id="projects" aria-labelledby="projects-title">
      <div class="container">
        <header class="section__head" data-reveal>
          <p class="section__label">Selected Work</p>
          <h2 class="section__title" id="projects-title">Things I've built.</h2>
          <p class="section__subtitle">
            Live systems people use, hackathon winners and research reproductions,
            from GPS firmware on a bus to circuits on a quantum computer.
          </p>
        </header>

        <ol class="deck" role="list" aria-label="Featured projects">
{ind(deck, 10)}
        </ol>

        <div class="vault-entry">
          <div class="vault-entry__text" data-reveal>
            <p class="section__label">The archive</p>
            <h3 class="vault-entry__title">Everything else is in the folder.</h3>
            <p class="vault-entry__desc">
              All {N} projects from my CV and GitHub: coursework that went further,
              hackathon builds and side projects. Open it, pick a file, and press
              <kbd>esc</kbd> to step back out.
            </p>
            <ul class="vault-entry__facts" role="list">
              <li><strong>{N}</strong> projects</li>
              <li><strong>{AWARDS}</strong> hackathon awards</li>
              <li><strong>{REPOS}</strong> public repos</li>
            </ul>
          </div>
{ind(folder(), 10)}
        </div>
      </div>
    </section>

'''


def file_card(p):
    return f'''
<li class="files__item" data-cat="{p["cat"]}" data-tools="{" ".join(TOOLS_OF[p["id"]])}" data-file="{p["id"]}">
  <button class="file" type="button" data-open-file="{p["id"]}">
    <span class="file__tab">{e(CATS[p["cat"]])}</span>
    <span class="file__title">{e(p["title"])}</span>
    <span class="file__line">{e(p["line"])}</span>
    <span class="file__foot">{e(p["badge"])}</span>
  </button>
</li>'''


def doc(p):
    points = "\n".join(f"<li>{e(x)}</li>" for x in p["points"])
    tools = "".join(f"<li>{e(t)}</li>" for t in p["tools"])
    link_html = links(p, "chip chip--link")
    return f'''
<article class="doc" id="file-{p["id"]}" data-doc="{p["id"]}" aria-labelledby="file-{p["id"]}-title" hidden>
  <div class="doc__meta">
    <span class="doc__cat">{e(CATS[p["cat"]])}</span>
    {badge(p)}
  </div>
  <h3 class="doc__title" id="file-{p["id"]}-title">{e(p["title"])}</h3>
  <p class="doc__kicker">{e(p["kicker"])}</p>
{ind(media(p, "doc__media") if p.get("media") else "", 2)}
{ind(doc_stats(p), 2)}
  <ul class="doc__points" role="list">
{ind(points, 4)}
  </ul>
  <div class="doc__foot">
    <ul class="doc__tools" role="list" aria-label="Built with">{tools}</ul>
    {'<div class="doc__links">' + link_html + '</div>' if link_html else ''}
  </div>
</article>'''


def esc_key():
    return '''
<button class="esc btn glass glass--interactive" type="button" data-esc aria-label="Close the projects folder">
  <span class="esc__arrow" aria-hidden="true">←</span><span data-esc-text>Close</span>
</button>'''


def vault():
    filters = ['<button type="button" class="filter" data-filter="all" aria-pressed="true">All <span class="filter__n">%d</span></button>' % N]
    for k, label in CATS.items():
        n = sum(1 for p in P if p["cat"] == k)
        filters.append(f'<button type="button" class="filter" data-filter="{k}" aria-pressed="false">{e(label)} <span class="filter__n">{n}</span></button>')
    filters.append('<button type="button" class="filter filter--tool" data-filter="tool:" aria-pressed="false" hidden>'
                   '<span data-tool-name></span> <span class="filter__n" data-tool-n></span></button>')
    files = "\n".join(file_card(p) for p in P)
    docs = "\n".join(doc(p) for p in P)
    return f'''  <!-- vault -->
  <!-- The projects folder (js/vault.js). Generated by tools/build_projects.py. -->
  <dialog class="vault" id="vault" aria-labelledby="vault-title">
    <div class="vault__veil" aria-hidden="true"></div>
{ind(esc_key(), 4)}
    <div class="vault__scroll">
      <div class="container vault__inner">
        <header class="vault__head">
          <div class="vault__titles">
            <h2 class="vault__title" id="vault-title">/projects</h2>
            <p class="vault__count"><span data-count>{N}</span> files</p>
          </div>
          <div class="filters" role="group" aria-label="Show projects by area">
            <span class="filters__pill" aria-hidden="true"></span>
{ind(chr(10).join(filters), 12)}
          </div>
        </header>
        <ul class="files" role="list">
{ind(files, 10)}
        </ul>
      </div>
    </div>
    <div class="sheet" hidden>
      <div class="sheet__card">
        <div class="sheet__scroll">
{ind(docs, 10)}
        </div>
      </div>
    </div>
    <p class="visually-hidden" aria-live="polite" data-live></p>
  </dialog>
  <!-- /vault -->
'''


def luminance(hex_):
    c = [int(hex_[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def brand(hex_):
    """The logo colour on hover, kept readable on both themes."""
    h = "#" + hex_
    l = luminance(hex_)
    if l < 0.1:                                   # near-black logos: the text colour in dark mode
        return f"light-dark({h}, var(--text))"
    if l > 0.45:                                  # pale logos: a shade deeper on white
        return f"light-dark(color-mix(in oklab, {h} 70%, #000), {h})"
    return h


KEY_VARIANTS = {
    "python": "accent",
    "fastapi": "accent",
    "nvidia": "sage",
    "qiskit": "sage",
    "docker": "sage",
    "react": "sage",
}

ARROW_SVG = (
    '<svg class="dock__icon dock__icon--stroke" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    '<path d="M4.5 12h14.5M13.2 5.8c.5 3.3 2.8 5.4 5.8 6.2-3 .8-5.3 2.9-5.8 6.2"/>'
    '</svg>'
)


def dock():
    tiles = []
    # Top-left exposed transparent mechanical switch (orange stem): opens all projects.
    tiles.append(f"""
<li class="dock__item">
  <button class="dock__tile dock__tile--switch" type="button" data-action="all" aria-haspopup="dialog" aria-label="All projects: {N} files. Open folder.">
    <span class="dock__cap" aria-hidden="true">
      <span class="dock__sheen"></span>
    </span>
    <span class="dock__tip" aria-hidden="true">All projects<span class="dock__n">{N} files</span></span>
  </button>
</li>""")

    for slug, name, terms in STACK:
        n = sum(1 for p in P if uses(p, terms))
        variant = KEY_VARIANTS.get(slug)
        cls = f"dock__tile dock__tile--{variant}" if variant else "dock__tile"
        if n:
            word = "project" if n == 1 else "projects"
            sub = f"{n} {word}"
            attr = f'data-tool="{slug}" data-tool-name="{e(name)}"'
            label = f"{e(name)}: {sub}. Show projects."
        else:
            sub, fallback_cat = SKILL_META.get(slug, ("Core skill", "all"))
            attr = f'data-action="{fallback_cat}" data-skill="{slug}"'
            label = f"{e(name)} — {e(sub)}. Browse related projects."
        tiles.append(f"""
<li class="dock__item">
  <button class="{cls}" type="button" {attr} style="--brand: {brand(ICONS[slug]["hex"])}" aria-haspopup="dialog" aria-label="{label}">
    <span class="dock__cap" aria-hidden="true">
      <span class="dock__sheen"></span>
      <svg class="dock__icon" viewBox="0 0 24 24" focusable="false"><path d="{ICONS[slug]["path"]}"/></svg>
    </span>
    <span class="dock__tip" aria-hidden="true">{e(name)}<span class="dock__n">{e(sub)}</span></span>
  </button>
</li>""")

    # Bottom-right sculpted arrow key: opens all projects (completes 16×3 = 48).
    tiles.append(f"""
<li class="dock__item">
  <button class="dock__tile dock__tile--action" type="button" data-action="all" style="--brand: var(--accent)" aria-haspopup="dialog" aria-label="Open all {N} projects.">
    <span class="dock__cap" aria-hidden="true">
      <span class="dock__sheen"></span>
      {ARROW_SVG}
    </span>
    <span class="dock__tip" aria-hidden="true">Open archive<span class="dock__n">{N} projects</span></span>
  </button>
</li>""")

    # Sits inside Focus Areas, right under the cards, as its own (nested) section
    # so the nav's "Skills" link still lights up when it is reached.
    return f"""        <!-- dock -->
        <!-- Skills keyboard (generated by tools/build_projects.py from STACK) -->
        <section class="skills" id="skills" aria-labelledby="skills-title">
          <h3 class="skills__title" id="skills-title" data-reveal>Skills and tools I've used</h3>
          <div class="dock-wrap">
            <div class="dock glass" data-reveal>
              <ul class="dock__plate" role="list" aria-label="Skills keyboard. Press a key to see the projects built with it.">
{ind(chr(10).join(tiles), 16)}
              </ul>
            </div>
          </div>
        </section>
        <!-- /dock -->
"""


html = open(INDEX, encoding="utf-8").read()
# The skills keyboard goes right after the Focus Areas cards (wherever it was before).
html = re.sub(r"\n?[ \t]*<!-- dock -->.*?<!-- /dock -->\n?", "\n", html, flags=re.S)
_f = html.index("<!-- ─── Focus Areas ─── -->")
_j = html.index("        </ul>\n", _f) + len("        </ul>\n")
html = html[:_j] + "\n" + dock() + html[_j:]
html, n1 = re.subn(r"    <!-- ─── Projects ─── -->.*?(?=    <!-- ─── (?:Experience|Journey) ─── -->)",
                   lambda m: section(), html, flags=re.S)
html = re.sub(r"  <!-- vault -->.*?<!-- /vault -->\n", "", html, flags=re.S)
html, n2 = re.subn(r"(?=</body>)", lambda m: vault() + "\n", html, count=1)
assert n1 == 1 and n2 == 1, (n1, n2)
open(INDEX, "w", encoding="utf-8", newline="\n").write(html)
print(f"ok: {len(FEATURED)} in the stack, {N} in the folder, {AWARDS} awards, {REPOS} repos")
