시스템 아키텍처
User
 │
 │
Next.js Web
 │
 │
Firebase Hosting
 │
 │
Cloud Run
 │
 ├ OCR Engine
 │
 ├ PDF Validation (veraPDF)
 │
 └ TTS Engine
 │
Firestore
 │
Storage
마이크로서비스
auth-service

사용자 인증

document-service

PDF 관리

validation-service

접근성 검사

reader-service

웹 리더

API 계약
Upload PDF

POST

/api/upload

Response

{
 "docId":"123",
 "status":"uploaded"
}
Accessibility 검사
/api/validate

Response

{
 "score":92,
 "issues":[]
}
TDD 체크리스트

[Fail]

PDF 업로드 테스트

[Code]

업로드 API 구현

[Refactor]

성능 최적화

[Contract]

API 테스트

보안

HTTPS

JWT 인증

Rate limit

모니터링

Sentry

로그

CI/CD

Pipeline

Lint
Type check
Unit Test
E2E
Lighthouse
Build
Deploy