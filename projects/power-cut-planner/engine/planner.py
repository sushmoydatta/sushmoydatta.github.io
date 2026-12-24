"""Planning engine for the Summer power cut planner. Python standard library only.

run(request) takes {"settings", "sites", "log"} and returns every number the screens show.
Run with --serve to answer one JSON request per line (this is how the Node server uses it).
src/shared/engine.ts holds the same logic for the browser-only version; tests/parity.mjs compares them.
"""
import json
import math
import sys

# name: (default, lowest, highest)
SETTINGS = {
    "cut": (4, 0, 72), "margin": (1, 0, 24), "pgs": (3, 0, 30), "vehicles": (2, 0, 15), "perVehicle": (2, 1, 10),
    "speed": (25, 1, 120), "setup": (0.5, 0, 10), "road": (1.3, 1, 3),
    "litres": (2.5, 0, 50), "fuel": (105, 0, 1000), "perKm": (45, 0, 1000), "crew": (800, 0, 100000), "limit": (5, 0.01, 10000),
    "basicPower": (50, 5, 95), "basicLoss": (10, 0, 100),
    "batteryPrice": (120000, 0, 1e8), "genPrice": (600000, 0, 1e9), "years": (3, 1, 20), "tolerance": (15, 0, 500),
    "depotLat": (23.99, -90, 90), "depotLon": (90.4, -180, 180), "extraBattery": (0, 0, 48), "extraCover": (0, 0, 100),
}
SITE = {"customers": (0, 0, 1e7), "battery": (0, 0, 200), "charge": (100, 0, 100), "cover": (0, 0, 100),
        "cuts": (0, 0, 2000), "lat": (0, -90, 90), "lon": (0, -180, 180)}
LOG = {"cut": (0, 0, 1000), "battery": (0, 0, 1000), "pgHours": (0, 0, 1000), "litres": (0, 0, 1e5), "km": (0, 0, 1e5)}
EPS = 1e-9


def number(value, rule):
    default, low, high = rule
    try:
        value = float(value)
    except (TypeError, ValueError):
        return default
    return min(high, max(low, value)) if math.isfinite(value) else default


def clean(request):
    raw = request.get("settings") or {}
    st = {k: number(raw.get(k), rule) for k, rule in SETTINGS.items()}
    for k in ("pgs", "vehicles", "perVehicle"):
        st[k] = int(st[k])
    sites = []
    for r in (request.get("sites") or [])[:300]:
        s = {k: number(r.get(k), rule) for k, rule in SITE.items()}
        s["battery"] += st["extraBattery"]
        s["cover"] = min(100, s["cover"] + st["extraCover"])
        s.update(id=str(r.get("id", ""))[:40], down=bool(r.get("down")), fixed=bool(r.get("fixed")),
                 basicOk=bool(r.get("basicOk")), lock=r.get("lock") if r.get("lock") in ("send", "skip") else "auto")
        sites.append(s)
    log = [dict({k: number(r.get(k), rule) for k, rule in LOG.items()}, date=str(r.get("date", ""))[:20], site=str(r.get("site", ""))[:40])
           for r in (request.get("log") or [])[:2000]]
    return st, sites, log


def km(st, a, b):
    """Road distance: straight line on the globe times a road factor."""
    p = math.pi / 180
    h = (math.sin((b[0] - a[0]) * p / 2) ** 2
         + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2)
    return 2 * 6371 * math.asin(math.sqrt(h)) * st["road"]


def site_result(st, s, hours, arrival, reduce):
    """What one site does in a cut of `hours`; arrival is when a PG starts there, or None."""
    until = hours if arrival is None else min(hours, arrival)
    have = s["battery"] * s["charge"] / 100
    cover, power, loss = s["cover"] / 100, st["basicPower"] / 100, st["basicLoss"] / 100
    full, basic, dark = min(until, have), 0.0, max(0.0, until - have)
    # Basic service stretches the battery. Use it only for as long as it is needed, and only if it helps customers.
    if dark > 0 and reduce and s["basicOk"] and (1 - cover) * (1 - power) > loss:
        basic = min(dark / (1 - power), have / power)
        full = have - basic * power
        dark = max(0.0, until - full - basic)
    return {"full": full + hours - until, "basic": basic, "dark": dark,
            "switchAt": 100 * basic * power / s["battery"] if s["battery"] else 0,
            "lost": s["customers"] * (loss * basic + (1 - cover) * dark)}


