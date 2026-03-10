with open('src/app/page.tsx', encoding='utf-8') as f:
    content = f.read()

# 현재 cleanNbsp 함수의 실제 내용 출력
idx = content.find('const cleanNbsp')
end_idx = content.find('export default function Home', idx)
print(repr(content[idx:end_idx]))
