with open('src/components/PDFViewer.tsx', encoding='utf-8') as f:
    content = f.read()

# 84번 줄: const str = item.str.trim();
# 박스 문자와 특수문자를 이 단계에서 제거
old = 'const str = item.str.trim();'
new = ('const str = item.str\n'
       '                        .replace(/[\\u25a0-\\u25ff]/g, \' \')\n'
       '                        .replace(/\\u00a0/g, \' \')\n'
       '                        .replace(/\\ufffd/g, \' \')\n'
       '                        .replace(/ {2,}/g, \' \')\n'
       '                        .trim();')

if old in content:
    content = content.replace(old, new, 1)
    print('PDFViewer str clean OK')
else:
    print('NOT FOUND:', repr(old))

with open('src/components/PDFViewer.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
