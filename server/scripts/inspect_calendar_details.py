import re

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Find the section containing the calendar grid
cal_idx = html.find('26 Oct')
# Find where the calendar table/grid starts
grid_idx = html.find('9 AM')
snippet = html[cal_idx : grid_idx + 3000]

# Let's inspect the red line
red_idx = html.find('rgb(255, 107, 107)')
print('Red line found:', red_idx != -1)
if red_idx != -1:
    print('Red line snippet:', html[red_idx - 150 : red_idx + 250])

# Let's inspect Sunday DAY OFF snippet
day_off_idx = html.find('DAY OFF')
if day_off_idx != -1:
    print('DAY OFF snippet:', html[day_off_idx - 200 : day_off_idx + 200])

# Let's inspect the requests to confirm snippet
req_idx = html.find('Requests to confirm')
if req_idx != -1:
    print('Requests snippet:', html[req_idx : req_idx + 1000])
