import re
import json

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Inspect grid container style
cal_pos = text.find('26 Oct')
cal_snippet = text[cal_pos - 1000 : cal_pos + 4000]

with open('server/src/cal_snippet.txt', 'w', encoding='utf-8') as f:
    f.write(cal_snippet)

# 2. Inspect session blocks
names = ['Kiran Desai', 'Vikram Rao', 'Divya & Karthik', 'Ananya Rao', 'Live class', 'Rahul Mehta', 'Lakshmi Iyer', 'Arvind Shetty', 'Pooja N', 'DAY OFF']

sessions_info = {}
for name in names:
    pos = text.find(name)
    if pos != -1:
        snippet = text[max(0, pos - 600) : min(len(text), pos + 400)]
        styles = re.findall(r'style="([^"]+)"', snippet)
        key_styles = []
        for s in styles:
            items = [item.strip() for item in s.split(';') if any(k in item for k in ['top', 'left', 'right', 'bottom', 'width', 'height', 'background-color', 'border', 'color', 'position', 'grid', 'flex', 'z-index'])]
            if items:
                key_styles.append('; '.join(items))
        sessions_info[name] = key_styles

with open('server/src/sessions_info.json', 'w', encoding='utf-8') as f:
    json.dump(sessions_info, f, indent=2)

# 3. Inspect Requests to confirm and Selected session
req_pos = text.find('Requests to confirm')
sel_pos = text.find('SELECTED SESSION')

with open('server/src/req_snippet.txt', 'w', encoding='utf-8') as f:
    f.write(text[req_pos - 200 : sel_pos + 3000])

print("Inspection files written successfully.")
