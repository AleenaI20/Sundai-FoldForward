import os

ALPHA7_ECD = """>sp|P36544|ACHA7_HUMAN Alpha-7 nAChR ECD (residues 1-237)
MRCSPGGVLLLAFCCGLPGDAAEAEEDGPRPYLPQGQLVFLNLQSELQRKPAEEGSPQEV
MGVMKQIKERLPKYILKNSNNPIPDLKPIQNPVVNLNILPKIHNLFLKTDIKMEYQTEV
NGSVNLVLRGAQKQEFKLKEKLAEGKAKQRLIRLQKDGETRKKQVTQDSQAVKEFYQEN
HIFGQDSQLVLKSEIKIFKEFLAKAQQKFLQLNKIESDEQLPSIYNRHLYNRLIRGQNVL
"""

ABETA42 = """>Amyloid-beta 42 (APP 672-713)
DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA
"""

TROPISETRON_SMILES = "CN1CC2CC1CC(C2)OC(=O)c1c[nH]c2ccccc12"

os.makedirs("data", exist_ok=True)

with open("data/alpha7_nacr_ecd.fasta", "w") as f:
    f.write(ALPHA7_ECD)

with open("data/amyloid_beta42.fasta", "w") as f:
    f.write(ABETA42)

with open("data/tropisetron.smi", "w") as f:
    f.write(TROPISETRON_SMILES)

print("✓ alpha7_nacr_ecd.fasta written")
print("✓ amyloid_beta42.fasta written")
print("✓ tropisetron.smi written")
print("✓ Sequence prep complete")
