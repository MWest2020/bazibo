"""The price of the full version (`unlock_all`) on Google Play in the US and in the euro regions, and nothing else.

Mark's mail of 24 Dec 2026 on the US analysis ("3. Ok, dan dat aanpassen?"): Google converts € 1.00 to $1.09 in the US,
the App Store charges $0.99; one price is clearer ("$0.99 forever"). His mail of 25 Dec 2026, 11:28: "Ja, voor vs mag
dat. Eu 1 euro." This tool sets the price for region US (`--usd`) and/or for every region Play prices in euros (`--eur`,
and the euro price Play gives new regions) of the one purchase option of `unlock_all` (Play's oneTimeProducts API) and
changes nothing else: before the PATCH it checks that the only difference between the product as it is and as it will
be is those prices (every other region, the listings, the state, the buy option and the price for new regions in
dollars stay byte for byte as they were). Before and after are written to --out (default:
~/.local/state/bazibo-play-price/, never the repo) as JSON, so the change can be read back and undone.

Without --commit it only reads and prints the change (a dry run). Rolling back is the same tool with the old price:

  uv run --with google-auth --with requests python -I tools/play_price.py --usd 0.99 --eur 1.00            # dry run
  uv run --with google-auth --with requests python -I tools/play_price.py --usd 0.99 --eur 1.00 --commit   # apply (Mark's OK)
  uv run --with google-auth --with requests python -I tools/play_price.py --usd 1.09 --commit              # roll back the US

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


def money(amount, currency="USD"):
    """An amount as Play's Money: whole units and nanos (0.99 -> units 0, nanos 990000000)."""
    d = Decimal(amount)
    if d <= 0 or d > 10 or d != d.quantize(Decimal("0.01")):
        sys.exit(f"--{currency.lower()} {amount}: a price with two decimals between 0.01 and 10")
    units = int(d)
    out = {"currencyCode": currency}
    if units:
        out["units"] = str(units)
    if d - units:
        out["nanos"] = int((d - units) * 1_000_000_000)
    return out


def amount(price):
    """Play's Money as a Decimal (units 1, nanos 90000000 -> 1.09)."""
    return Decimal(price.get("units", "0")) + Decimal(price.get("nanos", 0)) / 10**9


def same(a, b):
    """The same price, however Play writes it ({"units": "1"} and {"units": "1", "nanos": 0} are one euro)."""
    return bool(a) and bool(b) and a.get("currencyCode") == b.get("currencyCode") and amount(a) == amount(b)


def regions_of(product):
    options = product.get("purchaseOptions", [])
    if len(options) != 1:
        sys.exit(f"{PRODUCT}: {len(options)} purchase options, expected exactly one")
    return options[0].get("regionalPricingAndAvailabilityConfigs", [])


def targets(product, usd=None, eur=None):
    """{region: new price}: the US with `usd`, every region priced in euros with `eur` (pure)."""
    out = {}
    for r in regions_of(product):
        if usd and r.get("regionCode") == REGION:
            out[REGION] = usd
        elif eur and r.get("price", {}).get("currencyCode") == "EUR":
            out[r["regionCode"]] = eur
    if usd and REGION not in out:
        sys.exit(f"{PRODUCT}: no single {REGION} price")
    if eur and not any(p is eur for p in out.values()):
        sys.exit(f"{PRODUCT}: no region priced in euros")
    return out


def with_prices(product, prices, eur=None):
    """The product with only these regions' prices (and, with `eur`, the euro price for new regions) changed (pure)."""
    new = copy.deepcopy(product)
    for r in regions_of(new):
        if r.get("regionCode") in prices and not same(r.get("price"), prices[r["regionCode"]]):
            r["price"] = prices[r["regionCode"]]
    cfg = new["purchaseOptions"][0].get("newRegionsConfig", {})
    if eur and cfg.get("eurPrice") and not same(cfg["eurPrice"], eur):
        cfg["eurPrice"] = eur
    return new


