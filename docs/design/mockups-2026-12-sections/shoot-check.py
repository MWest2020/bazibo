"""Renders check.html (made by check.py) to check-nl.png: python shoot-check.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE = Path(__file__).resolve().parent
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1550, 'height': 800})
    page.goto((HERE / 'check.html').as_uri())
    page.screenshot(path=str(HERE / 'check-nl.png'), full_page=True)
    b.close()
