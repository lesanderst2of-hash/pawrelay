"""PawRelay. No identifiers, individual scores or input records are written to disk."""
from pathlib import Path
import hashlib, json, os, sys, platform, warnings
import numpy as np
import pandas as pd
import sklearn
from sklearn.model_selection import GroupShuffleSplit, StratifiedGroupKFold
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
from scipy.special import expit
import lightgbm as lgb
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

# Keep C for compatibility with Kaggle images running earlier sklearn versions.
warnings.filterwarnings('ignore', message="'C' was deprecated.*", category=FutureWarning)
SEED = 42
COLUMNS = ['Type','Age','Gender','MaturitySize','Quantity','PetID','RescuerID','AdoptionSpeed']
CUTS = [1, 3, 6, 12, 24, 48, 96]
RULE = dict(seed=SEED, trees=70, depth=4, rate=.045, leaves=10, minLeaf=90,
            requiredAPWins=4, minAPGain=.005, maxBrierLoss=.001, slots=.20,
            replayBootstrap=1000, guardInterval=5, weights=[.60,.25,.15])
def save(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload,indent=2,allow_nan=False)+'\n',encoding='utf-8')
def compact(x):
    return float(round(float(x),8))
def discover(root=Path('/kaggle/input')):
    direct = os.environ.get('PAW_CSV')
    if direct: pool = [Path(direct).expanduser()]
    else:
        found = sorted(root.rglob('train.csv')) if root.is_dir() else []
        pool = [p for p in found if 'adoption' in str(p).lower()] + [p for p in found if 'adoption' not in str(p).lower()]
        pool += [Path('train/train.csv'), Path('train.csv'),Path.home()/'Downloads/train.csv']
    for path in pool:
        if not path.is_file():
            continue
        try:
            header = pd.read_csv(path, nrows=0).columns
        except (OSError, UnicodeError, pd.errors.EmptyDataError, pd.errors.ParserError):
            if direct:
                raise
            continue
        if set(COLUMNS).issubset(header):
            return path
    raise FileNotFoundError('Attach AI Fur Good / petfinder-adoption-prediction / train / train.csv in Kaggle, or set PAW_CSV to an authorized CSV. Required: '+', '.join(COLUMNS))

def load_data(path):
    raw = pd.read_csv(path,usecols=COLUMNS,dtype={'PetID':'string','RescuerID':'string'})
    audit={'sourceRows':len(raw),'sourceSHA256':hashlib.sha256(path.read_bytes()).hexdigest()}
    for c in ['PetID','RescuerID']:
        raw[c]=raw[c].str.strip().replace('',pd.NA)
    one = raw.loc[raw.Quantity.eq(1) & raw.Type.isin([1,2])].copy()
    audit.update(singleCatsDogs=len(one),missingGroup=int(one.RescuerID.isna().sum()),
                 missingID=int(one.PetID.isna().sum()))
    valid = one.Age.between(0,360) & one.Age.mod(1).eq(0) & one.AdoptionSpeed.isin(range(5))
    audit['invalidAgeOrOutcome']=int((~valid).sum())
    one=one.loc[valid].dropna(subset=['PetID','RescuerID']).drop_duplicates()
    audit['conflictingIDsExcluded']=int(one.PetID.duplicated(keep=False).sum())
    df=one.drop_duplicates(subset='PetID',keep=False).sort_values('PetID').reset_index(drop=True)
    audit.update(eligible=len(df),groups=int(df.RescuerID.nunique()),minAge=int(df.Age.min()),maxAge=int(df.Age.max()),
                 unknownSex=int((~df.Gender.isin([1,2])).sum()),unknownSize=int((~df.MaturitySize.isin(range(1,5))).sum()))
    if df.RescuerID.nunique()<24: raise ValueError('Too few independent rescuers for grouped calibration.')
    X=np.array([encode(t==2,age,gender,size) for t,age,gender,size in df[['Type','Age','Gender','MaturitySize']].itertuples(index=False,name=None)])
    y=df.AdoptionSpeed.eq(4).astype(int).to_numpy()
    groups=df.RescuerID.to_numpy(dtype=str)
    return X,y,groups,audit

def encode(cat, months, gender, size):
    # Pre-declared one-hot bins. No fitted vocabulary or full-sample statistics.
    age=int(np.searchsorted(CUTS,months,side='right'))
    bins=[float(age==i) for i in range(len(CUTS)+1)]
    sizes=[float(size==i) for i in range(1,5)]
    sexes=[float(gender==i) for i in (1,2)]
    return [float(cat),*sexes,*sizes,*bins,*[cat*v for v in bins+sizes+sexes]]

