with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

start_comment = '/** PDF'
end_marker = '.trim();'

idx_start = content.find(start_comment)
idx_end = content.find(end_marker, idx_start) + len(end_marker)

new_func = ('/** PDF \ud14d\uc2a4\ud2b8\uc5d0\uc11c &nbsp;\u00b7\u25a1 \ub4f1 \ubd88\ud544\uc694\ud55c \ud2b9\uc218\ubb38\uc790 \ubc0f \uc5f0\uc18d \uacf5\ubc31\uc744 \uc815\ub9ac\ud55c\ub2e4 */\n'
            'const cleanNbsp = (text: string): string =>\n'
            '  text\n'
            '    .replace(/&amp;nbsp;/g, \' \')\n'
            '    .replace(/&nbsp;/g, \' \')\n'
            '    .replace(/\\u00a0/g, \' \')\n'
            '    .replace(/[\\u25a0-\\u25ff]/g, \' \')\n'
            '    .replace(/\\ufffd/g, \' \')\n'
            '    .replace(/[\\u0000-\\u001f\\u007f]/g, \' \')\n'
            '    .replace(/ {2,}/g, \' \')\n'
            '    .trim();')

result = content[:idx_start] + new_func + content[idx_end:]

with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
    f.write(result)

print('Done!')
# 검증
with open('src/app/page.tsx', encoding='utf-8') as f:
    check = f.read()
idx2 = check.find('const cleanNbsp')
idx2_end = check.find('.trim();', idx2) + 8
print(check[idx2:idx2_end])
