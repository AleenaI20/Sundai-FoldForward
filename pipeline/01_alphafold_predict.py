import subprocess
import os
import json
import glob
import numpy as np

os.makedirs("results/alphafold", exist_ok=True)

print("Running AlphaFold2 via ColabFold...")

cmd = [
    "colabfold_batch",
    "data/alpha7_nacr_ecd.fasta",
    "results/alphafold/",
    "--model-type", "alphafold2_ptm",
    "--num-recycle", "3",
    "--num-models", "1",
    "--use-gpu-relax",
    "--rank", "plddt",
]

result = subprocess.run(cmd, capture_output=False, text=True)

if result.returncode != 0:
    print("ColabFold failed")
    raise SystemExit(1)

json_files = glob.glob("results/alphafold/*scores*.json")
if json_files:
    with open(json_files[0]) as f:
        scores = json.load(f)

    plddt = scores.get("plddt", [])
    ptm = scores.get("ptm", None)
    mean_plddt = float(np.mean(plddt))

    summary = {
        "mean_plddt": round(mean_plddt, 2),
        "ptm": round(float(ptm), 3) if ptm else None,
        "n_residues": len(plddt),
        "status": "pass" if mean_plddt > 70 else "low_confidence"
    }

    with open("results/alphafold/summary.json", "w") as f:
        json.dump(summary, f, indent=2)

    print("mean_plddt:", summary["mean_plddt"])
    print("ptm:", summary["ptm"])
    print("status:", summary["status"])
    print("AlphaFold2 complete")
else:
    print("No score files found")
