content = open("/root/alpha7_app/frontend/src/components/MoleculesView.jsx").read()
lines = content.split("\n")
# Fix line 59
for i, line in enumerate(lines):
    if "Est. affinity" in line:
        lines[i] = '    { label: "Est. affinity", value: "-10.1 kcal/mol" },'
        break
with open("/root/alpha7_app/frontend/src/components/MoleculesView.jsx", "w") as f:
    f.write("\n".join(lines))
print("Fixed!")