def to_x(p):
    return encode(p['species']=='cat',p['ageMonths'],{'male':1,'female':2}.get(p['sex'],0),
                  {'small':1,'medium':2,'large':3,'extra_large':4}.get(p['size'],0))
def describe(y,groups):
    return dict(rows=len(y),positive=int(y.sum()),rate=compact(y.mean()),groups=int(len(np.unique(groups))))
def split(groups):
    # Pick the nearest sample size only. No labels or outcomes in holdout assignment.
    candidates=GroupShuffleSplit(n_splits=32,test_size=.15,random_state=SEED)
    a,b=min(candidates.split(groups,groups=groups),key=lambda pair:abs(len(pair[1])/len(groups)-.15))
    assert not set(groups[a]).intersection(groups[b])
    return a,b
def grouped(y,g,k=5):
    for tr,va in StratifiedGroupKFold(n_splits=k,shuffle=True,random_state=SEED).split(y,y,g):
        assert not set(g[tr]).intersection(g[va]) and len(np.unique(y[tr]))==2 and len(np.unique(y[va]))==2
        yield tr,va
def metrics(y,p):
    return {'auc':compact(roc_auc_score(y,p)),'ap':compact(average_precision_score(y,p)),
            'brier':compact(brier_score_loss(y,p)),'predicted':compact(np.mean(p)),'observed':compact(np.mean(y))}
def fit(name,x,y):
    if name=='logistic':
        return LogisticRegression(solver='lbfgs',max_iter=500,C=1,random_state=SEED,tol=1e-7).fit(x,y)
    return lgb.train(dict(objective='binary',learning_rate=RULE['rate'],num_leaves=RULE['leaves'],
        min_data_in_leaf=RULE['minLeaf'],max_depth=RULE['depth'],lambda_l2=2,
        force_col_wise=True,deterministic=True,seed=SEED,verbosity=-1,num_threads=2),
        lgb.Dataset(x,label=y),num_boost_round=RULE['trees'])
def raw_scores(name,model,x):
    if name=='logistic': return model.decision_function(x)
    return model.predict(x,raw_score=True,num_threads=2)
def sigmoid_fit(z,y):
    fit_lr=LogisticRegression(C=1e4,solver='lbfgs',tol=1e-8,max_iter=500).fit(z.reshape(-1,1),y)
    return [float(fit_lr.coef_[0,0]),float(fit_lr.intercept_[0])]
def calibrated(values,ab):
    return expit(values*ab[0]+ab[1])
def evaluate_development(x,y,g):
    names=['logistic','lightgbm']
    raw={name:np.full(len(y),np.nan) for name in names}
    preds={name:np.full(len(y),np.nan) for name in ['constant',*names]}
    folds=[]
    for i,(tr,va) in enumerate(grouped(y,g)):
        preds['constant'][va]=y[tr].mean()
        inner=list(grouped(y[tr],g[tr],4))
        for name in names:
            # Calibrate exclusively on inner out-of-fold predictions made inside this training fold.
            inner_raw=np.full(len(tr),np.nan)
            for a,b in inner:
                m=fit(name,x[tr[a]],y[tr[a]])
                inner_raw[b]=raw_scores(name,m,x[tr[b]])
            ab=sigmoid_fit(inner_raw,y[tr])
            model=fit(name,x[tr],y[tr])
            raw[name][va]=raw_scores(name,model,x[va])
            preds[name][va]=calibrated(raw[name][va],ab)
        folds.append(dict(fold=i+1,train=describe(y[tr],g[tr]),valid=describe(y[va],g[va]),overlap=0,
                          metrics={name:metrics(y[va],v[va]) for name,v in preds.items()}))
    overall={name:metrics(y,p) for name,p in preds.items()}
    delta=overall['lightgbm']['ap']-overall['logistic']['ap']
    wins=sum(r['metrics']['lightgbm']['ap']>r['metrics']['logistic']['ap'] for r in folds)
    stable=overall['lightgbm']['brier']<=overall['logistic']['brier']+RULE['maxBrierLoss']
    chosen='lightgbm' if wins>=RULE['requiredAPWins'] and delta>=RULE['minAPGain'] and stable else 'logistic'
    return chosen,raw,preds,dict(models=overall,folds=folds,treeWins=wins,apGain=compact(delta),selected=chosen)

