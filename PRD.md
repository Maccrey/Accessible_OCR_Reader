Accessible OCR Reader
공공기관용 PDF 접근성 검사 + 웹 스크린리더 플랫폼
1. 제품 개요
문제

공공기관과 교육기관은 다음 문제를 가지고 있습니다.

PDF 문서가 시각장애인이 읽을 수 없는 구조로 제작되는 경우가 많음

접근성 검증을 위해 Adobe Acrobat 같은 전문 도구가 필요

실제 스크린리더 테스트 환경이 부족

결과적으로

PDF 접근성 검증이 어렵고

시각장애인 접근성이 낮은 문서가 배포됩니다.

해결 전략

이 플랫폼은 다음 기능을 제공합니다.

1️⃣ PDF 접근성 검사 (PDF/UA)
2️⃣ 접근성 문제 자동 분석
3️⃣ 웹 스크린리더 제공
4️⃣ 자연스러운 TTS 읽기

즉

PDF 접근성 검사 플랫폼 + 웹 리더

핵심 가치

공공기관이 PDF 접근성을 쉽게 검사하고 실제 사용자 환경에서 테스트할 수 있는 플랫폼

2. 핵심 기능
기능 1 — OCR 문서 인식

문제

스캔 PDF는 텍스트가 없어 읽을 수 없음

해결

OCR을 통해 텍스트 구조 생성

지원

PDF

이미지

스캔 문서

기술

PaddleOCR

기능 2 — 접근성 검사

검사 기준

WCAG 2.1 AA

PDF/UA

검사 항목

Tag Tree
Heading 구조
Alt Text
Reading Order
Table Header
Language 설정
Link Description

결과

접근성 점수
문제 목록
수정 가이드

기능 3 — 웹 스크린리더

시각장애인이 웹에서 바로 문서를 읽을 수 있음

기능

문단 읽기

줄 읽기

단어 읽기

속도 조절

음성 선택

3. 사용자
주요 사용자

기관 관리자
접근성 담당자
시각장애 사용자

4. 성공 지표
지표	목표	기간	이벤트	계산식
PDF 검사 성공률	≥95%	런칭+3개월	pdf_validation	success / total
OCR 정확도	≥90%	상시	ocr_result	correct / total
리더 사용률	≥60%	런칭+6개월	reader_start	reader / upload
LCP p75	≤2.5s	상시	RUM	p75(LCP)
INP p75	≤200ms	상시	RUM	p75(INP)
CLS p75	≤0.1	상시	RUM	p75(CLS)
JS 오류율	≤0.5%	상시	Sentry	errors/sessions
가용성	≥99.9%	월간	Uptime	(총시간-다운)/총시간
5. 데이터 모델
Entity Diagram
Organization
   │
   ├─ Users
   │
   └─ Documents
         │
         ├─ AccessibilityReport
         │
         └─ OCRText
users
필드	TypeScript	저장타입 (Firestore)	제약	인덱스	설명
id	string	string	PK	id	사용자 ID
email	string	string	UNIQUE	email	이메일
role	string	string	NOT NULL	role	관리자/사용자
orgId	string	string	FK	orgId	기관
createdAt	Date	timestamp	NOT NULL	createdAt	생성

예시

{
 id:"u123",
 email:"admin@gov.kr",
 role:"admin",
 orgId:"org1"
}
documents
필드	TypeScript	저장타입	제약	인덱스	설명
id	string	string	PK	id	문서
orgId	string	string	FK	orgId	기관
fileUrl	string	string	NOT NULL	-	PDF
uploadedAt	Date	timestamp	NOT NULL	uploadedAt	업로드
accessibility_reports
필드	TypeScript	저장타입	제약	인덱스	설명
id	string	string	PK	id	리포트
docId	string	string	FK	docId	문서
score	number	number	NOT NULL	score	점수
issues	array	array	-	-	문제
저장소 선택 근거

Firestore

이유

서버리스

Firebase 통합

빠른 개발

파일 저장

Firebase Storage

캐시 전략

Redis (Cloud Memorystore)

캐시

OCR 결과
TTS 오디오

TTL

10분

6. 비기능 요구사항
성능

LCP ≤ 2.5s

접근성

WCAG 2.1 AA

보안

HTTPS
로그 기록
접근 기록

7. 런칭 플랜

MVP

PDF 리더
OCR
TTS

MLP

접근성 검사

GA

기관 SaaS