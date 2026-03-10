with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

# cleanNbsp 함수의 시작/끝 인덱스 찾기
start_comment = '/** PDF'
end_marker = '.trim();'

idx_start = content.find(start_comment)
idx_end = content.find(end_marker, idx_start) + len(end_marker)

# 현재 함수 내용 확인
print('Current function:')
print(content[idx_start:idx_end])
print()
print('---')
print(repr(content[idx_start:idx_end]))