def describe_predictions(y,p,species):
    by={}
    for name,mask in [('cat',species==1),('dog',species==0)]:
        by[name]={'n':int(mask.sum()),**metrics(y[mask],p[mask])}
    quant=np.quantile(p,[.1,.9])
    return dict(species=by,errors={
        'slowInLowestBand':int(((p<=quant[0])&(y==1)).sum()),'lowestBand':int((p<=quant[0]).sum()),
        'fastInHighestBand':int(((p>=quant[1])&(y==0)).sum()),'highestBand':int((p>=quant[1]).sum()),
        'thresholds':[compact(i) for i in quant]},
        calibration=[dict(n=int(m.sum()),pred=compact(p[m].mean()),actual=compact(y[m].mean()))
        for m in [np.minimum((p*10).astype(int),9)==i for i in range(10)] if m.any()])

def replay(y,p,groups,cat):
    # One fixed slot allocation per method. Cluster intervals condition on this allocation.
    rng=np.random.default_rng(SEED)
    n=len(y)
    k=max(1,int(n*RULE['slots']))
    views=rng.poisson(6,n)
    gap=rng.integers(1,101,n)/100
    tie=rng.random(n)
    E=1-(pd.Series(views).rank(method='average').to_numpy()-1)/(n-1)
    joint=.60*p+.25*E+.15*gap
    scores={'random':rng.random(n),'exposure':E,'risk':p,'combined':joint,'noRisk':.25*E+.15*gap,
            'unguarded':joint,'noRiskUnguarded':.25*E+.15*gap}
    priority=np.lexsort((tie,views))
    chosen={}
    for name,s in scores.items():
        ranked=np.lexsort((tie,views,-s))
        taken=np.zeros(n,dtype=bool)
        a=b=0
        for pos in range(1,k+1):
            if pos%RULE['guardInterval']==0 and name in ('combined','noRisk'):
                while taken[priority[b]]: b+=1
                taken[priority[b]]=True
            else:
                while taken[ranked[a]]: a+=1
                taken[ranked[a]]=True
        assert taken.sum()==k
        chosen[name]=taken
    # Paired, rescuer-level bootstrap: same draws across methods.
    codes=np.unique(groups,return_inverse=True)[1].reshape(-1)
    count=int(codes.max()+1)
    sums=[]
    for take in chosen.values():
        for mask in [np.ones(n,bool),cat==1,cat==0]:
            for arr in [take*mask*y,take*mask,y*mask]:
                sums.append(np.bincount(codes,weights=arr,minlength=count))
    agg=np.stack(sums,axis=1)
    reps=[]
    for batch in range(0,RULE['replayBootstrap'],100):
        draws=rng.integers(0,count,(100,count))
        weights=np.stack([np.bincount(d,minlength=count) for d in draws])
        reps.append(weights@agg)
    counts=np.vstack([agg.sum(axis=0),*reps]).reshape(-1,len(chosen),3,3)
    def ci(x):
        return [compact(x[0]),*[compact(v) for v in np.nanquantile(x[1:],[.025,.975])]]
    def ratio(num,den):
        return np.divide(num,den,out=np.full_like(num,np.nan),where=den>0)
    share=ratio(counts[:,:,:,0],counts[:,:,:,1])
    cover=ratio(counts[:,:,:,0],counts[:,:,:,2])
    rows={}
    for i,name in enumerate(chosen):
        rows[name]=dict(share=ci(share[:,i,0]),coverage=ci(cover[:,i,0]),catCoverage=ci(cover[:,i,1]),
                        dogCoverage=ci(cover[:,i,2]),speciesDifference=ci(cover[:,i,1]-cover[:,i,2]))
    changes={}
    for name in ['exposure','noRisk','unguarded']:
        changes[name]=ci(share[:,list(chosen).index('combined'),0]-share[:,list(chosen).index(name),0])
    return dict(pool=n,slots=k,methods=rows,combinedShareDelta=changes)


def pack_tree(tree):
    if 'leaf_value' in tree: return float(tree['leaf_value'])
    assert tree['decision_type']=='<='
    return [tree['split_feature'],float(tree['threshold']),pack_tree(tree['left_child']),pack_tree(tree['right_child'])]

def export_model(name,model,ab,enable):
    payload=dict(kind=name,calibration=ab,cuts=CUTS,rankEnabled=bool(enable),intercept=0.,coef=[],trees=[])
    if name=='logistic':
        payload.update(intercept=float(model.intercept_[0]),coef=model.coef_[0].tolist())
    else:
        payload['trees']=[pack_tree(t['tree_structure']) for t in model.dump_model()['tree_info']]
    core=json.dumps(payload,sort_keys=True).encode()
    payload['version']='pr-'+name+'-'+hashlib.sha256(core).hexdigest()[:10]
    return payload

