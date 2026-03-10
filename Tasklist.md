# 프로젝트 태스크 리스트 (Single Source of Truth)

*(이 문서는 프로젝트의 유일한 진척도 진실 기반(Source of Truth)으로 관리됩니다)*

## Phase 1. 전체 개발 환경 및 기초 공사
- [x] Next.js 리액트 프로젝트 초기화 (pnpm, TypeScript, TailwindCSS)
- [x] 다국어(i18n) 설정: `ko.json` 파일 생성 및 기본 키 세팅
- [x] Micro TDD 환경 세팅 (Jest 또는 Vitest 구성)
- [x] Linter & Prettier 룰 적용 (코드 일관성)

## Phase 2. MVP 1 - 최소 기능 핵심 아키텍처 (파일 업로드)
- [x] (Red) API: 파일 업로드 검증 실패/성공 테스트 작성
- [x] (Green) API: 파일 업로드 라우트 및 스토리지 연동 최소 구현
- [x] (Refactor) API: 도메인 로직과 라우터 책임 분리
- [x] (Red) UI: 업로드 컴포넌트 렌더링 및 `ko.json` 바인딩 테스트
- [x] (Green) UI: 파일 업로드 UI 마크업 작성 (`UI.md` 참조)
- [x] (Refactor) UI: 상태 관리(isLoading, isError 등)와 뷰 완전 분리 로직 리팩터링
- [x] 한국어 커밋: "feat: 파일 업로드 API 및 UI 기초 구현"

## Phase 4. Report & Reader UI 구현 및 연동
- [x] (Red/Green/Refactor) `AccessibilityReport.tsx` UI 컴포넌트 생성을 위한 테스트 및 구현
- [x] (Red/Green/Refactor) `Reader.tsx` UI 컴포넌트 생성을 위한 테스트 및 구현
- [x] `Upload.tsx` 에 `onUploadSuccess` 콜백 추가 및 연동 테스트
- [x] `page.tsx` 라우팅(상태 기반 화면 전환) 적용
- [x] 브라우저 렌더링 및 e2e 화면 테스트
- [x] 한국어 커밋 반영 ("feat: 접근성 검사 결과 및 리더 UI 연동 구현")

## Phase 5. Report 상세화 & 글라스모피즘 프리미엄 UI 
- [x] 데이터 모델 업데이트: `IAccessibilityIssue`에 `page`, `location` 추가 및 Mock 데이터 반영
- [x] 다국어 사전 업데이트: 위치 정보 표시용 `ko.json` 보강
- [x] (Red/Green/Refactor) `AccessibilityReport.tsx` 페이지별 오류 상세 출력 검증 단위 테스트 및 반영 
- [x] `page.tsx` 전역 백그라운드 매력적인 Dynamic Gradient 적용 및 기본 레이아웃 재편
- [x] `Upload.tsx`, `AccessibilityReport.tsx`, `Reader.tsx` CSS Glassmorphism 리팩토링 및 Hover 미세 애니메이션 추가
- [x] 테스트 실행 및 TDD 검증 통과 
- [x] 한국어 커밋 반영 ("feat: 글라스모피즘 UI 전면 개편 및 상세 접근성 리포트 정보 추가")

## Phase 6. PDF 뷰어 렌더링 영역 상호작용 (하이라이팅) 연동
- [x] `AccessibilityReport.tsx`에 `onIssueClick` 콜백 추가 및 클릭 UI 구현
- [x] `page.tsx`에 `selectedIssue` 상태 추가 및 뷰어 렌더링 영역으로 props 전달
- [x] Mock PDF 뷰어 영역 UI 업데이트: 선택된 `page`와 `location`을 하이라이팅하는 글라스모피즘 뷰어 시뮬레이션 구현
- [x] 단위 테스트 작성 (클릭 시 액션 발동 여부)
- [x] 한국어 커밋 반영 ("feat: 접근성 리포트 항목 클릭 시 PDF 뷰어 위치 하이라이트 기능 구현")

