/* ==========================================================================
   전월세 저울 — 2027 전세 vs 월세 손익 비교 & 법정 전월세 전환율 계산기
   --------------------------------------------------------------------------
   이 파일만 수정하면 사이트에 바로 반영됩니다. (빌드 과정 없음)

   1) siteUrl — 배포 주소 (canonical · og:url · og:image)
   2) paidKit — 결과 하단 AI 부수익 1분 진단기 배너 (enabled: true)
   3) coupangMidBanner — 입력 폼 바로 아래 첫 화면 상시 노출 '에디터 추천 팁' 카드
      · 본문 톤에 녹아든 네이티브 카드 · 카드 전체가 링크
      · 쿠팡 파트너스 대가성 문구는 카드 하단 11px 회색 캡션
      · 1팀 쿠팡 파트너스 단축 링크를 받으면 url 입력 후 enabled: true 로 변경
   4) coupangBanner — 페이지 하단 배너 슬롯
   5) 계산 기준(기준금리·전환율·세율)은 app.js 상단 POLICY 객체에 정리
   ========================================================================== */

window.RENT_SCALE_CONFIG = {
  siteName: '전월세 저울 — 2027 전세 vs 월세 손익 비교 · 전월세 전환율 계산기',
  publisherName: '전월세 저울',
  updated: '2026-12-30',

  /* 배포 주소 */
  siteUrl: 'https://koreansumilim.github.io/rent-vs-jeonse-calc/',

  /* AI 부수익 1분 진단기 연결 배너 슬롯 (결과 하단 · 활성) */
  paidKit: {
    enabled: true,
    badge: '집 고민 끝나면 같이 보기',
    title: '월 주거비 줄인 김에, 나에게 맞는 AI 부수익 루트도 1분 진단',
    description: '얼굴·인스타 공개 없이 집에서 시작할 수 있는 AI 부업 유형을 6문항 1분 진단으로 확인해 보세요.',
    bullets: [],
    priceLabel: '',
    priceNote: '',
    ctaLabel: '1분 무료 진단 해보기',
    url: 'https://koreansumilim.github.io/ai-income-finder/',
    note: '무료 · 회원가입 없음 · 답변은 브라우저에만 저장',
    rel: 'noopener'
  },

  /* 쿠팡 파트너스 중간 추천 카드 (입력 폼 바로 아래 · 첫 화면 상시 노출 · 네이티브 팁 카드)
     ※ 슬롯 준비 완료 — 1팀 쿠팡 파트너스 단축 링크 발급 후 url 입력 + enabled: true */
  coupangMidBanner: {
    enabled: false,
    kicker: '💡 이사 전에 같이 챙기는 것',
    title: '전월세 이사 준비물, 계약 끝나고 급하게 사지 말고 미리 챙겨 두세요',
    description: '현관·창문 문풍지와 바닥 보호 패드 — 이사 전에 미리 준비하면 첫 주가 편해지는 기본 준비물이에요.',
    ctaLabel: '이사 준비물 살펴보기',
    url: '',
    disclosure: '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
  },

  /* 쿠팡 파트너스 하단 배너 슬롯 (페이지 하단)
     ※ 슬롯 준비 완료 — 1팀 쿠팡 파트너스 단축 링크 발급 후 url 입력 + enabled: true */
  coupangBanner: {
    enabled: false,
    badge: '쿠팡 파트너스',
    title: '전세·월세 계약 전에 읽어 두면 좋은 부동산 기초 책',
    description: '전월세 계약 전 꼭 알아야 할 임대차 기초와 계약서 체크포인트를 차근차근 짚어 주는 입문서',
    imageUrl: '',
    ctaLabel: '쿠팡에서 보기',
    url: '',
    disclosure: '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
  }
};
