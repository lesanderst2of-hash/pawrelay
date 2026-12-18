"""Offline gate for the submitted notebook. Does not start a kernel or read a dataset."""
import ast
import copy
import json
from pathlib import Path
import tempfile

from notebook_guard import validate
from prepare import build
from download_check import tests as download_tests
from replay import ML, check_input, compare, require


def rejects(call):
    try:
        call()
    except ValueError:
        return
    raise ValueError('Invalid fixture was accepted')


def main():
    nb = json.loads((ML/'pawrelay.ipynb').read_text())
    require(validate(nb)==7, 'Unexpected cell count')
    cells = [c for c in nb['cells'] if c['cell_type']=='code']
    code = [''.join(c['source']).strip() for c in cells]
    training = (ML/'train.py').read_text().split("if __name__=='__main__':")[0]
    require(ast.dump(ast.parse('\n\n'.join(code[:5]))) == ast.dump(ast.parse(training)), 'Training code drift')
    for cell in code:
        compile(cell, '<cell>', 'exec')
    samples = ast.literal_eval(ast.parse(code[5]).body[0].value)
    reference = json.loads((ML/'export/golden.json').read_text())
    require(samples==[dict(id=x['id'],pet=x['pet']) for x in reference] and len(samples)==20, 'Fixture drift')
    require(all(k in code[5] for k in ('PAW_FREEZE','PAW_FINAL','PAW_OUT')), 'Missing notebook control')
    require(any('image/png' in o.get('data',{}) for o in cells[-1]['outputs']), 'Missing rendered chart')
    staged=build()
    fresh=[c for c in staged['cells'] if c['cell_type']=='code']
    require(len(fresh)==7 and all(not c['outputs'] and c['execution_count'] is None for c in fresh),'Stale outputs')
    require([c['source'] for c in fresh[:5]]==[c['source'] for c in cells[:5]],'Staged training drift')
    require('report = run(out, samples, final=False)' in fresh[5]['source'], 'Unsealed rehearsal')
    for c in fresh:
        compile(''.join(c['source']),'<rehearsal>', 'exec')
    fixture = dict(nbformat=4,cells=[dict(cell_type='code',source=['1'],execution_count=1,outputs=[])])
    require(validate(fixture)==1,'Invalid validator baseline')
    for output in [
        dict(output_type='error'),dict(output_type='stream',name='stderr',text='Traceback (most recent call last)'),
        dict(output_type='execute_result',execution_count=2,data={}),
        *[dict(output_type='display_data',data={m:v}) for m,v in [
           ('text/html','<script>'),('text/html','<iframe>'),('application/javascript',''),
           ('application/vnd.jupyter.widget-view+json',{})]]
    ]:
        broken=copy.deepcopy(fixture)
        broken['cells'][0]['outputs']=[output]
        rejects(lambda:validate(broken))
    for count in (True,0,None,2):
        broken=copy.deepcopy(fixture)
        broken['cells'][0]['execution_count']=count
        rejects(lambda:validate(broken))
    with tempfile.TemporaryDirectory() as folder:
        stage=Path(folder)
        (stage/'report').mkdir()
        (stage/'report/final.json').write_text('{}')
        rejects(lambda:compare(stage))
        rejects(lambda:check_input(stage/'report/final.json'))
    download_tests()
    print('PASS Notebook execution sequence, code parity, 20 fixtures, chart and 13 rejection tests')


if __name__=='__main__':
    main()