def plot_calibration(report,out):
    fig,ax=plt.subplots(figsize=(6.3,4.6),dpi=155,layout='constrained',facecolor='#fffdf7')
    ax.set_facecolor('#fffdf7')
    ax.plot([0,1],[0,1],'--',color='#87928b',lw=1,label='Perfect calibration')
    for name,color in [('development','#206349'),('holdout','#b34f2a')]:
        if name not in report:continue
        bins=report[name]['diagnostics']['calibration']
        ax.plot([b['pred'] for b in bins],[b['actual'] for b in bins],'o-',label='Development · OOF' if name=='development' else 'Rescuer holdout',color=color)
    ax.set(xlabel='Mean predicted probability',ylabel='Observed share of long waits',xlim=(0,1),ylim=(0,1))
    ax.set_title('PawRelay  /  Calibration by 10-point bin',loc='left',fontweight='bold',pad=15)
    ax.legend(loc='lower right',frameon=False)
    ax.spines[['top','right']].set_visible(False)
    fig.savefig(out/'report'/'calibration.png')
    plt.close(fig)

def run(out,samples,final=False,expected=None):
    out=Path(out)
    reportdir=out/'report'
    if (reportdir/'final.json').exists():
        raise RuntimeError('Sealed result already exists. For independent reproduction use a fresh output directory.')
    X,Y,G,audit=load_data(discover())
    train,test=split(G)
    x,y,g=X[train],Y[train],G[train]
    print('Input audit:',audit)
    print('Development:',describe(y,g),'held rows:',len(test),'group overlap:',0,flush=True)
    selected,raw,preds,dev=evaluate_development(x,y,g)
    dev.update(sample=describe(y,g),diagnostics=describe_predictions(y,preds[selected],x[:,0]),
               replay=replay(y,preds[selected],g,x[:,0]))
    # Conservative decision, fixed before inspecting holdout results.
    enable=all(dev['replay']['combinedShareDelta'][k][1]>0 for k in ['exposure','noRisk'])
    model=fit(selected,x,y)
    ab=sigmoid_fit(raw[selected],y)
    package=export_model(selected,model,ab,enable)
    version=package['version']
    freeze=dict(version=version,sourceSHA256=audit['sourceSHA256'],rule=RULE,rankEnabled=bool(enable))
    if expected and json.loads(Path(expected).read_text())!=freeze:
        raise RuntimeError('Frozen recipe or model changed. Not evaluating the holdout.')
    print('OOF:',dev['models'],'\nFrozen:',version, 'rankEnabled:',enable,flush=True)
    env={'python':platform.python_version(),'numpy':np.__version__,'sklearn':sklearn.__version__,
         'lightgbm':lgb.__version__,'pandas':pd.__version__}
    report=dict(audit=audit,environment=env,overlap=0,freeze=freeze,development=dev)
    save(reportdir/'freeze.json',freeze)
    save(reportdir/'development.json',report)
    gold=calibrated(raw_scores(selected,model,np.array([to_x(s['pet']) for s in samples])),ab)
    save(out/'export'/'model.json',package)
    save(out/'export'/'golden.json',[dict(s,riskP=float(val),modelVersion=version) for s,val in zip(samples,gold)])
    if final:
        xt,yt,gt=X[test],Y[test],G[test]
        prob=calibrated(raw_scores(selected,model,xt),ab)
        baseline=np.full(len(yt),y.mean())
        report['holdout']=dict(sample=describe(yt,gt),constant=metrics(yt,baseline),model=metrics(yt,prob),
            diagnostics=describe_predictions(yt,prob,xt[:,0]),replay=replay(yt,prob,gt,xt[:,0]))
        save(reportdir/'final.json',report)
        print('Sealed holdout:',report['holdout']['sample'],report['holdout']['model'])
    plot_calibration(report,out)
    return report

if __name__=='__main__':
    import argparse
    ap=argparse.ArgumentParser(description='Run grouped development. Only --final unlocks the frozen holdout.')
    ap.add_argument('--out',type=Path,default=Path('run'))
    ap.add_argument('--final',action='store_true')
    ap.add_argument('--freeze',type=Path)
    args=ap.parse_args()
    if args.final and not args.freeze: ap.error('--final requires --freeze PATH to a development freeze.json')
    samples=json.loads((Path(__file__).parent/'tests'/'inputs.json').read_text())
    run(args.out,samples,args.final,args.freeze)

