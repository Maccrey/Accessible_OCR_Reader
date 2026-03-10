import re

with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

# cleanNbsp 함수 전체를 정규표현식으로 찾아서 교체
# const cleanNbsp = ... .trim(); 블록 전체 교체
pattern = r'const cleanNbsp = \(text: string\): string =>[\s\S]*?\.trim\(\);'

new_func = r"""const cleanNbsp = (text: string): string =>
  text
    .replace(/&amp;nbsp;/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u25a0-\u25ff]/g, ' ')
    .replace(/[\ufffd\u0000-\u001f\u007f]/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();"""

result, count = re.subn(pattern, new_func, content)
print(f'Replaced {count} occurrences')

if count > 0:
    with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
        f.write(result)
    print('Done!')
else:
    # fallback: idx 기반으로 잘라내기
    idx_start = content.find('const cleanNbsp')
    idx_end = content.find('.trim();', idx_start) + len('.trim();')
    print(f'Range: {idx_start} ~ {idx_end}')
    print(repr(content[idx_start:idx_end]))
    replaced = content[:idx_start] + new_func + content[idx_end:]
    with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
        f.write(replaced)
    print('Done via index!')
