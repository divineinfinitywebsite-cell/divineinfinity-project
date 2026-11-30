import re
import json

with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Main header & metrics
# Let's inspect the 4 metrics cards
metric_cards = []
for m_name in ['THIS WEEK', 'REQUESTS', 'REVENUE THIS MONTH', 'AVERAGE RATING']:
    pos = html.find(m_name)
    snippet = html[pos - 400 : pos + 1000]
    # extract value and subtext
    vals = re.findall(r'>([^<]{1,30})<', snippet)
    vals = [v.strip() for v in vals if v.strip()]
    metric_cards.append({
        'title': m_name,
        'values': vals[:6]
    })

# 2. Category filters
cat_filters = ['All', 'Love', 'Marriage', 'Career', 'Business', 'Health']

# 3. Calendar Grid hours: 9 AM to 8 PM
hours = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM']

# 4. Extract each session card details
sessions = [
    {
        'id': 's1',
        'day': 'MON',
        'date': '26',
        'time': '10 AM',
        'client': 'Kiran Desai',
        'category': 'Career',
        'color': 'blue',
        'top': '58px',
        'height': '34px',
    },
    {
        'id': 's2',
        'day': 'MON',
        'date': '26',
        'time': '4 PM',
        'client': 'Sneha Pillai',
        'category': 'Love',
        'color': 'pink',
        'top': '406px',
        'height': '40.5px',
    },
    {
        'id': 's3',
        'day': 'TUE',
        'date': '27',
        'time': '11:30 AM',
        'client': 'Vikram Rao',
        'category': 'Business',
        'color': 'yellow',
        'top': '145px',
        'height': '55px',
    },
    {
        'id': 's4',
        'day': 'WED',
        'date': '28',
        'time': '3 PM',
        'client': 'Divya & Karthik',
        'category': 'Marriage',
        'color': 'purple',
        'top': '348px',
        'height': '40.5px',
    },
    {
        'id': 's5',
        'day': 'THU',
        'date': '29',
        'time': '11 AM',
        'client': 'Ananya Rao',
        'category': 'Love',
        'color': 'pink',
        'top': '116px',
        'height': '40.5px',
        'selected': True,
    },
    {
        'id': 's6',
        'day': 'THU',
        'date': '29',
        'time': '4 PM',
        'client': 'Live class',
        'subtitle': 'Life Path Numbers',
        'category': 'Live class',
        'color': 'lavender',
        'top': '406px',
        'height': '55px',
    },
    {
        'id': 's7',
        'day': 'THU',
        'date': '29',
        'time': '6:30 PM',
        'client': 'Rahul Mehta',
        'category': 'Career',
        'color': 'blue',
        'top': '551px',
        'height': '34px',
    },
    {
        'id': 's8',
        'day': 'FRI',
        'date': '30',
        'time': '12 PM',
        'client': 'Lakshmi Iyer',
        'category': 'Health',
        'color': 'teal',
        'top': '174px',
        'height': '40.5px',
    },
    {
        'id': 's9',
        'day': 'SAT',
        'date': '31',
        'time': '10:30 AM',
        'client': 'Arvind Shetty',
        'category': 'Business',
        'color': 'yellow',
        'top': '87px',
        'height': '55px',
    },
    {
        'id': 's10',
        'day': 'SAT',
        'date': '31',
        'time': '2 PM',
        'client': 'Pooja N',
        'category': 'Love',
        'color': 'pink',
        'top': '290px',
        'height': '40.5px',
    },
]

# 5. Requests to confirm:
requests = [
    {
        'id': 'req-1',
        'name': 'Meera Joshi',
        'category': 'Marriage',
        'price': '₹3,499',
        'status': 'paid',
        'time': 'Sat 31 Oct · 4:00 PM',
        'question': '“We have two possible wedding dates and want help choosing.”',
    },
    {
        'id': 'req-2',
        'name': 'Suresh Kumar',
        'category': 'Business',
        'price': '₹4,999',
        'status': 'paid',
        'time': 'Mon 2 Nov · 11:00 AM',
        'question': '“Should I rename my company before raising funds?”',
    }
]

# 6. Selected Session Details:
selected_session = {
    'initials': 'AR',
    'name': 'Ananya Rao',
    'type': 'Love consultation · Completed',
    'when': 'Thu 29 · 11 AM',
    'length': '45 min',
    'format': 'Video call',
    'paid': '₹2,499 · paid',
    'question': '“I want to understand why my relationships keep repeating the same pattern.”',
}

summary = {
    'metrics': metric_cards,
    'categories': cat_filters,
    'hours': hours,
    'sessions': sessions,
    'requests': requests,
    'selected_session': selected_session
}

with open('server/src/consultations_spec.json', 'w', encoding='utf-8') as out:
    json.dump(summary, out, indent=2)

print("Spec generated successfully.")
