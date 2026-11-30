import html.parser
import re

with open('server/src/html-code.md', 'r', encoding='utf-8') as f:
    content = f.read()

class OutlineParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.output = []

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        style = attrs_dict.get('style', '')
        self.stack.append((tag, style))

    def handle_endtag(self, tag):
        if self.stack:
            self.stack.pop()

    def handle_data(self, data):
        text = data.strip()
        if text and len(text) > 1 and not text.startswith('data:image'):
            indent = '  ' * min(len(self.stack), 12)
            self.output.append(f"{indent}[{self.stack[-1][0] if self.stack else 'root'}] {text}")

parser = OutlineParser()
parser.feed(content)

with open('server/src/consultation-text.txt', 'w', encoding='utf-8') as out:
    out.write('\n'.join(parser.output))

print('Total text elements extracted:', len(parser.output))
print('First 60 lines:')
for line in parser.output[:60]:
    print(line)
