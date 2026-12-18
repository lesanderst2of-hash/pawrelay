# Rehearse before a hosted run

This check needs no platform credentials. It uses the executed project notebook, an authorized local input and a separate development-only notebook. No notebook is uploaded by these tools.

## First, isolate the rehearsal

Use the [reference environment](../../ml/README.md) with Python 3.12 for kernel runs. From the project root, set PAW_CSV to the authorized Adoption Prediction training file. The rehearsal uses an empty temporary home and a temporary relative train/train.csv link to the verified file. It sets no PAW variables in the kernel. This checks a fallback location without emulating the hosted Linux image. The original notebook replay forces development mode explicitly.

```sh
python -B ops/reproduce/check.py
python -B ops/reproduce/replay.py
python -B ops/reproduce/replay.py --rehearsal
python -B ops/reproduce/prepare.py local-run/Dev-only.ipynb
```

Create local-run first if absent. The last command requires a new filename. Keep the development copy outside the submission. The training code in the first five code cells is unchanged. The sixth checks the exact input digest before training. The seventh checks the outputs. No external downloads, API or paid accelerator are needed for this procedure.

## Only after approval to use the hosted platform

1. Start a fresh private CPU session with networking off. Attach only the authorized competition input containing the Adoption Prediction training table. Do not attach personal datasets. Import only the empty-output development notebook. If the expected file is absent or there are multiple candidate tables, inspect the input mount before running. No third-party CSV is needed.
2. Run all seven code cells once. Look for the four-artifact match and the calibration chart. Save the executed notebook with its outputs and the pawrelay-dev-check directory privately. It should contain only report/ and export/. Do not attach the rehearsal or these downloaded outputs to a public writeup.
3. On the development computer, check the downloaded pair. Quote paths containing spaces. Use the directory that directly contains report and export. The checker reads files only. It never executes the downloaded notebook or contacts Kaggle.

```sh
python3 -B ops/reproduce/verify_download.py "/path/to/executed.ipynb" "/path/to/pawrelay-dev-check"
```

Exit 0 means all four JSON files match the reference bytes, the code and narrative match, and the downloaded chart matches the rendered notebook image. Exit 2 requests manual review of formatting or version-only differences. Exit 1 means stop and investigate. No status establishes where the notebook ran. Check the platform's run record, version and visibility separately.

If a version changes, compare package versions and the altered filenames. Do not silently replace the reference, install unapproved dependencies, change the split or iterate on the holdout. A numeric change anywhere in the model, golden predictions, freeze or reports is a drift. A chart is compared within each run, not across rendering platforms. This is an artifact check, not an attestation of every rendered table.

4. After development parity, explicit authorization and rights checks, use a separate clean session for the original [submission notebook](../../ml/pawrelay.ipynb). Its default execution includes the held-out evaluation. Use the same verified competition input and package environment. Never use this run for tuning. On a version or artifact mismatch, stop. Download the executed notebook and pawrelay-run directory. Check them separately.

```sh
python3 -B ops/reproduce/verify_download.py --submission "/path/to/pawrelay.ipynb" "/path/to/pawrelay-run"
```

This mode also checks final.json against the sealed reference. It does not run training. If publication is authorized, verify that the public Notebook is the correct version with all seven executed cells, outputs and chart, and that it works without a logged-in viewer. The [submission requirements](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview) also require a working fresh-input link, media, writeup and a source repository for code outside the notebook. Never attach the local project folder, user data or private credentials.

On macOS, `python3 -B ops/reproduce/private_kit.py` creates a separate private folder under local-run with an empty-output development rehearsal, two empty inboxes and local verification launchers. Keep the folder in that location. It is deliberately excluded from the submission materials.
