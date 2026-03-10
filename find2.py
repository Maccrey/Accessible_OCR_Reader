with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

idx = content.find('cleanNbsp')
if idx >= 0:
    print('Found at:', idx)
    print(repr(content[idx-5:idx+500]))
else:
    print('cleanNbsp NOT FOUND')
    # 주변 내용 확인
    idx2 = content.find('nbsp')
    print('nbsp at:', idx2)
    if idx2 >= 0:
        print(repr(content[idx2-50:idx2+200]))
