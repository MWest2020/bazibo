"""The US price of the full version (`unlock_all`) on Google Play, and nothing else.

Mark's mail of 24 Dec 2026 on the US analysis ("3. Ok, dan dat aanpassen?"): Google converts € 1.00 to $1.09 in the US,
the App Store charges $0.99; one price is clearer ("$0.99 forever"). This tool sets the price for region US of the one
purchase option of `unlock_all` (Play's oneTimeProducts API) and changes nothing else: before the PATCH it checks that
the only difference between the product as it is and as it will be is that one price (every other region, the listings,
the state, the buy option and the price for new regions stay byte for byte as they were). Before and after are written
to --out (default: ~/.local/state/bazibo-play-price/, never the repo) as JSON, so the change can be read back and undone.

Without --commit it only reads and prints the change (a dry run). Rolling back is the same tool with the old price:

  uv run --with google-auth --with requests python -I tools/play_price.py --usd 0.99            # dry run
  uv run --with google-auth --with requests python -I tools/play_price.py --usd 0.99 --commit   # apply (Mark's OK)
  uv run --with google-auth --with requests python -I tools/play_price.py --usd 1.09 --commit   # roll back

A price change on Play applies to new purchases only; nobody who bought already is touched. The service account key
stays in ~/.config/bubbels/ and is never printed.
"""
import copy
import json
import sys
from decimal import Decimal
from pathlib import Path

PACKAGE = "work.westerweel.bazibo"
PRODUCT = "unlock_all"
REGION = "US"
KEY = Path.home() / ".config" / "bubbels" / "play-service-account.json"
API = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}/oneTimeProducts/{PRODUCT}"


def money(usd):
    """A USD amount as Play's Money: whole units and nanos (0.99 -> units 0, nanos 990000000)."""
    d = Decimal(usd)
    if d <= 0 or d > 10 or d != d.quantize(Decimal("0.01")):
        sys.exit(f"--usd {usd}: a price in dollars and cents between 0.01 and 10")
    units = int(d)
    out = {"currencyCode": "USD", "nanos": int((d - units) * 1_000_000_000)}
    if units:
        out["units"] = str(units)
    return out


def with_price(product, price):
    """The product with only the US price of its one purchase option changed (pure)."""
    new = copy.deepcopy(product)
    options = new.get("purchaseOptions", [])
    if len(options) != 1:
        sys.exit(f"{PRODUCT}: {len(options)} purchase options, expected exactly one")
    regions = [r for r in options[0].get("regionalPricingAndAvailabilityConfigs", []) if r.get("regionCode") == REGION]
    if len(regions) != 1:
        sys.exit(f"{PRODUCT}: no single {REGION} price")
    regions[0]["price"] = price
    return new


def only_us_changed(before, after):
    """True when `after` differs from `before` in the US price and nowhere else."""
    a = copy.deepcopy(before)
    b = copy.deepcopy(after)
    for p in (a, b):
        for o in p.get("purchaseOptions", []):
            for r in o.get("regionalPricingAndAvailabilityConfigs", []):
                if r.get("regionCode") == REGION:
                    r.pop("price", None)
    return a == b


def main(argv):
    if "--usd" not in argv:
        sys.exit(__doc__)
    price = money(argv[argv.index("--usd") + 1])
    out = Path(argv[argv.index("--out") + 1]) if "--out" in argv else Path.home() / ".local" / "state" / "bazibo-play-price"
    out.mkdir(parents=True, exist_ok=True)  # never the repo: the JSON is not for a commit
    commit = "--commit" in argv

    from google.auth.transport.requests import AuthorizedSession
    from google.oauth2 import service_account

    creds = service_account.Credentials.from_service_account_file(str(KEY), scopes=["https://www.googleapis.com/auth/androidpublisher"])
    s = AuthorizedSession(creds)
    r = s.get(API, timeout=120)
    r.raise_for_status()
    before = r.json()
    after = with_price(before, price)
    old = next(x["price"] for x in before["purchaseOptions"][0]["regionalPricingAndAvailabilityConfigs"] if x["regionCode"] == REGION)
    if not only_us_changed(before, after):
        sys.exit("the change would touch more than the US price: nothing sent")
    print(f"{PRODUCT} {REGION}: {json.dumps(old)} -> {json.dumps(price)}")
    (out / f"{PRODUCT}-before.json").write_text(json.dumps(before, indent=1))
    if old == price:
        print("already that price: nothing to do")
        return 0
    if not commit:
        print("dry run: nothing changed (add --commit)")
        return 0
    params = {
        "updateMask": "purchaseOptions",
        "regionsVersion.version": before["regionsVersion"]["version"],
        "latencyTolerance": "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_SENSITIVE",
    }
    r = s.patch(API, params=params, json=after, timeout=120)
    if not r.ok:
        sys.exit(f"Play refused: {r.status_code} {r.text[:400]}")
    check = s.get(API, timeout=120).json()
    (out / f"{PRODUCT}-after.json").write_text(json.dumps(check, indent=1))
    if not only_us_changed(before, check):
        sys.exit(f"after the change more than the US price differs: compare {out}/{PRODUCT}-before.json and -after.json")
    now = next(x["price"] for x in check["purchaseOptions"][0]["regionalPricingAndAvailabilityConfigs"] if x["regionCode"] == REGION)
    print(f"done: {REGION} is now {json.dumps(now)}; roll back with --usd {Decimal(old.get('units', '0')) + Decimal(old.get('nanos', 0)) / 10**9:.2f} --commit")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
