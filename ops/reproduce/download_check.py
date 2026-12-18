"""Negative controls for the offline result verifier. Does not execute a notebook."""
import copy
from contextlib import redirect_stdout
import io
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

from replay import ARTIFACTS, ML, require
from prepare import build
from parity import classify
from verify_download import verify


def rejected(action):
    try:
        action()
    except ValueError:
        return
    raise AssertionError('Unexpected acceptance')


def tests():
    for raw in [b'{"a":NaN}',b'{"a":Infinity}',b'[1e999]',b'{"a":1,"a":1}',b'{} {}',b'1',b'[\xff]']:
        rejected(lambda:classify(raw,raw))
    for a,b in [(b'[1]',b'[true]'),(b'[1.0]',b'[1]'),(b'[0.1]',b'[0.10000000000000001]'),
                (b'[2,1]',b'[1,2]'),(b'{"environment":{"v":1}}',b'{"environment":{"v":2}}')]:
        require(classify(a,b,True)=='drift','Silent value change')
    require(classify(b'{"n":1,"v":0}',b'{ "v":0, "n":1 }')=='format','Reordered keys')
    with tempfile.TemporaryDirectory() as temp:
        path=Path(temp)
        nb=path/'candidate.ipynb'
        shutil.copyfile(ML/'pawrelay.ipynb',nb)
        out=path/'output'
        for rel in (*ARTIFACTS,'report/final.json','report/calibration.png'):
            (out/rel).parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(ML/rel,out/rel)
        def formal():
            return verify(nb,out,True)
        check=formal()
        require(check['status']=='exact' and not check['hostedExecutionVerified'],'Local reference mismatch')
        rejected(lambda:verify(nb,out))
        baseline=json.loads(nb.read_text())
        for mode in ('text','cell','error','chart'):
            doc=copy.deepcopy(baseline)
            code=[c for c in doc['cells'] if c['cell_type']=='code']
            if mode=='text':
                code[0]['source']=''.join(code[0]['source'])+'\n# changed'
            if mode=='cell':
                code[-1]['execution_count']=2
            if mode=='error':
                code[-1]['outputs'].append({'output_type':'error'})
            if mode=='chart':
                code[-1]['outputs']=[]
            nb.write_text(json.dumps(doc))
            rejected(formal)
        shutil.copyfile(ML/'pawrelay.ipynb',nb)
        extra=out/'unexpected'
        extra.touch()
        rejected(formal)
        extra.unlink()
        chart=out/'report/calibration.png'
        chart.write_bytes(chart.read_bytes()+b'x')
        rejected(formal)
        shutil.copyfile(ML/'report/calibration.png',chart)
        for name in ('development','final'):
            report=out/'report'/(name+'.json')
            d=json.loads(report.read_text())
            d['environment']['python']='3.12.0'
            report.write_text(json.dumps(d))
        require(formal()['status']=='review','Version change must be flagged')
        report=out/'report/final.json'
        d=json.loads(report.read_text())
        d['holdout']['model']['ap']+=1e-8
        report.write_text(json.dumps(d))
        require(formal()['status']=='drift','Metric change was hidden')
        report.unlink()
        rejected(formal)
        # Execute only the locally generated comparison suffix against disposable fixtures.
        cells=[c for c in build()['cells'] if c['cell_type']=='code']
        suffix='reference = '+cells[-1]['source'].split('\nreference = ',1)[1]
        def receipt():
            buf=io.StringIO()
            with redirect_stdout(buf):
                exec(suffix,dict(hashlib=hashlib,json=json,out=out))
            return buf.getvalue()
        require('REVIEW' in receipt(),'Expected manual version review')
        model=out/'export/model.json'
        model.write_bytes(model.read_bytes()+b' ')
        try:
            receipt()
        except RuntimeError:
            pass
        else:
            raise AssertionError('Changed model file passed rehearsal')
        model.unlink()
        model.symlink_to(ML/'export/model.json')
        shutil.copyfile(ML/'report/final.json',report)
        shutil.copyfile(ML/'report/development.json',out/'report/development.json')
        rejected(formal)
    print('PASS local submission reference, version-only review, data drift, wrong scope and unsafe output controls')


if __name__=='__main__':
    tests()