def distances(st, sites):
    """Road km between every pair of sites. The depot is the last row and column, so index -1 finds it."""
    pts = [(s["lat"], s["lon"]) for s in sites] + [(st["depotLat"], st["depotLon"])]
    out = [[0.0] * len(pts) for _ in pts]
    for a in range(len(pts)):
        for b in range(a):
            out[a][b] = out[b][a] = km(st, pts[a], pts[b])
    return out


WORK = 400000  # most route checks in one search; a count, not a time limit, so both engines stop at the same point


class Dispatch:
    """Chooses PG sites and vehicle routes. Score = customer-hours lost + taka / limit; lower is better."""

    def __init__(self, st, sites, reduce=True, dist=None):
        self.st, self.sites, self.reduce = st, sites, reduce
        self.hours = st["cut"] + st["margin"]
        self.need = [i for i, s in enumerate(sites) if s["down"] and not s["fixed"]]
        self.alone = {i: site_result(st, sites[i], self.hours, None, reduce)["lost"] for i in self.need}
        self.dist = dist or distances(st, sites)
        self.pool = [i for i in self.need if sites[i]["lock"] != "skip"]
        self.must = {i for i in self.pool if sites[i]["lock"] == "send"}
        self.lists, self.settled, self.work, self.pgs = {}, {}, 0, st["pgs"]
        power, loss = st["basicPower"] / 100, st["basicLoss"] / 100
        self.facts = {}  # what cost() needs to know about each site
        for i in self.need:
            s, open_ = sites[i], 1 - sites[i]["cover"] / 100
            self.facts[i] = (s["battery"] * s["charge"] / 100, reduce and s["basicOk"] and open_ * (1 - power) > loss,
                             s["customers"] * loss, s["customers"] * open_, self.alone[i])

    def cost(self, stops):
        """Score of one vehicle's route, relative to sending nobody. Same rules as site_result, but only the total."""
        if not stops:
            return 0.0
        st, hours, dist, facts = self.st, self.hours, self.dist, self.facts
        speed, setup, power = st["speed"], st["setup"], st["basicPower"] / 100
        t = road = run = score = 0.0
        at = -1
        for i in stops:
            d = dist[at][i]
            road += d
            t += d / speed + setup
            until = hours
            if t < hours:
                run += hours - t
                until = t
            have, stretch, per_basic, per_dark, alone = facts[i]
            score -= alone
            if until > have:
                dark = until - have
                if stretch:
                    basic = min(dark / (1 - power), have / power)
                    dark = max(0.0, until - (have - basic * power) - basic)
                    score += per_basic * basic
                score += per_dark * dark
            at = i
        road += dist[at][-1]
        return score + (road * st["perKm"] + st["crew"] + run * st["litres"] * st["fuel"]) / st["limit"]

    def route(self, stops):
        """(kilometres, taka, arrival hours) for one vehicle."""
        if not stops:
            return 0.0, 0.0, []
        st, t, road, at, fuel, arrivals = self.st, 0.0, 0.0, -1, 0.0, []
        for i in stops:
            road += self.dist[at][i]
            t += self.dist[at][i] / st["speed"] + st["setup"]
            arrivals.append(t)
            fuel += max(0.0, self.hours - t) * st["litres"]
            at = i
        road += self.dist[at][-1]
        return road, road * st["perKm"] + st["crew"] + fuel * st["fuel"], arrivals

    def options(self, r):
        """Every site that could join route r, as (gain, site, place), best first, and the same by site. Worked out once per route."""
        key = tuple(r)
        if key not in self.lists:
            old, by = self.cost(r), {}
            for i in self.pool:
                if i in r:
                    continue
                best = None
                for k in range(len(r) + 1):
                    gain = self.cost(r[:k] + [i] + r[k:]) - old
                    if best is None or gain < best[0] - EPS:
                        best = (gain, i, k)
                by[i] = best
            self.work += len(by) * (len(r) + 1)
            self.lists[key] = (sorted(by.values()), by)
        return self.lists[key]

    def fill(self, routes, skip=-1):
        """Add the most useful site again and again; sites in `must` go in first, whatever they cost."""
        used, room = {i for r in routes for i in r}, self.st["perVehicle"]
        while len(used) < self.pgs:
            forced, best = bool(self.must - used), None
            self.work += len(routes)
            for v, r in enumerate(routes):
                if len(r) >= room:
                    continue
                for gain, i, k in self.options(r)[0]:
                    if best and gain > best[0] + EPS:
                        break
                    if i in used or i == skip or (forced and i not in self.must):
                        continue
                    if best is None or gain < best[0] - EPS or i < best[3]:  # equal gains: the first site in the list
                        best = (gain, v, k, i)
            if best is None or (not forced and best[0] > -EPS):
                break
            routes[best[1]].insert(best[2], best[3])
            used.add(best[3])
        return routes

    def score(self, routes):
        return sum(self.cost(r) for r in routes)

    def optimise(self, pgs=None):
        """Improve a first plan, then force in each unused site in turn, in case a different set of stops is better."""
        self.pgs, self.settled, self.work = self.st["pgs"] if pgs is None else pgs, {}, 0
        routes, best = self.polish([[] for _ in range(self.st["vehicles"])])
        for _ in range(6):
            stops, found = [i for r in routes for i in r], None
            for i in [i for i in self.pool if i not in stops][:40]:
                # with no room left, free a place by trying without each stop
                bases = [routes] if len(stops) < self.pgs else [[[k for k in r if k != j] for r in routes] for j in stops if j not in self.must]
                for base in bases:
                    b = None
                    for v, r in enumerate(base):
                        if len(r) < self.st["perVehicle"]:
                            gain, _, k = self.options(r)[1][i]
                            if b is None or gain < b[0] - EPS:
                                b = (gain, v, k)
                    if not b or self.work > WORK:
                        continue
                    t = [r[:] for r in base]
                    t[b[1]].insert(b[2], i)
                    t, v = self.polish(t)
                    if v < best - 1e-7:
                        best, found = v, t
            if found is None:
                break
            routes = found
        return self.report(routes)

    def polish(self, routes):
        """Take stops out, one or two at a time, and refill while that helps."""
        routes = self.fill([r[:] for r in routes])
        best, seen = self.score(routes), []
        for _ in range(20):
            key = tuple(sorted(map(tuple, routes)))
            if key in self.settled:  # this plan was improved before, so the end result is known
                routes, best = self.settled[key]
                break
            seen.append(key)
            stops, found = [i for r in routes for i in r], None
            for out in [(a,) for a in stops] + [(a, b) for n, a in enumerate(stops) for b in stops[n + 1:]]:
                if self.work > WORK:
                    break
                base = [[i for i in r if i not in out] for r in routes]
                tries = [self.fill([r[:] for r in base])]
                if len(out) == 1 and out[0] not in self.must:
                    tries.append(self.fill(base, out[0]))
                for t in tries:
                    if self.must & set(stops) - {i for r in t for i in r}:
                        continue
                    v = self.score(t)
                    if v < best - 1e-7:
                        best, found = v, t
            if found is None:
                break
            routes = found
        for key in seen:
            self.settled[key] = (routes, best)
        return routes, best

    def habit(self, order):
        """A simple habit to compare with: PGs to the first sites in a fixed order, such as busiest first."""
        routes = [[] for _ in range(self.st["vehicles"])]
        room = min(self.st["pgs"], self.st["vehicles"] * self.st["perVehicle"])
        for i in sorted(self.need, key=lambda i: order(self.sites[i]))[:room]:
            best = None
            for v, r in enumerate(routes):
                for k in range(len(r) + 1) if len(r) < self.st["perVehicle"] else ():
                    extra = self.route(r[:k] + [i] + r[k:])[0] - self.route(r)[0]
                    if best is None or extra < best[0] - EPS:
                        best = (extra, v, k)
            routes[best[1]].insert(best[2], i)
        return self.report(routes)

    def report(self, routes):
        arrival, out, road, taka = {}, [], 0.0, 0.0
        for v, r in enumerate(routes):
            d, c, at = self.route(r)
            road, taka = road + d, taka + c
            arrival.update(zip(r, at))
            if r:
                out.append({"vehicle": v + 1, "km": d, "taka": c, "stops": [{"site": i, "at": t} for i, t in zip(r, at)]})
        sites = []
        for i in self.need:
            s, a = self.sites[i], arrival.get(i)
            sites.append(dict(site_result(self.st, s, self.hours, a, self.reduce), site=i, at=a, lostAlone=self.alone[i],
                              darkNothing=site_result(self.st, s, self.hours, None, False)["dark"]))
        nothing = sum(site_result(self.st, self.sites[i], self.hours, None, False)["lost"] for i in self.need)
        lost = sum(s["lost"] for s in sites)
        litres = sum(max(0.0, self.hours - a) * self.st["litres"] for a in arrival.values())
        return {"lost": lost, "saved": nothing - lost, "taka": taka, "km": road, "litres": litres, "pgs": len(arrival), "routes": out, "sites": sites,
                "wasted": sum(1 for i in arrival if self.sites[i]["battery"] * self.sites[i]["charge"] / 100 >= self.hours)}


