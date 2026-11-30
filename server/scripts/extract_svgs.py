import re

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Find all SVG tags in main_content
svgs = re.findall(r'<svg[^>]*>.*?</svg>', html, re.DOTALL)
print(f'Total SVGs found: {len(svgs)}')

# Save distinct SVGs to a file
with open('server/src/svgs_extracted.html', 'w', encoding='utf-8') as out:
    for i, s in enumerate(svgs):
        out.write(f"<!-- SVG {i} -->\n{s}\n\n")

print("SVGs extracted successfully.")
