"""Produce a clean development-only rehearsal of the submission notebook."""
from pathlib import Path
import hashlib
import json
import sys

from notebook_guard import validate
from replay import ML, ARTIFACTS, require, sha


def build():
    nb = json.loads((ML/'pawrelay.ipynb').read_text())
    require(validate(nb)==7, 'Unexpected notebook layout')
    freeze = json.loads((ML/'report/freeze.json').read_text())
    cells = [c for c in nb['cells'] if c['cell_type']=='code']
    for cell in nb['cells']:
        cell['metadata'] = {}
    for c in cells:
        c['execution_count'] = None
        c['outputs'] = []
    nb['metadata'] = {'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'}}
    nb['cells'][0]['source'] = """# PawRelay · Development rehearsal only

Use a fresh Python session and attach only the authorized AI Fur Good Adoption Prediction input. Run all cells with internet disabled. This copy checks the source hash, trains on development folds and compares four generated artifacts with the frozen local reference. The held-out outcomes are never evaluated here.

Use the executed submission notebook for the sealed evaluation. A version-only difference requires manual review. For any changed results, stop and inspect the environment. Do not tune against the holdout. No external calls, uploads or installs are required.
"""
    # Keep training functions identical. Make the only invocation explicitly development-only.
    run = ''.join(cells[5]['source'])
    start, end = run.index('out=Path('), run.index("print(report['environment'])")
    guard = """source = discover()
with source.open('rb') as stream:
    digest = hashlib.sha256(stream.read()).hexdigest()
if digest != SOURCE_DIGEST:
    raise RuntimeError('Input checksum mismatch. Attach the authorized Adoption Prediction training file.')
os.environ['PAW_CSV'] = str(source.resolve())
out = Path('pawrelay-dev-check')
out.mkdir(exist_ok=False)
report = run(out, samples, final=False)
if 'holdout' in report or (out/'report/final.json').exists():
    raise RuntimeError('Unexpected holdout result')
"""
    cells[5]['source'] = run[:start]+guard.replace('SOURCE_DIGEST',repr(freeze['sourceSHA256']))+run[end:]
    nb['cells'][9]['source'] = '## 5   Freeze and local inference\n\nThe original functions are unchanged. The rehearsal calls the development branch only.'
    digests = {rel:sha(ML/rel) for rel in ARTIFACTS}
    development=json.loads((ML/'report/development.json').read_text())
    environment=development.pop('environment')
    core=hashlib.sha256(json.dumps(development,sort_keys=True,allow_nan=False).encode()).hexdigest()
    cells[6]['source'] = ''.join(cells[6]['source'])+'\nreference = '+repr(digests)+'\nreference_core = '+repr(core)+'\nreference_env = '+repr(environment)+"""
drift = [name for name, value in reference.items() if hashlib.sha256((out/name).read_bytes()).hexdigest() != value]
if not drift:
    print('PASS · 4 development artifacts match. Holdout evaluation disabled.')
elif drift == ['report/development.json']:
    actual = json.loads((out/'report/development.json').read_text())
    versions = actual.pop('environment')
    if set(versions) != set(reference_env) or versions == reference_env or hashlib.sha256(json.dumps(actual,sort_keys=True,allow_nan=False).encode()).hexdigest() != reference_core:
        raise RuntimeError('Development report differs beyond package versions. Stop and inspect.')
    print('REVIEW · environment differs. Three artifacts match exactly. Development values match. Holdout evaluation disabled.')
else:
    raise RuntimeError('Reference mismatch. Check versions and artifact differences in ' + ', '.join(drift))
"""
    return nb


if __name__=='__main__':
    if len(sys.argv)!=2:
        raise SystemExit('Supply a new .ipynb destination')
    dest=Path(sys.argv[1])
    require(dest.suffix=='.ipynb','Choose a notebook destination')
    with dest.open('x',encoding='utf-8') as output:
        json.dump(build(),output,ensure_ascii=False,indent=1)
        output.write('\n')