## Phase 7. 대화형 PDF 뷰어 (페이지네이션) 및 리더기 상태 동기화
- [x] `Reader.tsx`의 `isPlaying` 상태를 `page.tsx`로 끌어올리기 (상태 호이스팅)
- [x] `page.tsx`에 `currentPage` 상태 및 페이지 이동 네비게이션(좌/우 화살표, 수동 입력 폼) UI 구현
- [x] 뷰어 내 모의 PDF 콘텐츠(단락, 제목, 이미지) 및 접근성 태그 뱃지(`<h1>`, `img alt`) 렌더링
- [x] 이슈 항목 클릭 시 `currentPage` 동기화 로직 추가
- [x] 읽기 모드(`isPlaying === true`) 활성화 시 뷰어 콘텐츠 시각적 피드백(하이라이트 애니메이션) 적용
- [x] 한국어 커밋 반영 ("feat: PDF 뷰어 페이지네이션 및 리더기 동기화 구현")

## Phase 8. 실제 PDF 문건 렌더링 및 TTS 오디오 읽기 도입
- [x] `react-pdf` 패키지 설치 및 Web Worker 초기화 설정
- [x] `Upload.tsx`에서 파일 객체를 `page.tsx`로 올리도록 OnUploadSuccess 수정
- [x] `page.tsx` PDF 뷰어 영역에 `<Document>`, `<Page>`를 사용해 실제 PDF 페이지 렌더링 구현
- [x] 실제 렌더링 위에 Mock 접근성 태그(`<h1>`, `img alt`) 오버레이 유지 및 조정
- [x] `window.speechSynthesis`를 이용해 읽기 버튼 누를 시 접근성 오디오(TTS) 동작 연동
- [x] 한국어 커밋 반영 ("feat: 실제 PDF 뷰어 렌더러 전환 및 음성(TTS) 읽기 기능 연동")

## Phase 8 보완. TTS 접근성 요소 순차 읽기 고도화 및 키보드 조작 내비게이션
- [x] `react-pdf`의 `<Page>` 컴포넌트 내부에서 `getTextContent()` 등을 호출하여 실제 PDF 텍스트 배열을 추출하도록 구조 변경
- [x] 추출된 텍스트 배열을 순차적으로 읽도록 TTS 재귀 낭독 로직 수정
- [x] 방향키(화살표 키) 입력을 감지 시 현재 낭독 중인 TTS를 중지(cancel)하고 해당하는 전/후 배열 인덱스의 텍스트를 읽도록 키보드 이벤트 핸들러 추가
- [x] 한국어 커밋 반영 ("feat: 실제 PDF 텍스트 추출 및 방향키 기반 스크린리더(TTS) 탐색 기능 구현")

## Phase 8.2 실제 낭독 요소 뷰어 하이라이트 및 오류 목업 제거
- [x] `accessibilityService.ts`에서 하드코딩된 가짜 에러 데이터를 지우고 무결성 반환으로 수정
- [x] `<PDFViewer>`에 `ttsIndex` prop 연결 및 내부에서 `validItems[ttsIndex].index == textItem.itemIndex` 매핑을 위한 논리 구축
- [x] `customTextRenderer`를 `<Page>`에 적용해 선택된 텍스트 위에 배경색/아웃라인 `<mark>` 스타일 부여
- [x] 뷰어 화면의 기존 더미(흐릿한 파란색 애니메이션 바 등) 제거
- [x] 한국어 커밋 반영 ("feat: 읽기 요소 뷰어 텍스트 하이라이트 동기화 및 하드코딩 오류 제거")

## Phase 8.3 TTS 탐색 시 읽기 모드 전환 (자동 재생 vs 독립 재생)
- [x] `page.tsx`에 `isAutoPlaying` boolean 상태 추가 (기본값 true)
- [x] '읽기' (Play) 버튼 클릭 시 `isAutoPlaying`을 `true`로 리셋하는 로직 바인딩
- [x] 화살표 키보드(Arrow) 이벤트 발생 시 `isAutoPlaying`을 `false`로 격하하여 수동 탐색 모드로 플래그 전환
- [x] TTS `onend` 처리 콜백에서 `isAutoPlaying`이 참일 때만 `ttsIndex + 1`을 수행하게 조건문 강화
- [x] 한국어 커밋 반영 ("feat: 키보드 탐색 시 순차 자동 읽기 취소 및 수동 선택 읽기 모드 전환 구현")

