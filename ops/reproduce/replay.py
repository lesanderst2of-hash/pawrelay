"""Replay the distributed notebook on development data in a fresh local kernel."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
ML = ROOT / 'ml'
ARTIFACTS = ('report/freeze.json', 'export/model.json', 'export/golden.json', 'report/development.json')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def check_input(path):
    freeze = json.loads((ML/'report/freeze.json').read_text())
    require(path.is_file() and sha(path) == freeze['sourceSHA256'],
            'Input missing or checksum mismatch. Supply the authorized Adoption Prediction CSV.')


def compare(out):
    require(not (out/'report/final.json').exists(), 'Unexpected holdout artifact')
    report = json.loads((out/'report/development.json').read_text())
    require('holdout' not in report and report['overlap'] == 0, 'Unexpected evaluation scope')
    for rel in ARTIFACTS:
        require(sha(ML/rel) == sha(out/rel), 'Reproduction drift in '+rel)
    require((out/'report/calibration.png').read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),
            'Missing calibration chart')
    return {name:sha(out/name) for name in ARTIFACTS}


def run(csv, rehearsal=False):
    import nbformat
    from nbclient import NotebookClient
    from jupyter_client import AsyncKernelManager
    from notebook_guard import validate
    check_input(csv)
    path = ML/'pawrelay.ipynb'
    doc = nbformat.read(path, as_version=4)
    nbformat.validate(doc)
    require(validate(doc) == 7, 'Expected seven reference cells')
    code = [c for c in doc.cells if c.cell_type=='code']
    require("final=os.environ.get('PAW_FINAL','1')=='1'" in code[5].source, 'Run switch changed')
    if rehearsal:
        from prepare import build
        doc=nbformat.reads(json.dumps(build()),as_version=4)
        nbformat.validate(doc)
        code=[c for c in doc.cells if c.cell_type=='code']
        require('report = run(out, samples, final=False)' in code[5].source, 'Rehearsal mode changed')
    for c in code:
        c.outputs = []
        c.execution_count = None
    with tempfile.TemporaryDirectory(prefix='pawrelay-dev-') as work:
        location = Path(work)
        out = location/('pawrelay-dev-check' if rehearsal else 'pawrelay-run')
        env = {k:os.environ[k] for k in ('PATH','LANG','LC_ALL','DYLD_FALLBACK_LIBRARY_PATH','LD_LIBRARY_PATH','SYSTEMROOT') if k in os.environ}
        env.update(HOME=work,IPYTHONDIR=str(location/'ipython'),MPLCONFIGDIR=str(location/'mpl'),
                   JUPYTER_CONFIG_DIR=str(location/'jupyter'),PYTHONNOUSERSITE='1',PYTHONDONTWRITEBYTECODE='1',
                   PAW_CSV=str(csv),PAW_FREEZE=str(ML/'report/freeze.json'),PAW_OUT=str(out),PAW_FINAL='0')
        if rehearsal:
            # No PAW overrides, no copying the input, and no change to the host filesystem layout.
            # Simulate the notebook's relative-path fallback inside the temporary working folder.
            require(not Path('/kaggle/input').exists(), 'Use the local rehearsal only outside Kaggle')
            (location/'train').mkdir()
            (location/'train/train.csv').symlink_to(csv.resolve())
            for key in ('PAW_CSV','PAW_FREEZE','PAW_OUT','PAW_FINAL'):
                env.pop(key)
        # Pin the kernel to this interpreter rather than a user-installed Python.
        km = AsyncKernelManager(kernel_name='python3', transport='ipc', ip=str(location/'kernel'))
        km.kernel_spec.argv = [sys.executable,'-m','ipykernel_launcher','-f','{connection_file}']
        km.kernel_spec.env = {}
        client = NotebookClient(doc, km=km, timeout=600, allow_errors=False, force_raise_errors=True)
        client.execute(cwd=work,env=env,cleanup_kc=True)
        nbformat.validate(doc)
        count = validate(doc)
        require(count==7, 'Incomplete replay')
        hashes = compare(out)
        if rehearsal:
            from verify_download import verify
            executed=location/'rehearsal.ipynb'
            nbformat.write(doc,executed)
            receipt=verify(executed,out)
            require(receipt['status']=='exact','Development download check failed')
        return dict(downloadChecked=rehearsal,hostedExecutionVerified=False,scope='local-development', rehearsal=rehearsal, executedCells=count, sourceNotebookSHA256=sha(path),
                    holdoutEvaluated=False, artifactSHA256=hashes)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--csv',type=Path,default=os.environ.get('PAW_CSV'))
    parser.add_argument('--rehearsal',action='store_true',help='Test the clean Kaggle rehearsal variant locally')
    args = parser.parse_args()
    if not args.csv:
        parser.error('Set PAW_CSV or pass --csv for a checksum-verified local run.')
    try:
        print(json.dumps(run(args.csv.expanduser().resolve(),args.rehearsal),indent=2))
    except (ValueError, ImportError) as exc:
        raise SystemExit(str(exc))