def busiest(s):
    return -s["customers"]


def shortest(s):
    return s["battery"] * s["charge"]


def plans(st, sites):
    free, dist = [dict(s, lock="auto") for s in sites], distances(st, sites)
    simple = Dispatch(st, free, False, dist)
    out = {"nothing": simple.report([]), "busiest": simple.habit(busiest), "tool": Dispatch(st, free, True, dist).optimise()}
    if any(s["lock"] != "auto" for s in sites):
        out["yours"] = Dispatch(st, sites, True, dist).optimise()
    return out


def fixes(st, sites):
    """Compare three ways to cover each site's battery gap over several years."""
    out, hours = [], st["cut"] + st["margin"]
    for i, s in enumerate(sites):
        gap = max(0.0, hours - s["battery"])
        if s["fixed"] or gap <= EPS or s["cuts"] <= 0:
            continue
        road = km(st, (st["depotLat"], st["depotLon"]), (s["lat"], s["lon"]))
        run = max(0.0, hours - road / st["speed"] - st["setup"])
        pg = (2 * road * st["perKm"] + st["crew"] + run * st["litres"] * st["fuel"]) * s["cuts"]
        gen_run = gap * st["litres"] * st["fuel"] * s["cuts"]
        cost = {"pg": pg * st["years"], "battery": gap * st["batteryPrice"], "generator": st["genPrice"] + gen_run * st["years"]}
        best = min(("pg", "battery", "generator"), key=lambda k: cost[k])
        price, saving = {"pg": (0.0, 0.0), "battery": (cost["battery"], pg), "generator": (st["genPrice"], pg - gen_run)}[best]
        out.append({"site": i, "gap": gap, "pgYear": pg, "cost": cost, "best": best, "price": price,
                    "saving": cost["pg"] - cost[best], "payback": price / saving if saving > EPS else None})
    return sorted(out, key=lambda f: -f["saving"])


