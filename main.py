"""
Scrape ML/AI startups in Boston & NYC for cold internship outreach.
Primary source: Y Combinator Startup Directory (search-box approach).
Supplement: DuckDuckGo search for Crunchbase/other profiles.

Usage:
    pip install playwright
    playwright install chromium
    python main.py
"""

import csv
import random
import re
import time
import urllib.parse
from pathlib import Path

from playwright.sync_api import sync_playwright, TimeoutError as PwTimeout

TARGET = 50
OUTPUT = Path(__file__).parent / "startups.csv"
COLUMNS = [
    "name", "website", "description", "location",
    "stage", "founded_year", "team_size",
]
MAX_EMPLOYEES = 500

GOOD_LOCATIONS = [
    "boston", "cambridge", "somerville", "brookline",  # Boston area
    "new york", "nyc", "brooklyn", "manhattan", "queens",  # NYC area
]


def delay(lo=2.0, hi=4.0):
    time.sleep(random.uniform(lo, hi))


def clean(text: str | None) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", text).strip()


def is_target_location(loc: str) -> bool:
    ll = loc.lower()
    return any(kw in ll for kw in GOOD_LOCATIONS)


def employee_count_ok(size_str: str) -> bool:
    if not size_str:
        return True
    nums = re.findall(r"\d+", size_str.replace(",", ""))
    return int(nums[-1]) < MAX_EMPLOYEES if nums else True


def scroll_page(page, scrolls=10, pause=1.5):
    prev = 0
    for _ in range(scrolls):
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        time.sleep(random.uniform(pause, pause + 1.0))
        cur = page.evaluate("document.body.scrollHeight")
        if cur == prev:
            break
        prev = cur


# ── 1. Y Combinator directory (search-box scraping) ────────────────────────

YC_SEARCHES = [
    "artificial intelligence Boston",
    "machine learning Boston",
    "AI New York",
    "machine learning New York",
    "artificial intelligence NYC",
    "deep learning Boston",
    "NLP New York",
    "computer vision Boston",
    "generative AI New York",
    "AI Boston",
    "ML NYC",
    "LLM Boston",
    "LLM New York",
    "data science AI Boston",
    "data science AI New York",
    "robotics AI Boston",
    "robotics AI New York",
]


def scrape_yc(page, seen: dict) -> list[dict]:
    """Search YC directory with multiple queries and parse company cards."""
    results = []

    for query in YC_SEARCHES:
        if len(seen) >= TARGET:
            break

        print(f"\n[yc] Searching: {query}")
        try:
            page.goto("https://www.ycombinator.com/companies", timeout=30_000, wait_until="domcontentloaded")
            delay(2, 3)
        except PwTimeout:
            print("[yc] Timeout loading directory")
            continue

        # Type into search box
        search_box = page.locator('input[placeholder*="Search"]')
        if not search_box.count():
            print("[yc] Search box not found")
            continue

        search_box.first.fill(query)
        delay(3, 5)  # wait for results to load

        # Scroll to load all results
        scroll_page(page, scrolls=5, pause=1.0)

        # Parse company cards — each card is an <a> linking to /companies/<slug>
        # containing: name, location, one-liner, batch, tags
        cards = page.locator('a[href^="/companies/"][class*="_company"]').all()
        if not cards:
            # Broader selector fallback
            cards = page.locator('a[href^="/companies/"]').all()
            # Filter to actual company cards (not nav links)
            cards = [c for c in cards if len(c.inner_text()) > 20]

        count_text = page.locator('text=/Showing \\d+ of \\d+ companies/').first
        if count_text.count():
            print(f"[yc] {clean(count_text.inner_text())}")
        else:
            print(f"[yc] Found {len(cards)} cards")

        for card in cards:
            if len(seen) >= TARGET:
                break
            try:
                href = card.get_attribute("href") or ""
                if not href.startswith("/companies/") or href == "/companies/":
                    continue

                # Use exact CSS class selectors (from YC's DOM)
                name_el = card.locator('span[class*="_coName_"]')
                name = clean(name_el.inner_text()) if name_el.count() else ""

                loc_el = card.locator('span[class*="_coLocation_"]')
                location = clean(loc_el.inner_text()) if loc_el.count() else ""

                desc_el = card.locator('div.text-sm span, div[class*="text-sm"] span')
                description = clean(desc_el.first.inner_text()) if desc_el.count() else ""

                # Batch tag (e.g. "Spring 2025") from pill links
                batch_el = card.locator('a[href*="?batch="] span, span[class*="pill"]')
                stage = ""
                if batch_el.count():
                    stage = clean(batch_el.first.inner_text())

                if not name or name.lower() in seen:
                    continue

                # Verify location is Boston or NYC area
                if location and not is_target_location(location):
                    continue

                slug = href.rstrip("/").split("/")[-1]
                website = f"https://www.ycombinator.com/companies/{slug}"

                company = {
                    "name": name,
                    "website": website,
                    "description": description[:200],
                    "location": location,
                    "stage": stage,
                    "founded_year": "",
                    "team_size": "",
                }
                seen[name.lower()] = True
                results.append(company)
                print(f"  + {name} | {stage} | {location}")

            except Exception as e:
                print(f"  [skip] {e}")

        delay(2, 4)

    return results