def only_changed(before, after, regions, new_eur=False):
    """True when `after` differs from `before` in these regions' prices (and the new regions' euro price) and nowhere else."""
    a = copy.deepcopy(before)
    b = copy.deepcopy(after)
    for p in (a, b):
        for o in p.get("purchaseOptions", []):
            for r in o.get("regionalPricingAndAvailabilityConfigs", []):
                if r.get("regionCode") in regions:
                    r.pop("price", None)
            if new_eur:
                o.get("newRegionsConfig", {}).pop("eurPrice", None)
    return a == b


def arg(argv, name):
    return argv[argv.index(name) + 1] if name in argv else None


def main(argv):
    usd = money(arg(argv, "--usd"), "USD") if "--usd" in argv else None
    eur = money(arg(argv, "--eur"), "EUR") if "--eur" in argv else None
    if not usd and not eur:
        sys.exit(__doc__)
    out = Path(arg(argv, "--out")) if "--out" in argv else Path.home() / ".local" / "state" / "bazibo-play-price"
    out.mkdir(parents=True, exist_ok=True)  # never the repo: the JSON is not for a commit
    commit = "--commit" in argv

    from google.auth.transport.requests import AuthorizedSession
    from google.oauth2 import service_account

    creds = service_account.Credentials.from_service_account_file(str(KEY), scopes=["https://www.googleapis.com/auth/androidpublisher"])
    s = AuthorizedSession(creds)
    r = s.get(API, timeout=120)
    r.raise_for_status()
    before = r.json()
    prices = targets(before, usd, eur)
    after = with_prices(before, prices, eur)
    if not only_changed(before, after, set(prices), new_eur=bool(eur)):
        sys.exit("the change would touch more than those prices: nothing sent")
    old = {x["regionCode"]: x["price"] for x in regions_of(before) if x["regionCode"] in prices}
    changes = {k: (old[k], v) for k, v in prices.items() if not same(old[k], v)}
    old_new = before["purchaseOptions"][0].get("newRegionsConfig", {}).get("eurPrice")
    for k in sorted(prices):
        print(f"{PRODUCT} {k}: {amount(old[k]):.2f} {old[k]['currencyCode']} -> {amount(prices[k]):.2f} {prices[k]['currencyCode']}{'' if k in changes else ' (already)'}")
    if eur:
        print(f"{PRODUCT} new regions (EUR): {json.dumps(old_new)} -> {json.dumps(eur)}")
    (out / f"{PRODUCT}-before.json").write_text(json.dumps(before, indent=1))
    if before == after:
        print("already those prices: nothing to do")
        return 0
    if not commit:
        print(f"dry run: {len(changes)} region(s) would change, nothing sent (add --commit)")
        return 0
    # oneTimeProducts:batchUpdate with one request: Play answers the single PATCH with a 404 (25 Dec 2026)
    body = {"requests": [{
        "oneTimeProduct": after,
        "updateMask": "purchaseOptions",
        "regionsVersion": before["regionsVersion"],
        "latencyTolerance": "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_SENSITIVE",
    }]}
    r = s.post(f"{API.rsplit('/', 1)[0]}:batchUpdate", json=body, timeout=120)
    if not r.ok:
        sys.exit(f"Play refused: {r.status_code} {r.text[:400]}")
    check = s.get(API, timeout=120).json()
    (out / f"{PRODUCT}-after.json").write_text(json.dumps(check, indent=1))
    if not only_changed(before, check, set(prices), new_eur=bool(eur)):
        sys.exit(f"after the change more than those prices differ: compare {out}/{PRODUCT}-before.json and -after.json")
    now = {x["regionCode"]: x["price"] for x in regions_of(check) if x["regionCode"] in prices}
    wrong = [k for k in prices if not same(now[k], prices[k])]
    if wrong:
        sys.exit(f"Play did not take the price for {wrong}: see {out}/{PRODUCT}-after.json")
    back = []
    if usd and REGION in changes:
        back.append(f"--usd {amount(old[REGION]):.2f}")
    euro_old = {f"{amount(old[k]):.2f}" for k in changes if k != REGION}
    if euro_old:
        back.append(f"--eur {euro_old.pop()}" if len(euro_old) == 1 else f"(euro regions: several old prices, see {out}/{PRODUCT}-before.json)")
    print(f"done: {len(changes)} region(s) changed; roll back with {' '.join(back)} --commit")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
