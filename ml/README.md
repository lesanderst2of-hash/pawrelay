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

## Clean development rehearsal

The executed submission file remains [pawrelay.ipynb](pawrelay.ipynb). Its default run includes the sealed evaluation. For troubleshooting, use the separate rehearsal below. Never tune a model against the holdout.

From the project root, using Python 3.12 and the reference environment above, run these commands with an authorized local CSV.

```sh
python -B ops/reproduce/check.py
python -B ops/reproduce/prepare.py PawRelay-dev-check.ipynb
python -B ops/reproduce/replay.py --csv "$PAW_CSV"
python -B ops/reproduce/replay.py --rehearsal --csv "$PAW_CSV"
```

The first command needs only the standard library. The second creates a new file and refuses to overwrite an existing one. The other commands each start a new local Python kernel using IPC on a Unix-like system. They clear stored outputs and run all seven code cells in a temporary directory. The regular replay forces PAW_FINAL=0. The rehearsal version calls the development path directly. Both compare SHA-256 for the frozen recipe, development report, exported model and 20 reference predictions. The chart is checked for presence only. Temporary outputs are discarded. The JSON receipt contains no rows or private machine paths.

For a Kaggle rehearsal after publication and assistance rules are cleared, use the empty-output **PawRelay-dev-check.ipynb** in a new private CPU session with internet off. Attach only the authorized competition input. Run all cells once. Look for the four-artifact match in the last code cell and confirm there is no final.json in pawrelay-dev-check/report. This development copy is for diagnosis only. Keep it separate from the original executed submission notebook. If the source or outputs differ, record the printed package versions and the differing filenames. Check the mounted input, Python and native libraries before drawing conclusions. Do not overwrite the sealed files or silently accept a changed model. Local checks cannot establish the hosted kernel result.
