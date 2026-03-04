# 프로젝트 태스크 리스트 (Single Source of Truth)

*(이 문서는 프로젝트의 유일한 진척도 진실 기반(Source of Truth)으로 관리됩니다)*

## Phase 1. 전체 개발 환경 및 기초 공사
- [ ] Next.js 리액트 프로젝트 초기화 (pnpm, TypeScript, TailwindCSS)
- [ ] 다국어(i18n) 설정: `ko.json` 파일 생성 및 기본 키 세팅
- [ ] Micro TDD 환경 세팅 (Jest 또는 Vitest 구성)
- [ ] Linter & Prettier 룰 적용 (코드 일관성)

## Phase 2. MVP 1 - 최소 기능 핵심 아키텍처 (파일 업로드)
- [ ] (Red) API: 파일 업로드 검증 실패/성공 테스트 작성
- [ ] (Green) API: 파일 업로드 라우트 및 스토리지 연동 최소 구현
- [ ] (Refactor) API: 도메인 로직과 라우터 책임 분리
- [ ] (Red) UI: 업로드 컴포넌트 렌더링 및 `ko.json` 바인딩 테스트
- [ ] (Green) UI: 파일 업로드 UI 마크업 작성 (`UI.md` 참조)
- [ ] (Refactor) UI: 상태 관리(isLoading, isError 등)와 뷰 완전 분리 로직 리팩터링
- [ ] 한국어 커밋: "feat: 파일 업로드 API 및 UI 기초 구현"

## Phase 3. MVP 2 - 접근성 검사 및 리더 Mock 연동
- [ ] (Red) 검사 로직 및 결과 파싱 함수 유닛 테스트
- [ ] (Green) Mock 데이터를 반환하는 접근성 검사 및 OCR 서비스 뼈대 작성
- [ ] (Refactor) Mock 및 실제 API 추상화 인터페이스 구성

## 기타(DoD 체크 항목)
- [ ] 불필요한 테스트용 코드, 안 쓰이는 `ko.json` 키 제거 후 커밋 확인