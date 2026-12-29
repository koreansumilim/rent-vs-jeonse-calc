# 전월세 저울 — 전세 vs 월세 손익 비교 & 법정 전월세 전환율 계산기

2027 전세 vs 월세 손익 비교와 법정 전월세 전환율 한도 체크 웹툴.
Live: https://koreansumilim.github.io/rent-vs-jeonse-calc/

## 기능

- **전세 vs 월세 계약서 두 장**: 전세 보증금·전세자금대출·대출금리·관리비·이사/중개보수 vs 월세 보증금·월세·관리비·이사/중개보수
- **월 실질 주거비 비교**
  - 전세 = 대출이자(만기일시) + 관리비 + 자기자금 기회비용 + 초기비용 월할
  - 월세 = 월세 + 관리비 + 월세 보증금 기회비용 + 초기비용 월할
  - 기회비용은 예금 금리 × (1 − 15.4%) 세후 기준 (이자소득세 14% + 지방소득세 1.4%)
- **거주 기간 총비용**, **손익분기 거주기간**(초기비용 차이 ÷ 매달 반복 비용 차이)
- **법정 전월세 전환율 한도 체크**
  - 주택임대차보호법 제7조의2 · 시행령 제9조: min(연 10%, 한국은행 기준금리 + 연 2.0%)
  - 한국은행 기준금리 3.25%(2026-11-26 인상, 다음 결정 2027-01-14) → **연 5.25%**
  - 전환 보증금 → 법정 최대 월세, 제안 월세 → 최소 보증금, 한도 초과 경고·게이지
- 결과 복사, URL 쿼리 동기화, 빠른 입력 칩, 초기화
- 기존 주거 웹툴 3종 상호 링크: `jeonse-loan-calc` · `rental-deposit-return-calc` · `moving-cost-calc`

## 기준·출처 (확인일 2026-12-30)

- 국가법령정보센터 — 주택임대차보호법 시행령 제9조: https://www.law.go.kr/LSW/lsLinkProc.do?joNo=000900&lsNm=%EC%A3%BC%ED%83%9D%EC%9E%84%EB%8C%80%EC%B0%A8%EB%B3%B4%ED%98%B8%EB%B2%95+%EC%8B%9C%ED%96%89%EB%A0%B9&mode=11
- 한국은행 — 기준금리 추이: https://www.bok.or.kr/portal/singl/baseRate/list.do?menuNo=200761
- 한국부동산원·LH 임대차분쟁조정위원회 — 전월세 전환 계산기: https://adrhome.reb.or.kr/adrhome/reb/transfer/transferCalculatorForm.do
- 국가법령정보센터 — 주택임대차보호법 시행령(2026-07-01 시행): https://www.law.go.kr/lsInfoP.do?lsiSeq=287183

예시 기본값(관리비·초기비용·예금금리 3.5%)은 참고용이며 사용자가 수정할 수 있습니다. 참고용 모의계산, 금융·세무·법률 자문 아님.

## 파일

- `index.html` — 페이지, SEO 메타, JSON-LD(WebApplication + FAQPage), 관련 계산기, 슬롯
- `config.js` — 배포 URL, `paidKit`(AI 부수익 진단기), `coupangMidBanner`/`coupangBanner`(enabled:false 슬롯)
- `app.js` — `POLICY`(기준금리 3.25, 가산 2.0, 상한 10, 세율 15.4), `calc` (public API `window.RentScale`)
- `styles.css` — 페일 살몬 · 민트그레이 · 아이보리 · 계약서 두 장 + 저울 판결 레이아웃
- `a2hs.js` — 공용 "홈 화면에 추가" 모듈 (shared와 바이트 동일)
- `previews/og.png` — 1200×630
- `tests/verify.py` — Playwright 검증 + 독립 Python 모델

## 검증

```bash
cd projects/rent-vs-jeonse-calc && python3 tests/verify.py
```

## 수익화 슬롯

- AI 부수익 1분 진단기 배너(`paidKit`, enabled: true) → https://koreansumilim.github.io/ai-income-finder/
- `coupangMidBanner`(입력 폼 아래 네이티브 팁 카드), `coupangBanner`(하단) — enabled: false, url: '' / 쿠팡 파트너스 링크 발급 후 활성. 대가성 문구는 하단 11px 회색 캡션
- GoatCounter `koreansumilim` 정적 태그 1회
