"""Hand-worked cases, and a comparison with trying every possible plan on small cases."""
import itertools, pathlib, random, sys
sys.path.insert(0, str(pathlib.Path(__file__).parents[1] / "engine"))
import planner as P

S = {k: r[0] for k, r in P.SETTINGS.items()}
site = dict(id="A", customers=100, battery=2, charge=100, cover=0, cuts=10, lat=24, lon=90.4, down=True, fixed=False, basicOk=True, lock="auto")
near = lambda a, b: abs(a - b) < 1e-6

# 5 h cut, 2 h battery. Full service only: 3 h dark, 300 customer-hours lost.
assert near(P.site_result(S, site, 5, None, False)["lost"], 300)
# Basic at half power: all 2 battery-hours become 4 h basic, 1 h dark: 100 * (0.1*4 + 1) = 140.
r = P.site_result(S, site, 5, None, True); assert near(r["basic"], 4) and near(r["dark"], 1) and near(r["lost"], 140)
# PG arrives at 1 h, before the battery ends: nothing lost.
assert near(P.site_result(S, site, 5, 1, True)["lost"], 0)
# 3 h battery: 1 h full, 4 h basic, never dark, switch at 2/3 of the battery.
r = P.site_result(S, dict(site, battery=3), 5, None, True); assert near(r["full"], 1) and near(r["dark"], 0) and near(r["switchAt"], 200 / 3)
# A trip where the battery outlasted the cut is avoidable; 14 L against 10 L expected needs checking.
v = P.review(S, [dict(cut=2, battery=3, pgHours=2, litres=5, km=10), dict(cut=6, battery=2, pgHours=4, litres=14, km=10)])
assert v["avoidable"] == 1 and v["check"] == 1 and near(v["checkTaka"], 4 * 105) and near(v["taka"], 2 * (450 + 800) + 19 * 105)

# Following a plan in a cut as long as planned must lose exactly what the plan said.
for at in (None, 1.5, 9):
    for bat in (1, 2, 3, 7):
        q = dict(site, battery=bat, cover=20); r = dict(P.site_result(S, q, 5, at, True), at=at); assert near(P.carry_out(S, q, r, 5)[0], r["lost"])
random.seed(4); hits = 0; worst = 0; N = 150
for _ in range(N):
    st = dict(S, cut=random.choice([3, 5, 8]), pgs=random.randint(1, 3), vehicles=random.randint(1, 2), perVehicle=2, limit=random.choice([1, 5, 50]))
    ss = [dict(site, customers=random.randint(50, 1500), battery=random.uniform(.5, 7), cover=random.choice([0, 20, 60]), lat=24 + random.uniform(-.2, .2), lon=90.4 + random.uniform(-.2, .2), basicOk=random.random() < .7) for _ in range(6)]
    d = P.Dispatch(st, ss); p = d.optimise(); best = 0
    for n in range(1, st["pgs"] + 1):
        for order in itertools.permutations(range(6), n):
            for cut in range(n + 1):
                a, b = list(order[:cut]), list(order[cut:])
                if len(a) <= 2 and len(b) <= 2 and (st["vehicles"] == 2 or not a): best = min(best, d.score([a, b]))
    got = d.score([[x["site"] for x in r["stops"]] for r in p["routes"]]); hits += got < best + 1e-6
    base = sum(d.alone.values()); worst = max(worst, (got - best) / (base + best))
print(f"Hand-worked cases pass. Best possible plan found in {hits} of {N} small cases; worst gap {worst:.2%}.")
assert hits >= .95 * N
