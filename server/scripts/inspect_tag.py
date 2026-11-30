with open('server/src/main_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

pos = text.find('Kiran Desai')
a_pos = text.rfind('<a ', 0, pos)
div_pos = text.rfind('<div ', 0, pos)
tag_start = max(a_pos, div_pos)
tag_snippet = text[tag_start : pos + 100]

with open('server/src/kiran_tag.txt', 'w', encoding='utf-8') as out:
    out.write(tag_snippet)

print("Tag snippet written.")
