with open("frontend/js/app.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    if line.startswith("<<<<<<< HEAD"):
        continue
    if line.startswith("======="):
        skip = True
        continue
    if line.startswith(">>>>>>>"):
        continue
    if skip and line.strip() == "`);":
        skip = False
        continue
    if not skip:
        new_lines.append(line)

with open("frontend/js/app.js", "w", encoding="utf-8") as f:
    f.writelines(new_lines)
