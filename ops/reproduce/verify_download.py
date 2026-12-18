"""Check an executed notebook and its unpacked outputs offline. Never executes submitted code."""
import argparse
import base64
import binascii
import hashlib
import json
from pathlib import Path
import stat
import sys

from notebook_guard import validate
from parity import classify, parse
from prepare import build
from replay import ARTIFACTS, ML, require

def regular(path, limit):
    require(not path.is_symlink() and path.is_file() and 0 < path.stat().st_size <= limit,
            'Missing, linked or oversized input')
    return path.read_bytes()

def source(c):
    return ''.join(c['source']).replace('\r\n','\n').rstrip('\n')

def verify(nb_path, out, submission=False):
    require(nb_path.suffix=='.ipynb', 'Expected an executed .ipynb')
    data=regular(nb_path,8_000_000)
    nb=parse(data)
    require(validate(nb)==7, 'Expected all seven code cells to have run in order')
    reference=json.loads((ML/'pawrelay.ipynb').read_text()) if submission else build()
    def cells(doc):
        return [(c['cell_type'],source(c)) for c in doc['cells']]
    require(cells(nb)==cells(reference), 'Notebook text differs or wrong notebook mode')
    code=[c for c in nb['cells'] if c['cell_type']=='code']
    stdout=''.join(''.join(o['text']) for c in code[-2:] for o in c['outputs']
                   if o.get('output_type')=='stream' and o.get('name')=='stdout')
    freeze=json.loads((ML/'report/freeze.json').read_text())
    require(all(x in stdout for x in [freeze['sourceSHA256'],freeze['version'],'Artifacts']),
            'Missing input audit, model version or artifact output')
    require(('Sealed holdout:' in stdout)==submission,'Wrong evaluation scope')
    if not submission:
        require('Holdout evaluation disabled.' in stdout,'Missing development receipt')
    charts=[''.join(o['data']['image/png']) for o in code[-1]['outputs'] if 'image/png' in o.get('data',{})]
    require(len(charts)==1,'Expected one rendered chart')
    chart=base64.b64decode(''.join(charts[0].split()),validate=True)
    require(chart.startswith(b'\x89PNG\r\n\x1a\n'),'Expected PNG chart')
    files=ARTIFACTS+(('report/final.json',) if submission else ())
    require(not out.is_symlink() and out.is_dir(),'Select the output directory')
    # Read only expected regular files. Do not follow a link or inspect other downloads.
    def listing(directory):
        return {p.name for p in directory.iterdir()}
    require(listing(out)=={'report','export'},'Unexpected output root contents')
    for name in ('report','export'):
        folder=out/name
        require(stat.S_ISDIR(folder.lstat().st_mode),'Expected plain directory')
        names={Path(f).name for f in (*files,'report/calibration.png') if f.startswith(name+'/')}
        require(listing(folder)==names,'Unexpected or missing artifact, check evaluation scope')
    require(regular(out/'report/calibration.png',4_000_000)==chart,
            'Rendered chart differs from downloaded chart')
    statuses={}
    for rel in files:
        statuses[rel]=classify((ML/rel).read_bytes(),regular(out/rel,2_000_000),
                               allow_environment=rel in ('report/development.json','report/final.json'))
    if submission:
        dev=json.loads((out/'report/development.json').read_text())
        final=json.loads((out/'report/final.json').read_text())
        require(dev['environment']==final['environment'],'Inconsistent package declarations')
    results=set(statuses.values())
    status='drift' if 'drift' in results else 'exact' if results=={'exact'} else 'review'
    if not submission and status=='exact':
        require('PASS · 4 development artifacts match.' in stdout,'Expected exact rehearsal receipt')
    return dict(status=status,scope='submission' if submission else 'development',
                executedCells=7,notebookSHA256=hashlib.sha256(data).hexdigest(),artifacts=statuses,
                chartMatchesNotebook=True,hostedExecutionVerified=False)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('notebook',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--submission',action='store_true',help='Require the official notebook and final report')
    args=parser.parse_args()
    try:
        result=verify(args.notebook,args.output,args.submission)
    except (OSError, ValueError, KeyError, IndexError, TypeError, AttributeError, RecursionError, binascii.Error):
        print('STOP: invalid notebook, wrong mode, missing outputs or unsafe content. Check the local guide.',file=sys.stderr)
        return 1
    print(json.dumps(result,indent=2))
    return {'exact':0,'review':2,'drift':1}[result['status']]

if __name__=='__main__':
    sys.exit(main())
