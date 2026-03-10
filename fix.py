with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

# 1. cleanNbsp 함수 확장: □ 및 각종 박스/특수문자 포함
old_clean = """/** PDF 텍스트에서 &nbsp; (HTML 엔티티 리터럴 + 유니코드  ) 및 연속 공백을 정리한다 */
const cleanNbsp = (text: string): string =>
  text
    .replace(/&amp;nbsp;/g, ' ')   // HTML 이중 인코딩 (&amp;nbsp;)
    .replace(/&nbsp;/g, ' ')      // HTML 엔티티 리터럴 (&nbsp;)
    .replace(/\\u00a0/g, ' ')     // 유니코드 non-breaking space
    .replace(/ {2,}/g, ' ')      // 연속 공백 정리
    .trim();"""

new_clean = """/** PDF 텍스트에서 &nbsp;, □ 등 불필요한 특수문자 및 연속 공백을 정리한다 */
const cleanNbsp = (text: string): string =>
  text
    .replace(/&amp;nbsp;/g, ' ')  // HTML 이중 인코딩 (&amp;nbsp;)
    .replace(/&nbsp;/g, ' ')     // HTML 엔티티 리터럴 (&nbsp;)
    .replace(/\\u00a0/g, ' ')    // 유니코드 non-breaking space (U+00A0)
    .replace(/[\\u25a0-\\u25ff]/g, ' ')  // □■▢▣ 등 박스/도형 기호 전체 제거
    .replace(/[\\ufffd\\u0000-\\u001f\\u007f]/g, ' ')  // 대체문자·제어문자 제거
    .replace(/ {2,}/g, ' ')     // 연속 공백 정리
    .trim();"""

if old_clean in content:
    content = content.replace(old_clean, new_clean, 1)
    print('cleanNbsp 확장 OK')
else:
    print('cleanNbsp NOT FOUND - searching...')
    idx = content.find('const cleanNbsp')
    if idx >= 0:
        print(repr(content[idx:idx+400]))
    else:
        print('cleanNbsp function not found at all')

# 2. 그리드에 items-stretch 추가
old_grid = 'grid grid-cols-1 lg:grid-cols-2 gap-8 flex-grow'
new_grid = 'grid grid-cols-1 lg:grid-cols-2 gap-8 flex-grow items-stretch'
if old_grid in content:
    content = content.replace(old_grid, new_grid, 1)
    print('grid items-stretch OK')
else:
    print('grid NOT FOUND')

# 3. 오른쪽 컬럼 h-[500px] gap-0 -> h-full gap-0
old_right = 'flex flex-col h-[500px] gap-0'
new_right = 'flex flex-col h-full gap-0'
if old_right in content:
    content = content.replace(old_right, new_right, 1)
    print('right column h-full OK')
else:
    print('right column NOT FOUND, searching...')
    idx = content.find('flex flex-col h-[')
    if idx >= 0:
        print(repr(content[idx:idx+60]))

# 4. Accessibility Report 246px -> 1/2
old_acc = 'h-[246px] min-h-0 overflow-hidden mb-2'
new_acc = 'h-1/2 min-h-0 overflow-hidden pb-1'
if old_acc in content:
    content = content.replace(old_acc, new_acc, 1)
    print('accessibility h-1/2 OK')
else:
    print('accessibility NOT FOUND')

# 5. 자막창 246px -> 1/2
old_sub = 'h-[246px] min-h-0 bg-zinc-900/90'
new_sub = 'h-1/2 min-h-0 bg-zinc-900/90'
if old_sub in content:
    content = content.replace(old_sub, new_sub, 1)
    print('subtitle h-1/2 OK')
else:
    print('subtitle NOT FOUND')

with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done writing.')