def review(st, log):
    """Past trips: which were not needed, and which fuel figures need checking."""
    rows = []
    for r in log:
        expected = r["pgHours"] * st["litres"]
        rows.append({"cost": r["km"] * st["perKm"] + st["crew"] + r["litres"] * st["fuel"], "expected": expected,
                     "avoidable": r["battery"] >= r["cut"], "check": r["litres"] > expected * (1 + st["tolerance"] / 100) + EPS,
                     "extra": max(0.0, r["litres"] - expected)})
    return {"rows": rows, "trips": len(rows), "taka": sum(r["cost"] for r in rows),
            "avoidable": sum(r["avoidable"] for r in rows), "avoidableTaka": sum(r["cost"] for r in rows if r["avoidable"]),
            "check": sum(r["check"] for r in rows),
            "checkTaka": sum(r["extra"] * st["fuel"] for r in rows if r["check"] and not r["avoidable"])}


def carry_out(st, s, r, x):
    """Follow a site's plan `r` in a cut that really lasts x hours. Returns customer-hours lost and battery-hours used."""
    hours, power, loss = st["cut"] + st["margin"], st["basicPower"] / 100, st["basicLoss"] / 100
    planned = hours if r["at"] is None else min(hours, r["at"])
    full = r["full"] - (hours - planned) if r["basic"] > EPS else s["battery"] * s["charge"] / 100
    end = x if r["at"] is None else min(x, r["at"])
    on = min(end, full)
    basic = min(max(0.0, end - full), r["basic"])
    dark = max(0.0, end - on - basic)
    return s["customers"] * (loss * basic + (1 - s["cover"] / 100) * dark), on + basic * power


