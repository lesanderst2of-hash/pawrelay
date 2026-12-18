"""Local development-only replay. Emit counts, never individual rows or scores."""
import json
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "ml"))
import train as model


def run(seed, scores, y, slots):
    n = len(y)
    rng = np.random.default_rng(seed)
    views = rng.poisson(6, n)
    gap = rng.integers(1, 101, n) / 100
    tie = rng.random(n)
    low = np.lexsort((tie, views))
    cutoff = views[low[slots-1]]
    under = views <= cutoff  # include every tie, never use outcome labels for this mask
    e = 1 - (model.pd.Series(views).rank(method="average").to_numpy()-1)/(n-1)
    w = model.RULE["weights"]
    no_risk = w[1]*e + w[2]*gap
    blend = w[0]*scores + w[1]*e + w[2]*gap
    measures = {}
    for key, score, guard in (
        ("exposure", e, False), ("noRisk", no_risk, True),
        ("risk", scores, False), ("riskGuard", scores, True),
        ("combined", blend, True), ("unguarded", blend, False)
    ):
        main = iter(np.lexsort((tie, views, -score)))
        rotation = iter(low)
        picked = set()
        for position in range(1, slots+1):
            source = rotation if guard and position % model.RULE["guardInterval"] == 0 else main
            picked.add(next(i for i in source if i not in picked))
        assert len(picked) == slots
        idx = list(picked)
        measures[key] = [int(y[idx].sum()), int(under[idx].sum()), int(y[idx] @ under[idx])]
    return dict(seed=seed, maxViews=int(cutoff), lowPool=int(under.sum()),
                longLowPool=int(y @ under), measures=measures)


def main():
    ref = json.loads((ROOT / "ml/report/development.json").read_text())
    x, y, groups, audit = model.load_data(model.discover())
    if audit != ref["audit"]:
        raise ValueError("Expected the authorized original input")
    dev, _ = model.split(groups)
    x, y, groups = x[dev], y[dev], groups[dev]
    selected, _, predictions, metrics = model.evaluate_development(x, y, groups)
    d = ref["development"]
    assert model.describe(y, groups) == d["sample"]
    assert all(d[k] == v for k, v in metrics.items()), "Development reproduction mismatch"
    slots = int(len(y)*model.RULE["slots"])
    assert slots == d["replay"]["slots"] and model.SEED == 42
    rows = [run(seed, predictions[selected], y, slots) for seed in range(42,62)]
    for key, (hits, _, _) in rows[0]["measures"].items():
        if key != "riskGuard":
            assert hits == round(slots*d["replay"]["methods"][key]["share"][0])
    result = dict(pool=len(y), slots=slots, fields=["longWait", "lowViews", "both"], runs=rows)
    if sys.argv[1:] == ["--check"]:
        assert result == json.loads(Path(__file__).with_name("reach.json").read_text())
        print("PASS development metrics, seed 42 anchor, 20 scenarios and six policies")
    else:
        print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
