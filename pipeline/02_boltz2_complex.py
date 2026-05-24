import os, subprocess, json, glob
os.makedirs('results/boltz2', exist_ok=True)
SMILES = 'CN1CC2CC1CC(C2)OC(=O)c1c[nH]c2ccccc12'
yaml = f'''version: 1
sequences:
  - protein:
      id: A
      sequence: MRCSPGGVLLLAFCCGLPGDAAEAEEDGPRPYLPQGQLVFLNLQSELQRKPAEEGSPQEVMGVMKQIKERLPKYILKNSNNPIPDLKPIQNPVVNLNILPKIHNLFLKTDIKMEYQTEVNGSVNLVLRGAQKQEFKLKEKLAEGKAKQRLIRLQKDGETRKKQVTQDSQAVKEFYQENHIFGQDSQLVLKSEIKIFKEFLAKAQQKFLQLNKIESDEQLPSIYNRHLYNRLIRGQNVL
  - ligand:
      id: B
      smiles: "{SMILES}"
      name: tropisetron
'''
open('results/boltz2/alpha7_tropisetron.yaml', 'w').write(yaml)
print('Boltz-2 YAML written')
cmd = ['boltz', 'predict', 'results/boltz2/alpha7_tropisetron.yaml',
       '--out_dir', 'results/boltz2/',
       '--devices', '1',
       '--accelerator', 'gpu',
       '--recycling_steps', '3',
       '--sampling_steps', '200',
       '--diffusion_samples', '5',
       '--use_msa_server',
       '--output_format', 'pdb']
print('Running Boltz-2...')
result = subprocess.run(cmd, capture_output=False, text=True)
if result.returncode != 0:
    print('Boltz-2 failed')
    raise SystemExit(1)
conf_files = glob.glob('results/boltz2/**/*confidence*.json', recursive=True)
best_score = -1
summary = {}
for cf in sorted(conf_files):
    conf = json.load(open(cf))
    iptm = conf.get('iptm', 0)
    ptm = conf.get('ptm', 0)
    composite = round(0.8*iptm + 0.2*ptm, 3)
    if composite > best_score:
        best_score = composite
        summary = {'iptm': round(iptm,3), 'ptm': round(ptm,3), 'composite': composite, 'status': 'pass' if iptm > 0.5 else 'low_confidence'}
json.dump(summary, open('results/boltz2/summary.json','w'), indent=2)
print('iptm:', summary.get('iptm'))
print('composite:', summary.get('composite'))
print('Boltz-2 complete')
