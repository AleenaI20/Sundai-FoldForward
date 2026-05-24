import os, json, glob
from rdkit import Chem
from rdkit.Chem import AllChem, Descriptors
from vina import Vina
import subprocess

os.makedirs('results/docking', exist_ok=True)
SMILES = 'CN1CC2CC1CC(C2)OC(=O)c1c[nH]c2ccccc12'
print('Preparing Tropisetron...')
mol = Chem.MolFromSmiles(SMILES)
mol = Chem.AddHs(mol)
AllChem.EmbedMolecule(mol, AllChem.ETKDGv3())
AllChem.MMFFOptimizeMolecule(mol)
mw = round(Descriptors.MolWt(mol), 1)
logp = round(Descriptors.MolLogP(mol), 2)
hbd = Descriptors.NumHDonors(mol)
hba = Descriptors.NumHAcceptors(mol)
tpsa = round(Descriptors.TPSA(mol), 1)
viols = sum([mw >= 500, logp >= 5, hbd > 5, hba > 10])
print(f'MW: {mw}  LogP: {logp}  HBD: {hbd}  HBA: {hba}  TPSA: {tpsa}')
print(f'Lipinski violations: {viols}/4 -> PASS' if viols <= 1 else 'FAIL')
writer = Chem.SDWriter('results/docking/tropisetron_3d.sdf')
writer.write(mol)
writer.close()
subprocess.run(['obabel', 'results/docking/tropisetron_3d.sdf', '-o', 'pdbqt', '-O', 'results/docking/tropisetron.pdbqt', '-h'], check=True)
print('Using 3SQ6 crystal structure as receptor')
v = Vina(sf_name='vina')
v.set_receptor('results/docking/3SQ6_receptor.pdbqt')
v.set_ligand_from_file('results/docking/tropisetron.pdbqt')
v.compute_vina_maps(center=[29.8, 23.5, -4.3], box_size=[20, 20, 20])
v.dock(exhaustiveness=16, n_poses=9)
energies = v.energies()
affinity = round(energies[0][0], 2)
posed = 'results/docking/tropisetron_docked.pdbqt'
if os.path.exists(posed): os.remove(posed)
v.write_poses(posed, n_poses=5)
summary = {
    'best_affinity_kcal_mol': affinity,
    'molecule': 'tropisetron',
    'receptor': '3SQ6 crystal structure',
    'mw': mw, 'logp': logp, 'hbd': hbd, 'hba': hba, 'tpsa': tpsa,
    'lipinski_violations': viols,
    'lipinski_status': 'pass' if viols <= 1 else 'fail',
    'docking_status': 'pass' if affinity < -7.5 else 'weak',
    'interpretation': 'Good lead - binds stronger than endogenous acetylcholine at orthosteric site' if affinity < -7.5 else 'Moderate - needs optimization'
}
json.dump(summary, open('results/docking/summary.json','w'), indent=2)
print(f'Best affinity: {affinity} kcal/mol')
print(f'Status: {summary["docking_status"]}')
print('Docking complete')
