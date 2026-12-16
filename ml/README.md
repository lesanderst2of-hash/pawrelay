# Reproduce PawRelay

Open [pawrelay.ipynb](pawrelay.ipynb) with the authorized [Kaggle AI Fur Good input](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). It contains its own training and test inputs. The attached execution was performed on the local Mac, using a new Python kernel, not on the competition service. The original data is excluded from this project.

The local training environment uses Python 3.12.16, pinned packages in requirements.txt and OpenMP for LightGBM. On this Mac the process can resolve libomp from scikit-learn's bundled library via DYLD_FALLBACK_LIBRARY_PATH. This changes no global setting. For an independent reproduction in a fresh output directory run these commands from the project root. The reference experiment already has a sealed evaluation, so use development-only runs for new ideas.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r ml/requirements.txt
export PAW_CSV="$HOME/Downloads/train.csv"
export DYLD_FALLBACK_LIBRARY_PATH="$PWD/.venv/lib/python3.12/site-packages/sklearn/.dylibs"
python ml/train.py --out local-run/dev
node --test tests/ml.test.ts
```

Independent full reproduction with the same software and data can use `python ml/train.py --final --freeze ml/report/freeze.json --out local-run/reproduction`. Repeatedly tuning against the sealed result would invalidate the holdout. The notebook expects an empty output location, accepts PAW_OUT and PAW_FREEZE, and runs development only when PAW_FINAL=0. Rebuilding the notebook via make_notebook.py produces the source without execution outputs. Keep the supplied executed notebook as evidence.

[Feature mapping](feature-map.md) · [Frozen protocol](report/freeze.json) · [Fold metrics](report/development.json) · [Independent evaluation](report/final.json) · [Calibration plot](report/calibration.png).

The exported model stores a sigmoid and either tree nodes or a coefficient vector. Golden inputs are synthetic. Browser scoring is entirely local. No uploaded photo, funding figure or exposure count enters the trained model. Withheld rescuers cannot validate current adoption behavior or donation conversion. Cat and dog metrics, tied score bands and the opportunity cost of the low-view guard are reported alongside the overall results.