## Phase 8.4 TTS 재생 속도(Rate) 조절 컨트롤러 추가
- [x] `page.tsx`에 `ttsSpeed` (number, 기본값 1) State 추가 및 `utterance.rate = ttsSpeed` 주입 구현
- [x] `<Reader>` 컴포넌트 프로퍼티에 `speed` 와 `onSpeedChange` 확장
- [x] `<Reader>` 컴포넌트 UI에 `<input type="range" min="0.5" max="2" step="0.1">` 배속 조절 슬라이더 요소 추가
- [x] 사용자가 슬라이더 변경 시, 현재 읽던 것을 중단하고 바뀐 속도로 다시 읽도록 `useEffect` 의존성 배열에 `ttsSpeed` 추가 처리
- [x] 한국어 커밋 반영 ("feat: TTS 오디오 배속(Range Slider) 조절 UI 및 내부 상태 연동 구현")

## Phase 9: PDF 텍스트 추출 병합 알고리즘 개선 (단락 통합)
- [x] `PDFViewer.tsx` 내부 `handlePageLoadSuccess` 배열 생성부를 개선하여, 단순히 `filter`로 넘기지 않고 마침표나 띄어쓰기 여부 등을 바탕으로 독립된 문장 조각을 `chunk` 화(Grouping)하는 데이터 파이프라인 추가
- [x] 병합된 그룹(`textBlock`) 단위로 UI상 `onTextExtracted`에 주입하여 스크린리더가 문단 단위로 부드럽게 낭독하도록 보장
- [x] `customTextRenderer`의 하이라이트 조건을 1:1 일치(`===`)에서, 현재 TTS 진행 중인 `textBlock.includes(textItem.str)` 형태로 느슨하게 연결하여 한 번에 여러 렌더링 줄이 하이라이팅될 수 있게 개선
- [x] 한국어 커밋 반영 ("feat: PDF 단락 단위 TTS 병합 알고리즘 구현 및 다중 항목 하이라이트 적용")

## Phase 10. 도형/캡션 태그 대체 텍스트(Alt Text) 추출 및 TTS 연동
- [x] `ko.json` 에 `tts_alt_text_prefix`, `tts_caption_prefix` 프로퍼티 추가
- [x] `PDFViewer.tsx` 내에서 `page.getStructTree()` 파트 추가하여 논리적 태그 구조(StructTree)를 재귀적으로 순회하는 로직 구현
- [x] `role === 'Figure'` 인 노드의 `alt` 속성을 감지하여, 텍스트 반환 시 접두어 ("도형 대체텍스트: ")와 함께 포함시키도록 구현
- [x] `role === 'Caption'` 인 노드의 하위 텍스트 또는 캡션 내장 텍스트를 파싱하여, 접두어 ("캡션: ")와 함께 묶음 처리 구현
- [x] 테스트 통과 및 한국어 커밋 반영 ("feat: 도형 대체 텍스트(Alt Text) 및 캡션 TTS 낭독 기능 추가")

## Phase 11. 텍스트 태그(H1-H6, P 등) 대체텍스트(Alt Text) 감지 및 판독
- [x] `PDFViewer.tsx` 내 `traverseStructTree` 로직에서 `H1~H6` 등 텍스트 태그가 `alt` 속성을 가질 경우 기존 텍스트 대신 `alt` 텍스트를 우선 추출하도록 개선
- [x] `P`, `Div`, `Sect`, `Span` 등 기타 텍스트 컨테이너 태그에 대해서도 `alt` 속성을 감지하여 자식 순회 대신 `alt` 텍스트를 읽도록 분기 추가
- [x] PRD의 i18n 상태 규칙을 준수하여 하드코딩 없이 기존 TTS prefix 재사용
- [x] 단위/통합 테스트 또는 브라우저 수동 검증
- [x] 한국어 커밋 반영 ("feat: H1~H6 및 일반 텍스트 태그의 대체텍스트(Alt Text) 판독 기능 추가")

## 기타(DoD 체크 항목)
- [x] 불필요한 테스트용 코드, 안 쓰이는 `ko.json` 키 제거 후 커밋 확인