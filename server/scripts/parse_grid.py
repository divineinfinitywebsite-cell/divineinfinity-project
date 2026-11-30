import re
import json

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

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

positions = {}
for name in names:
    pos = text.find(name)
    if pos != -1:
        a_pos = text.rfind('<a ', 0, pos)
        div_pos = text.rfind('<div ', 0, pos)
        tag_start = max(a_pos, div_pos)
        tag_str = text[tag_start : text.find('>', tag_start)]
        
        top_match = re.search(r'top:\s*([^;]+)', tag_str)
        left_match = re.search(r'left:\s*([^;]+)', tag_str)
        bg_match = re.search(r'background-color:\s*([^;]+)', tag_str)
        border_match = re.search(r'border(?:-color)?:\s*([^;]+)', tag_str)
        h_match = re.search(r'height:\s*([^;]+)', tag_str)

        positions[name] = {
            'top': top_match.group(1) if top_match else 'none',
            'left': left_match.group(1) if left_match else 'none',
            'height': h_match.group(1) if h_match else 'none',
            'bg': bg_match.group(1) if bg_match else 'none',
        }

# Also inspect the calendar grid container (width, height, column headers, etc.)
cal_grid_pos = text.find('9 AM')
snippet_grid = text[cal_grid_pos - 800 : cal_grid_pos + 400]
grid_style_m = re.findall(r'style="([^"]+)"', snippet_grid)

# Also inspect the current time red dot / line
red_line_pos = text.find('border-top-color: rgb(255, 107, 107)')
if red_line_pos == -1:
    red_line_pos = text.find('255, 107, 107')
red_snippet = text[max(0, red_line_pos - 200) : red_line_pos + 400] if red_line_pos != -1 else 'none'

with open('server/src/calendar_layout.json', 'w', encoding='utf-8') as out:
    json.dump({
        'positions': positions,
        'red_snippet': red_snippet
    }, out, indent=2)

print("Calendar layout saved:", json.dumps(positions, indent=2))
