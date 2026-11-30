import re

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Let's inspect all cards in the calendar
names = [
    'Kiran Desai',
    'Sneha Pillai',
    'Vikram Rao',
    'Divya & Karthik',
    'Ananya Rao',
    'Live class',
    'Rahul Mehta',
    'Lakshmi Iyer',
    'Arvind Shetty',
    'Pooja N',
]

results = {}
for name in names:
    pos = text.find(name)
    if pos != -1:
        # find closest preceding <a or <div
        a_pos = text.rfind('<a ', 0, pos)
        div_pos = text.rfind('<div ', 0, pos)
        tag_start = max(a_pos, div_pos)
        tag_str = text[tag_start : text.find('>', tag_start)]
        
        # extract top, left, width, height, background-color, border-radius
        style_match = re.search(r'style="([^"]+)"', tag_str)
        if style_match:
            style = style_match.group(1)
            parsed = {}
            for prop in ['top', 'left', 'width', 'height', 'background-color', 'border-color', 'border-radius', 'position', 'color']:
                m = re.search(r'(?:^|;)\s*' + prop + r':\s*([^;]+)', style)
                if m:
                    parsed[prop] = m.group(1).strip()
            results[name] = parsed

with open('server/src/parsed_cards.json', 'w', encoding='utf-8') as out:
    import json
    json.dump(results, out, indent=2)

print("Parsed cards:", results)
