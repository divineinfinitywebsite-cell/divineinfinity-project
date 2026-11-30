import re

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Find the 7 days columns
days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
for day in days:
    pos = text.find(f">{day}<")
    if pos == -1:
        pos = text.find(day)
    print(f"=== Day: {day} at pos {pos} ===")
    snippet = text[pos : pos + 1200]
    # find child sessions
    for name in ['Kiran Desai', 'Sneha Pillai', 'Vikram Rao', 'Divya & Karthik', 'Ananya Rao', 'Live class', 'Rahul Mehta', 'Lakshmi Iyer', 'Arvind Shetty', 'Pooja N', 'DAY OFF']:
        if name in snippet:
            print(f"  Found session: {name}")

# Let's inspect the entire column structure
col_start = text.find('MON')
col_section = text[col_start - 300 : col_start + 15000]

with open('server/src/col_section.txt', 'w', encoding='utf-8') as out:
    out.write(col_section)

print("Column section extracted.")
