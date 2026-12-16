#!/usr/bin/env python3
"""PawRelay report audit (AG3). Python standard library only.
Reads ml/report/{final,freeze,development}.json, ml/export/{model,golden}.json,
ml/train.py and EXPERIMENTS.md. Never opens raw data, never imports LightGBM or
sklearn, never trains, tunes or re-scores the holdout. Exit 1 on hard failure."""
import ast, hashlib, json, math, os, sys
from pathlib import Path

ML = Path(__file__).resolve().parents[1]
ROOT = ML.parent
FAIL, WARN = [], []
SIZES = ('small', 'medium', 'large', 'extra_large')

def check(ok, msg):
    if not ok: FAIL.append(msg)

def warn(ok, msg):
    if not ok: WARN.append(msg)

def close(a, b, tol=1e-6):
    return abs(a - b) <= tol

def load(rel):
    return json.loads((ML / rel).read_text(encoding='utf-8'))

def train_rule():
    consts = {}
    for node in ast.parse((ML / 'train.py').read_text(encoding='utf-8')).body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            name = node.targets[0].id
            if name == 'RULE':
                return {k.arg: (consts[k.value.id] if isinstance(k.value, ast.Name)
                                else ast.literal_eval(k.value)) for k in node.value.keywords}
            try: consts[name] = ast.literal_eval(node.value)
            except Exception: pass
    return None

def encode(p, cuts):
    cat = float(p['species'] == 'cat')
    age = sum(p['ageMonths'] >= c for c in cuts)
    bins = [float(age == i) for i in range(len(cuts) + 1)]
    sizes = [float(p['size'] == s) for s in SIZES]
    sexes = [float(p['sex'] == s) for s in ('male', 'female')]
    return [cat, *sexes, *sizes, *bins, *[cat * v for v in bins + sizes + sexes]]

def score(model, pet):
    x, z = encode(pet, model['cuts']), model['intercept']
    if model['kind'] == 'lightgbm':
        for t in model['trees']:
            while isinstance(t, list):
                t = t[2] if x[t[0]] <= t[1] else t[3]
            z += t
    else:
        z += sum(w * v for w, v in zip(model['coef'], x))
    a, b = model['calibration']
    return 1 / (1 + math.exp(-(a * z + b)))