# ── 2. Enrich YC results with company page details ─────────────────────────

def enrich_yc_companies(page, companies: list[dict]):
    """Visit each YC company page to grab website URL, team size, founded year."""
    print(f"\n[yc] Enriching {len(companies)} companies with detail pages …")

    for i, comp in enumerate(companies):
        url = comp["website"]
        if not url or "ycombinator.com" not in url:
            continue

        try:
            page.goto(url, timeout=20_000, wait_until="domcontentloaded")
            delay(1.5, 2.5)

            page_text = page.locator("body").inner_text()

            # Website: visible link with URL text like "https://postera.ai/"
            ext_links = page.locator('a[href^="http"]').all()
            for link in ext_links:
                if not link.is_visible():
                    continue
                href = link.get_attribute("href") or ""
                text = link.inner_text().strip()
                # The website link shows the URL as its text
                if (href and text.startswith("http") and
                        "ycombinator" not in href and
                        "startupschool" not in href and
                        "linkedin.com" not in href and
                        "twitter.com" not in href and
                        "x.com" not in href and
                        "endpts.com" not in href and
                        "news.ycombinator" not in href):
                    comp["website"] = href
                    break

            # Founded year: "Founded: 2019" in sidebar
            year_m = re.search(r"Founded:?\s*(\d{4})", page_text)
            if year_m:
                comp["founded_year"] = year_m.group(1)

            # Team Size: "Team Size: 40" in sidebar
            size_m = re.search(r"Team Size:?\s*(\d+)", page_text)
            if size_m:
                comp["team_size"] = size_m.group(1)

            print(f"  [{i+1}/{len(companies)}] {comp['name']} -> {comp['website'][:60]}"
                  f" | team={comp['team_size']} | founded={comp['founded_year']}")

        except Exception as e:
            print(f"  [{i+1}] {comp['name']}: {e}")

        if i % 5 == 4:
            delay(2, 4)


# ── 3. Bing search supplement ───────────────────────────────────────────────

BING_QUERIES = [
    "AI startup Boston seed funding",
    "machine learning startup NYC series A",
    "artificial intelligence startup Boston series B",
    "ML startup New York seed funding",
    "AI startup Cambridge MA early stage",
    "generative AI startup NYC seed",
    "NLP startup Boston seed",
    "computer vision startup New York",
    "deep learning startup Boston",
    "AI startup Brooklyn NYC",
    "AI SaaS startup Boston seed",
    "machine learning startup Manhattan",
]


