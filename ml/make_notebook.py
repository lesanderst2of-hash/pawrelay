"""Create a standalone notebook from the exact implementation used by the application."""
from pathlib import Path
import nbformat as nb, json, sys
root=Path(__file__).resolve().parent
text=(root/'train.py').read_text().split("if __name__=='__main__':")[0]
nbk=nb.v4.new_notebook(metadata={'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'}})
def md(s):
    nbk.cells.append(nb.v4.new_markdown_cell(s))
def code(s):
    nbk.cells.append(nb.v4.new_code_cell(s.strip()))
md("""# PawRelay  /  Which profiles need more visibility?

An offline, grouped analysis for PetFinder.my AI Fur Good. We study historical long waits with single-cat and single-dog listings. The target is AdoptionSpeed 4, still unadopted after 100 days. A long wait does not establish urgency, willingness to give or the causal effect of a ranking.

**Run** · Attach the official [AI Fur Good input](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) with petfinder-adoption-prediction/train/train.csv. Run all cells in a clean session. No network, raw rows, identifiers or photos are exported. For local use, PAW_CSV may point to the authorized file. The output directory is pawrelay-run. Set PAW_FINAL=0 for development only. The final run refuses to overwrite an existing sealed evaluation.
""")
sections=[
('"""PawRelay','## 1   Locked choices and input discovery','Only eight columns are read. No pet names, uploaded pictures or post-listing metadata are used.'),
('def load_data','## 2   Eligibility and features','Check key duplicates and exclude ambiguous IDs. Use fixed age bins, type, sex, maturity size and type interactions. Unknown sex and size have an all-zero indicator block. Coat color stays in the user interface.'),
('def split','## 3   Independent groups and model selection','Target 15% of rows by comparing split sizes only. Hold out complete rescuers. Each outer training partition has four inner group folds for sigmoid calibration. The five outer validation partitions remain unseen by both fits. The tree wins only with at least four AP wins, a pooled gain of 0.005 and Brier loss no greater than 0.001.'),
('def describe_predictions','## 4   Calibration, error bands and replay','Use actual outcomes and synthetic views and funding gaps in one open pool. Allocate 20% of available positions without replacement. Compare random, exposure, risk, combined and ablations. Resample rescuers 1,000 times in paired draws conditional on the fixed allocation. Intervals exclude uncertainty about future campaigns.'),
('def pack_tree','## 5   Freeze, local inference and independent evaluation','The development ranking is enabled only if both paired lower limits against exposure and the no-risk ablation exceed zero. After freezing, fit on development rows, calibrate from grouped out-of-fold scores and evaluate the selected model once. A frozen run cannot be used for further tuning.')]
for i,(start,h,p) in enumerate(sections):
    md(h+'\n\n'+p)
    code(text[text.index(start):text.index(sections[i+1][0]) if i+1<len(sections) else len(text)])
samples=[{'id':r['id'],'pet':r['pet']} for r in json.loads((root/'tests'/'inputs.json').read_text())]
md('## 6   Twenty synthetic cross-runtime cases and a clean run\n\nAll reference probabilities come from the fitted Python model. The app checks the same inputs against TypeScript at absolute tolerance 0.00001. Versions identify the serialized parameters.')
code('samples = '+repr(samples)+"""
out=Path(os.environ.get('PAW_OUT','pawrelay-run'))
report=run(out,samples,final=os.environ.get('PAW_FINAL','1')=='1',expected=os.environ.get('PAW_FREEZE'))
print(report['environment'])
display(pd.DataFrame(report['development']['models']).T)
display(pd.DataFrame([dict(fold=f['fold'],train=f['train']['rows'],valid=f['valid']['rows'],overlap=f['overlap'],**{name:v['ap'] for name,v in f['metrics'].items()}) for f in report['development']['folds']]))
""")
md('## 7   Results and limits\n\nWithin each replay row, entries report the estimate and two percentile limits. Share is the proportion of filled positions with a long wait. Coverage uses all slow listings as the denominator. Inspect the cat-minus-dog gap and both error bands before considering use on another population.')
code("""from IPython.display import Image, display
for part in ['development','holdout']:
    if part not in report: continue
    section=report[part]
    print(part,section['sample'])
    if part=='holdout': display(pd.DataFrame({n:section[n] for n in ['constant','model']}).T)
    display(pd.DataFrame(section['diagnostics']['species']).T)
    print('Error bands',section['diagnostics']['errors'])
    display(pd.DataFrame(section['replay']['methods']).T)
    print('Joint minus comparator, slow share',section['replay']['combinedShareDelta'])
display(Image(filename=str(out/'report'/'calibration.png')))
print('Artifacts',sorted(p.name for p in out.rglob('*') if p.is_file()))
""")
md('No adoption or fundraising decision is automated. Historical labels may include missing updates. Anonymous rescuers are separated by ID, which cannot identify all cross-posts. Synthetic exposures cannot establish donation uplift. Verify transfer, visibility by species, and consent before any live use.')
nb.validate(nbk)
nb.write(nbk,root/'pawrelay.ipynb')