RULES = ("habit", "busiest", "shortest", "planner")
CUTS, RECHARGE = 28, 8  # two cuts a day for 14 days; hours of grid power to fill an empty battery


def fortnight(st, sites):
    """The same 28 random cuts for four rules. A rule never knows how long the cut will really last."""
    seed, cuts, dist = 20261, [], distances(st, sites)

    def rnd():
        nonlocal seed
        seed = seed * 16807 % 2147483647
        return seed / 2147483647

    for _ in range(CUTS):
        x = st["cut"] * (0.25 + 0.75 * (rnd() + rnd()))  # a quarter to 1.75 times the expected length, right on average
        cuts.append((x, [rnd() < 0.65 for _ in sites]))
    out = {"hours": [c[0] for c in cuts], "rules": {}}
    for rule in RULES:
        charge, last, lost, taka, trips = [s["charge"] for s in sites], 12.0, [], 0.0, 0
        for x, hit in cuts:
            rest = max(0.0, 12 - last)
            charge = [min(100, c + 100 * rest / RECHARGE) for c in charge]
            now = [dict(s, charge=c, down=h, lock="auto") for s, c, h in zip(sites, charge, hit)]
            d = Dispatch(st, now, rule != "habit", dist)
            p = d.optimise() if rule == "planner" else d.habit(shortest if rule == "shortest" else busiest)
            total = 0.0
            for r in p["sites"]:
                gone, used = carry_out(st, now[r["site"]], r, x)
                total += gone
                if now[r["site"]]["battery"]:
                    charge[r["site"]] = max(0.0, charge[r["site"]] - 100 * used / now[r["site"]]["battery"])
            for r in p["routes"]:
                taka += r["km"] * st["perKm"] + st["crew"] + sum(max(0.0, x - q["at"]) for q in r["stops"]) * st["litres"] * st["fuel"]
            trips += p["pgs"]
            lost.append(total)
            last = x
        out["rules"][rule] = {"lost": lost, "total": sum(lost), "taka": taka, "pgs": trips}
    return out


def run(request):
    st, sites, log = clean(request)
    if request.get("only") == "whatif":
        d, curve = Dispatch(st, sites), []
        plan = d.optimise()
        for n in range(9):
            p = plan if n == st["pgs"] else d.optimise(n)
            curve.append({"pgs": n, "used": p["pgs"], "lost": p["lost"], "taka": p["taka"]})
        return {"plan": plan, "curve": curve}
    if request.get("only") == "yours":
        return Dispatch(st, sites).optimise()
    if request.get("only") == "test":
        return fortnight(st, sites)
    return {"hours": st["cut"] + st["margin"], "plans": plans(st, sites), "fixes": fixes(st, sites), "review": review(st, log)}


def serve():
    for line in sys.stdin:
        try:
            answer = {"ok": True, "result": run(json.loads(line))}
        except Exception as error:  # one bad request must not stop the engine
            answer = {"ok": False, "error": f"{type(error).__name__}: {error}"}
        print(json.dumps(answer), flush=True)


if __name__ == "__main__":
    if "--serve" in sys.argv:
        serve()
    else:
        print(json.dumps(run(json.load(sys.stdin)), indent=1))
