#!/root/nanoFold-Competition/.venv/bin/python3
import torch, esm, os, json, time
os.makedirs('results/nanofold', exist_ok=True)
print('Loading ESMFold model...')
model = esm.pretrained.esmfold_v1()
model = model.eval().cuda()
print('Model loaded on GPU')
sequences = {
    'alpha7_nacr_ecd': 'MRCSPGGVLLLAFCCGLPGDAAEAEEDGPRPYLPQGQLVFLNLQSELQRKPAEEGSPQEVMGVMKQIKERLPKYILKNSNNPIPDLKPIQNPVVNLNILPKIHNLFLKTDIKMEYQTEVNGSVNLVLRGAQKQEFKLKEKLAEGKAKQRLIRLQKDGETRKKQVTQDSQAVKEFYQENHIFGQDSQLVLKSEIKIFKEFLAKAQQKFLQLNKIESDEQLPSIYNRHLYNRLIRGQNVL',
    'amyloid_beta42': 'DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA',
}
results = {}
for name, seq in sequences.items():
    print(f'Folding {name} ({len(seq)} residues)...')
    t0 = time.time()
    with torch.no_grad():
        output = model.infer_pdb(seq)
    elapsed = round(time.time() - t0, 1)
    pdb_path = f'results/nanofold/{name}_esmfold.pdb'
    open(pdb_path, 'w').write(output)
    plddt = [float(l[60:66]) for l in output.split('\n') if l.startswith('ATOM')]
    mean_plddt = round(sum(plddt)/len(plddt), 2) if plddt else 0
    results[name] = {'mean_plddt': mean_plddt, 'time_sec': elapsed, 'status': 'pass' if mean_plddt > 70 else 'low_confidence'}
    print(f'{name} pLDDT: {mean_plddt} ({elapsed}s)')
json.dump(results, open('results/nanofold/summary.json','w'), indent=2)
print('ESMFold complete')