def main():
    try:
        F, frz, devj = load('report/final.json'), load('report/freeze.json'), load('report/development.json')
        model, golden = load('export/model.json'), load('export/golden.json')
    except (OSError, ValueError) as e:
        print('FAIL missing or unreadable artifact:', e); return 1
    A, D, H, Z = F['audit'], F['development'], F['holdout'], F['freeze']
    R, dv, hv, M = Z['rule'], D['sample'], H['sample'], D['models']

    # 1. Freeze, provenance, artifact hash
    check(frz == Z, 'report/freeze.json differs from final.json freeze')
    check(train_rule() == R, 'train.py RULE differs from the frozen rule')
    check(Z['sourceSHA256'] == A['sourceSHA256'], 'source hash mismatch')
    check(devj == {k: v for k, v in F.items() if k != 'holdout'}, 'development.json is not final.json minus holdout')
    body = {k: v for k, v in model.items() if k != 'version'}
    digest = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()[:10]
    check(model['version'] == Z['version'] == f"pr-{model['kind']}-{digest}", 'model.json hash/version != freeze')
    check(model['rankEnabled'] == Z['rankEnabled'], 'rankEnabled drift between model.json and freeze')

    # 2. Grouped split and folds, from aggregates only
    check(dv['rows'] + hv['rows'] == A['eligible'], 'dev + holdout rows != eligible')
    check(dv['groups'] + hv['groups'] == A['groups'], 'dev + holdout rescuers != total: overlap or loss')
    folds = D['folds']
    check(len(folds) == 5, 'expected 5 outer folds')
    for key in ('rows', 'groups', 'positive'):
        check(sum(f['valid'][key] for f in folds) == dv[key], f'fold valid {key} do not sum to development')
    for f in folds:
        check(f['overlap'] == 0 and f['train']['rows'] + f['valid']['rows'] == dv['rows']
              and f['train']['groups'] + f['valid']['groups'] == dv['groups'], f"fold {f['fold']} not a group partition")

    # 3. Model-selection rule recomputed from fold metrics
    gaps = [f['metrics']['lightgbm']['ap'] - f['metrics']['logistic']['ap'] for f in folds]
    wins, gain = sum(g > 0 for g in gaps), M['lightgbm']['ap'] - M['logistic']['ap']
    stable = M['lightgbm']['brier'] <= M['logistic']['brier'] + R['maxBrierLoss']
    chosen = 'lightgbm' if wins >= R['requiredAPWins'] and gain >= R['minAPGain'] and stable else 'logistic'
    check(wins == D['treeWins'] and close(gain, D['apGain']) and chosen == D['selected'] == model['kind'],
          'selection rule not reproduced')
    thin = [f'fold{i + 1}:{g:+.5f}' for i, g in enumerate(gaps) if abs(g) < 1e-3]
    warn(not thin, f'selection is fragile, AP gaps under 0.001: {thin}')

    # 4. Ranking gate, decided on development only
    cd = D['replay']['combinedShareDelta']
    check(Z['rankEnabled'] == all(cd[k][1] > 0 for k in ('exposure', 'noRisk')), 'rankEnabled gate not reproduced')
    sp = D['replay']['methods']['combined']['speciesDifference']
    warn(sp[1] <= 0 <= sp[2], f'dev cat-dog coverage gap of combined ranking excludes 0: {sp}')

    # 5. Arithmetic of reported metrics
    c, r = H['constant']['predicted'], hv['rate']
    check(close(c, dv['rate']), 'holdout constant must equal the development rate')
    check(close(H['constant']['brier'], r * (1 - c) ** 2 + (1 - r) * c ** 2), 'constant Brier inconsistent')
    check(close(H['constant']['ap'], r) and round(hv['rows'] * r) == hv['positive'], 'holdout base rate inconsistent')
    for name, blk in (('development', D), ('holdout', H)):
        n, di, rp = blk['sample']['rows'], blk['diagnostics'], blk['replay']
        check(sum(b['n'] for b in di['calibration']) == n == sum(s['n'] for s in di['species'].values()),
              f'{name} bins or species do not sum')
        check(rp['pool'] == n and rp['slots'] == max(1, int(n * R['slots'])), f'{name} replay slots mismatch')
        share = {k: v['share'][0] for k, v in rp['methods'].items()}
        for k, v in rp['combinedShareDelta'].items():
            check(close(v[0], share['combined'] - share[k]) and v[1] <= v[0] <= v[2], f'{name} delta vs {k} inconsistent')
        bins = [(b['n'], abs(b['pred'] - b['actual'])) for b in di['calibration']]
        ece = sum(k * g for k, g in bins) / n
        worst = max((g for k, g in bins if k >= 50), default=0)
        print(f'INFO {name}: binned ECE {ece:.4f}, worst bin gap (n>=50) {worst:.4f}')
        warn(worst <= 0.10, f'{name} calibration bin off by {worst:.3f}; disclose or show bands')

    # 6. Exported model vs golden, synthetic inputs only
    err = max(abs(score(model, g['pet']) - g['riskP']) for g in golden)
    feats = {tuple(encode(g['pet'], model['cuts'])) for g in golden}
    check({g['modelVersion'] for g in golden} == {Z['version']}, 'golden version mismatch')
    check(err <= 1e-9, f'model.json does not reproduce golden riskP (max {err:.2e})')
    warn(len(feats) >= 20, f'golden has only {len(feats)} distinct model inputs (colour is not a feature)')
    odd = [g['id'] for g in golden if g['pet']['sex'] not in ('male', 'female')
           or g['pet']['size'] not in SIZES or g['pet']['ageMonths'] > A['maxAge']]
    print(f'INFO golden max |err| {err:.2e}; {len(feats)} feature vectors; outside training support: {odd}')

    # 7. Written claims vs final.json
    exp = ROOT / 'EXPERIMENTS.md' if (ROOT / 'EXPERIMENTS.md').is_file() else None
    if exp is None:
        warn(False, 'EXPERIMENTS.md not found')
    else:
        text, hm = exp.read_text(encoding='utf-8'), H['replay']['methods']
        claims = [f'{m[k]:.5f}' for m in (*M.values(), H['constant'], H['model']) for k in ('auc', 'ap', 'brier')]
        claims += [f"{H['diagnostics']['species'][s]['auc']:.5f}" for s in ('cat', 'dog')]
        claims += [f'{v:,}' for v in (A['sourceRows'], A['eligible'], A['groups'], dv['rows'], dv['groups'],
                                      hv['rows'], hv['groups'], H['replay']['slots'])]
        claims += [f"{100 * hm[k]['share'][0]:.2f}%" for k in ('combined', 'risk', 'exposure', 'noRisk', 'unguarded')]
        claims += [f'{100 * v:.2f}' for v in H['replay']['combinedShareDelta']['exposure']]
        claims += [f"{D['treeWins']}/5", Z['version']]
        missing = [s for s in claims if s not in text]
        check(not missing, f'EXPERIMENTS.md does not match final.json: {missing}')

    # 8. Evidence hygiene: file names only, nothing is opened
    extra, csvs, sealed = [], [], (ML / 'report' / 'final.json').resolve()
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in {'node_modules', '.git', '.data'}]
        for f in files:
            p = Path(d) / f
            if f == 'final.json' and p.resolve() != sealed: extra.append(str(p.relative_to(ROOT)))
            if f.lower().endswith('.csv'): csvs.append(str(p.relative_to(ROOT)))
    warn(not extra, f'other final.json found; a single holdout look cannot be confirmed: {extra}')
    warn(not csvs, f'CSV files inside project tree, confirm none is raw data: {csvs}')

    for m in WARN: print('WARN', m)
    for m in FAIL: print('FAIL', m)
    print(f"{'FAILED' if FAIL else 'PASSED'}: {len(FAIL)} failure(s), {len(WARN)} warning(s)")
    return 1 if FAIL else 0

if __name__ == '__main__':
    sys.exit(main())

