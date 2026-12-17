"""Exercise only the CSV locator with synthetic headers, never the training pipeline."""
import ast
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import pandas as pd

source = (Path(__file__).resolve().parents[1] / 'train.py').read_text()
tree = ast.parse(source)
tree.body = [n for n in tree.body if (
    isinstance(n, ast.FunctionDef) and n.name == 'discover'
    or isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'COLUMNS' for t in n.targets)
)]
scope = dict(Path=Path, os=os, pd=pd)
exec(compile(tree, 'train.py', 'exec'), scope)
discover = scope['discover']
with TemporaryDirectory() as d, patch.dict(os.environ):
    os.environ.pop('PAW_CSV', None)
    root = Path(d)
    first = root / 'adoption/train.csv'
    other = root / 'petfinder-ai-fur-good/train.csv'
    for path in (first, other):
        path.parent.mkdir()
    header = (','.join(scope['COLUMNS']) + '\n').encode()
    other.write_bytes(header)
    for bad in (b'foo,bar\n', b'', b'\xff', b'"unclosed'):
        first.write_bytes(bad)
        assert discover(root) == other
    first.write_bytes(header)
    assert discover(root) == first
    os.environ['PAW_CSV'] = str(other)
    assert discover(root) == other
    other.write_bytes(b'')
    try:
        discover(root)
    except pd.errors.EmptyDataError:
        pass
    else:
        raise AssertionError('Explicit broken input must not select another dataset')
print('PASS synthetic discovery checks')