def scrape_bing(page, seen: dict) -> list[dict]:
    """Use Bing search to find additional startup profiles."""
    results = []

    for query in BING_QUERIES:
        if len(seen) >= TARGET:
            break

        print(f"\n[bing] Searching: {query}")
        url = f"https://www.bing.com/search?q={urllib.parse.quote(query)}&count=30"

        try:
            page.goto(url, timeout=20_000, wait_until="domcontentloaded")
            delay(3, 5)
        except PwTimeout:
            print("[bing] Timeout")
            continue

        # Check for block
        if page.locator("text=unusual traffic").count() > 0:
            print("[bing] Bot detection, stopping")
            break

        # Bing organic results: <li class="b_algo">
        result_els = page.locator("li.b_algo").all()
        if not result_els:
            result_els = page.locator("#b_results > li").all()

        print(f"[bing] {len(result_els)} results")

        for el in result_els:
            if len(seen) >= TARGET:
                break
            try:
                title_el = el.locator("h2 a").first
                if not title_el.count():
                    continue
                title = clean(title_el.inner_text())
                href = title_el.get_attribute("href") or ""

                snippet_el = el.locator("p, .b_caption p, div.b_caption").first
                snippet = clean(snippet_el.inner_text()) if snippet_el.count() else ""

                if not title:
                    continue

                # Extract company name from title
                name = title
                for suffix in [" - Crunchbase", " | Crunchbase", " - AngelList",
                               " | Wellfound", " - LinkedIn", " Company Profile",
                               " - CB Insights", " - Overview", " Careers",
                               " - Glassdoor", " | LinkedIn", " - PitchBook",
                               " Funding, Financials", " Reviews"]:
                    name = name.replace(suffix, "")
                name = name.split(" | ")[0].split(" - ")[0].strip()

                if len(name) > 50 or name.lower() in seen:
                    continue
                if any(kw in name.lower() for kw in ["best ", "top ", "list of",
                                                       "how to", "guide", "10 ", "15 ", "20 "]):
                    continue

                # Determine location
                loc = ""
                combined = (title + " " + snippet).lower()
                if any(kw in combined for kw in ["boston", "cambridge, ma", "somerville"]):
                    loc = "Boston, MA"
                elif any(kw in combined for kw in ["new york", "nyc", "brooklyn", "manhattan"]):
                    loc = "New York, NY"
                else:
                    ql = query.lower()
                    if "boston" in ql or "cambridge" in ql:
                        loc = "Boston, MA"
                    elif "new york" in ql or "nyc" in ql or "manhattan" in ql:
                        loc = "New York, NY"
                    else:
                        continue

                stage = ""
                for kw in ["pre-seed", "seed", "series a", "series b", "series c", "angel"]:
                    if kw in combined:
                        stage = kw.title()
                        break

                year = ""
                ym = re.search(r"(?:founded|est\.?)\s*(?:in\s+)?(\d{4})", combined)
                if ym:
                    year = ym.group(1)

                company = {
                    "name": name,
                    "website": href,
                    "description": snippet[:200] if snippet else "",
                    "location": loc,
                    "stage": stage,
                    "founded_year": year,
                    "team_size": "",
                }
                seen[name.lower()] = True
                results.append(company)
                print(f"  + {name} | {stage} | {loc}")

            except Exception as e:
                print(f"  [skip] {e}")

        delay(4, 7)

    return results


# ── CSV output ──────────────────────────────────────────────────────────────

def save_csv(companies: list[dict]):
    def sort_key(c):
        s = c.get("stage", "").lower().strip()
        if s in {"seed", "pre-seed", "pre seed", "angel"}:
            return 0
        if "series a" in s:
            return 1
        if "series b" in s:
            return 2
        return 3

    companies.sort(key=sort_key)
    with open(OUTPUT, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        for c in companies:
            writer.writerow(c)
    print(f"\nSaved {len(companies)} companies -> {OUTPUT}")


# ── main ────────────────────────────────────────────────────────────────────

def main():
    print(f"Goal: collect {TARGET} ML/AI startups in Boston & NYC for cold outreach\n")

    seen: dict[str, bool] = {}
    all_companies: list[dict] = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            args=["--disable-blink-features=AutomationControlled", "--no-sandbox"],
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/123.0.0.0 Safari/537.36"
            ),
        )
        page = context.new_page()

        # --- Source 1: Y Combinator directory ---
        try:
            yc = scrape_yc(page, seen)
            all_companies.extend(yc)
            print(f"\n[yc] Collected {len(yc)} companies ({len(seen)} total)")
        except Exception as e:
            print(f"\n[yc] Error: {e}")

        # Enrich YC results with real website URLs
        yc_companies = [c for c in all_companies if "ycombinator.com" in c.get("website", "")]
        if yc_companies:
            try:
                enrich_yc_companies(page, yc_companies)
            except Exception as e:
                print(f"[yc enrich] Error: {e}")

        delay(2, 4)

        # --- Source 2: Bing supplement ---
        if len(seen) < TARGET:
            try:
                bing = scrape_bing(page, seen)
                all_companies.extend(bing)
                print(f"\n[bing] Collected {len(bing)} companies ({len(seen)} total)")
            except Exception as e:
                print(f"\n[bing] Error: {e}")

        browser.close()

    # ── Report ──
    print(f"\n{'=' * 55}")
    print(f"Total unique companies: {len(all_companies)}")

    if all_companies:
        save_csv(all_companies[:TARGET])
    else:
        print("No companies found. Try running with headless=False to debug.")

    if len(all_companies) < TARGET:
        print(f"\nNote: collected {len(all_companies)}/{TARGET}.")
        print("Tip: run with headless=False and browse manually to supplement.")


if __name__ == "__main__":
    main()
