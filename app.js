/* ==========================================================================
   전월세 저울 — 2027 전세 vs 월세 손익 비교 & 법정 전월세 전환율 계산기
   브라우저 안에서만 계산 · 외부 요청 없음 · 입력값은 URL 쿼리로 동기화
   --------------------------------------------------------------------------
   POLICY — 2026-12-30 확인 기준
   · 한국은행 기준금리 3.25% (2026-11-26 금통위 인상, 다음 결정 2027-01-14)
   · 주택임대차보호법 제7조의2 / 시행령 제9조: 월차임 전환 시 산정률은
     ① 연 10%(대통령령으로 정하는 비율)와 ② 기준금리 + 연 2%(대통령령으로
     정하는 이율) 중 낮은 비율 → 2026-12-30 기준 min(10%, 3.25%+2.0%) = 5.25%
   · 이자소득세 15.4% (소득세 14% + 지방소득세 1.4%) — 예금 기회비용은 세후 반영
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.RENT_SCALE_CONFIG || {};
  var MAN = 10000; /* 만원 → 원 */

  var POLICY = {
    verified: '2026-12-30',
    baseRate: 3.25,
    baseRateChanged: '2026-11-26',
    nextDecision: '2027-01-14',
    statutoryAdd: 2.0,
    statutoryCeiling: 10.0,
    interestTaxRate: 15.4,
    legalRate: function () {
      return Math.min(POLICY.statutoryCeiling, POLICY.baseRate + POLICY.statutoryAdd);
    }
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v, fb) {
    var n = parseFloat(String(v).replace(/[,\s]/g, ''));
    return isFinite(n) ? n : (fb || 0);
  }
  function clampNum(v, min, max, fb) {
    var n = num(v, fb);
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }
  function round0(x) { return Math.round(x + 1e-9); }
  function fmtWon(won) {
    var n = round0(won);
    var neg = n < 0;
    return (neg ? '-' : '') + Math.abs(n).toLocaleString('ko-KR') + '원';
  }
  function fmtManWon(won, ceilMan) {
    var n = round0(won);
    var sign = n < 0 ? '-' : '';
    var a = Math.abs(n);
    if (ceilMan && a >= 10000) a = Math.ceil(a / 10000 - 1e-9) * 10000;
    if (a < 10000) return sign + a.toLocaleString('ko-KR') + '원';
    if (a < 100000000) {
      var manOnly = Math.floor(a / 10000);
      var rest = a % 10000;
      return sign + manOnly.toLocaleString('ko-KR') + '만' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '원' : ' 원');
    }
    var eok = Math.floor(a / 100000000);
    var man = Math.round((a % 100000000) / 10000);
    if (man >= 10000) { eok += 1; man -= 10000; }
    return sign + eok.toLocaleString('ko-KR') + '억' + (man ? ' ' + man.toLocaleString('ko-KR') + '만' : '') + ' 원';
  }
  function pctStr(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d) + '%';
  }

  /* ---------- core calculation ---------- */
  function calcCore(inp) {
    var years = clampNum(inp.years, 0.5, 30, 2);
    var months = years * 12;
    var depositRate = clampNum(inp.depositRate, 0, 15, 3.5);
    var netDepositRate = depositRate * (1 - POLICY.interestTaxRate / 100);

    var jDeposit = Math.max(0, num(inp.jeonseDeposit, 0)) * MAN;
    var jLoan = Math.max(0, num(inp.jeonseLoan, 0)) * MAN;
    var jLoanRate = clampNum(inp.jeonseLoanRate, 0, 20, 3.5);
    var jMaint = Math.max(0, num(inp.jeonseMaint, 0)) * MAN;
    var jUpfront = Math.max(0, num(inp.jeonseUpfront, 0)) * MAN;

    var mDeposit = Math.max(0, num(inp.monthlyDeposit, 0)) * MAN;
    var mRent = Math.max(0, num(inp.monthlyRent, 0)) * MAN;
    var mMaint = Math.max(0, num(inp.monthlyMaint, 0)) * MAN;
    var mUpfront = Math.max(0, num(inp.monthlyUpfront, 0)) * MAN;

    /* 전세 */
    var loanUsed = Math.min(jLoan, jDeposit);
    var ownEquity = Math.max(0, jDeposit - loanUsed);
    var jInterest = loanUsed * jLoanRate / 100 / 12;
    var jOpp = ownEquity * netDepositRate / 100 / 12;
    var jUpfrontM = jUpfront / months;
    var jRecurring = jInterest + jMaint + jOpp;
    var jMonthly = jRecurring + jUpfrontM;

    /* 월세 */
    var mOpp = mDeposit * netDepositRate / 100 / 12;
    var mUpfrontM = mUpfront / months;
    var mRecurring = mRent + mMaint + mOpp;
    var mMonthly = mRecurring + mUpfrontM;

    var diff = mMonthly - jMonthly;          /* > 0 이면 전세가 월 diff원 유리 */
    var totalJeonse = jMonthly * months;
    var totalMonthly = mMonthly * months;
    var totalDiff = totalMonthly - totalJeonse;

    var recDiff = mRecurring - jRecurring;   /* > 0 이면 장기적으로 전세가 유리 */
    var upfrontDiff = jUpfront - mUpfront;   /* > 0 이면 전세 초기비용이 더 큼 */
    var breakEvenMonths = null;
    if (Math.abs(recDiff) > 0.0001 && recDiff * upfrontDiff > 0) {
      breakEvenMonths = upfrontDiff / recDiff;
    }

    /* 법정 전월세 전환율 체크 */
    var legalRate = POLICY.legalRate();
    var convDeposit = Math.max(0, num(inp.convDeposit, 0)) * MAN;
    var proposedRent = Math.max(0, num(inp.proposedRent, 0)) * MAN;
    var maxMonthly = convDeposit * legalRate / 100 / 12;
    var minDeposit = proposedRent > 0 ? proposedRent * 12 / (legalRate / 100) : 0;
    var over = proposedRent > maxMonthly + 0.5;
    var excess = Math.max(0, proposedRent - maxMonthly);
    var excessAnnual = excess * 12;
    var ratio = maxMonthly > 0 ? proposedRent / maxMonthly * 100 : 0;

    var warnings = [];
    if (jLoan > jDeposit && jDeposit > 0) warnings.push('전세자금 대출이 보증금보다 큽니다 — 대출은 보증금 한도까지만 반영했어요.');
    if (jDeposit <= 0 && mRent <= 0) warnings.push('전세 보증금과 월세를 입력해 주세요.');

    return {
      years: years, months: months, depositRate: depositRate, netDepositRate: netDepositRate,
      jDeposit: jDeposit, jLoan: jLoan, jLoanRate: jLoanRate, jMaint: jMaint, jUpfront: jUpfront,
      loanUsed: loanUsed, ownEquity: ownEquity,
      jInterest: jInterest, jOpp: jOpp, jUpfrontM: jUpfrontM, jRecurring: jRecurring, jMonthly: jMonthly,
      mDeposit: mDeposit, mRent: mRent, mMaint: mMaint, mUpfront: mUpfront,
      mOpp: mOpp, mUpfrontM: mUpfrontM, mRecurring: mRecurring, mMonthly: mMonthly,
      diff: diff, totalJeonse: totalJeonse, totalMonthly: totalMonthly, totalDiff: totalDiff,
      recDiff: recDiff, upfrontDiff: upfrontDiff, breakEvenMonths: breakEvenMonths,
      legalRate: legalRate, convDeposit: convDeposit, proposedRent: proposedRent,
      maxMonthly: maxMonthly, minDeposit: minDeposit, over: over, excess: excess,
      excessAnnual: excessAnnual, ratio: ratio,
      warnings: warnings
    };
  }

  /* ---------- rendering ---------- */
  function readInputs() {
    return {
      years: ($('#years') || {}).value,
      depositRate: ($('#depositRate') || {}).value,
      jeonseDeposit: ($('#jeonseDeposit') || {}).value,
      jeonseLoan: ($('#jeonseLoan') || {}).value,
      jeonseLoanRate: ($('#jeonseLoanRate') || {}).value,
      jeonseMaint: ($('#jeonseMaint') || {}).value,
      jeonseUpfront: ($('#jeonseUpfront') || {}).value,
      monthlyDeposit: ($('#monthlyDeposit') || {}).value,
      monthlyRent: ($('#monthlyRent') || {}).value,
      monthlyMaint: ($('#monthlyMaint') || {}).value,
      monthlyUpfront: ($('#monthlyUpfront') || {}).value,
      convDeposit: ($('#convDeposit') || {}).value,
      proposedRent: ($('#proposedRent') || {}).value
    };
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function monthsToText(m) {
    if (m === null) return '—';
    if (m < 1) return '1개월 미만';
    if (m > 600) return '50년 이상';
    var y = Math.floor(m / 12);
    var mm = Math.round(m % 12);
    if (mm === 12) { y += 1; mm = 0; }
    if (y <= 0) return mm + '개월';
    return y + '년' + (mm ? ' ' + mm + '개월' : '');
  }

  function renderBars(res) {
    var host = $('#compareBars');
    if (!host) return;
    var maxV = Math.max(res.jMonthly, res.mMonthly, 1);
    var rows = [
      { key: 'jeonse', label: '전세 월 실질 주거비', value: res.jMonthly, pct: res.jMonthly / maxV * 100 },
      { key: 'monthly', label: '월세 월 실질 주거비', value: res.mMonthly, pct: res.mMonthly / maxV * 100 }
    ];
    host.innerHTML = rows.map(function (r) {
      return '<div class="cbar" data-key="' + r.key + '">' +
        '<span class="cbar-label">' + esc(r.label) + '</span>' +
        '<span class="cbar-track"><span class="cbar-fill" style="width:' + Math.max(2, Math.round(r.pct)) + '%"></span></span>' +
        '<span class="cbar-val">' + esc(fmtWon(r.value)) + '</span>' +
      '</div>';
    }).join('');
  }

  function render() {
    var inp = readInputs();
    var res = calcCore(inp);

    var warn = $('#calcWarning');
    if (warn) {
      warn.hidden = res.warnings.length === 0;
      warn.textContent = res.warnings.join(' ');
    }

    /* ---- 전세 vs 월세 결과 ---- */
    var jeonseCheaper = res.diff > 0;
    var diffAbs = Math.abs(res.diff);
    setText('jeonseMonthly', fmtWon(res.jMonthly));
    setText('monthlyMonthly', fmtWon(res.mMonthly));
    setText('jeonseTotal', fmtManWon(res.totalJeonse));
    setText('monthlyTotal', fmtManWon(res.totalMonthly));
    setText('jeonseSub', '대출이자 ' + fmtWon(res.jInterest) + ' + 관리비 ' + fmtWon(res.jMaint) + ' + 기회비용 ' + fmtWon(res.jOpp) + ' + 초기비용 월할 ' + fmtWon(res.jUpfrontM));
    setText('monthlySub', '월세 ' + fmtWon(res.mRent) + ' + 관리비 ' + fmtWon(res.mMaint) + ' + 기회비용 ' + fmtWon(res.mOpp) + ' + 초기비용 월할 ' + fmtWon(res.mUpfrontM));

    var headline = $('#verdictHeadline');
    if (headline) {
      if (res.jDeposit <= 0 && res.mRent <= 0) {
        headline.textContent = '전세 보증금과 월세를 입력하면 어느 쪽이 유리한지 알려드려요.';
      } else if (diffAbs < 1) {
        headline.textContent = '전세와 월세의 월 실질 주거비가 사실상 같아요.';
      } else {
        headline.textContent = (jeonseCheaper ? '전세' : '월세') + '가 월 ' + fmtWon(diffAbs) + ' 더 저렴해요';
      }
      headline.classList.toggle('is-monthly', !jeonseCheaper && diffAbs >= 1);
    }
    var verdictSub = $('#verdictSub');
    if (verdictSub) {
      if (diffAbs < 1) {
        verdictSub.textContent = '초기비용·관리비·기회비용까지 따져도 차이가 거의 없어요.';
      } else {
        verdictSub.textContent = res.years + '년(' + res.months + '개월) 거주 기준 총 ' + fmtManWon(Math.abs(res.totalDiff)) + ' 차이예요.';
      }
    }

    /* stats */
    setText('statDiff', diffAbs < 1 ? '0원' : fmtWon(diffAbs));
    setText('statDiffNote', diffAbs < 1 ? '차이 없음' : (jeonseCheaper ? '전세가 월 절약' : '월세가 월 절약'));
    setText('statTotalDiff', fmtManWon(Math.abs(res.totalDiff)));
    setText('statTotalNote', res.years + '년 거주 기준');

    var beEl = $('#statBreakEven');
    var beNote = $('#statBreakEvenNote');
    if (res.breakEvenMonths === null) {
      if (Math.abs(res.recDiff) < 0.0001) {
        setText('statBreakEven', '같음');
        if (beNote) beNote.textContent = '매달 반복 비용이 같아요';
      } else {
        setText('statBreakEven', '없음');
        if (beNote) beNote.textContent = (res.recDiff > 0 ? '전세' : '월세') + '가 처음부터 끝까지 유리';
      }
    } else {
      setText('statBreakEven', monthsToText(res.breakEvenMonths));
      if (beNote) beNote.textContent = monthsToText(res.breakEvenMonths) + ' 이상 거주하면 ' + (res.recDiff > 0 ? '전세' : '월세') + '가 유리';
    }
    setText('statNetDeposit', pctStr(res.netDepositRate, 2));
    if ($('#statNetDepositNote')) $('#statNetDepositNote').textContent = '예금 ' + pctStr(res.depositRate, 2) + ' × (1 − 15.4%) 세후';
    setText('statLoanInterest', fmtWon(res.jInterest));
    if ($('#statLoanInterestNote')) $('#statLoanInterestNote').textContent = '대출 ' + fmtManWon(res.loanUsed) + ' × 연 ' + pctStr(res.jLoanRate, 2);
    setText('jeonseEquityHint', fmtManWon(res.ownEquity));

    /* breakdown rows */
    setText('jInterest', fmtWon(res.jInterest));
    setText('jMaint', fmtWon(res.jMaint));
    setText('jOpp', fmtWon(res.jOpp));
    setText('jUpfrontM', fmtWon(res.jUpfrontM));
    setText('jMonthlyRow', fmtWon(res.jMonthly));
    setText('jOppLabel', '자기자금 ' + fmtManWon(res.ownEquity) + ' 세후 ' + pctStr(res.netDepositRate, 2) + ' 반영');

    setText('mRent', fmtWon(res.mRent));
    setText('mMaint', fmtWon(res.mMaint));
    setText('mOpp', fmtWon(res.mOpp));
    setText('mUpfrontM', fmtWon(res.mUpfrontM));
    setText('mMonthlyRow', fmtWon(res.mMonthly));
    setText('mOppLabel', '보증금 ' + fmtManWon(res.mDeposit) + ' 세후 ' + pctStr(res.netDepositRate, 2) + ' 반영');

    renderBars(res);

    /* ---- 법정 전환율 체크 ---- */
    setText('legalRateBig', pctStr(res.legalRate, 2));
    if ($('#legalRateNote')) $('#legalRateNote').textContent = '기준금리 ' + pctStr(POLICY.baseRate, 2) + ' + ' + POLICY.statutoryAdd.toFixed(1) + '%p (한도 ' + POLICY.statutoryCeiling.toFixed(1) + '%)';
    setText('maxMonthly', fmtWon(res.maxMonthly));
    setText('minDeposit', res.proposedRent > 0 ? fmtManWon(res.minDeposit, true) : '—');
    setText('perThousand', fmtWon(10000000 * res.legalRate / 100 / 12));
    if ($('#perThousandNote')) $('#perThousandNote').textContent = '전환 보증금 1,000만 원당 법정 최대 월세';

    var conv = $('#convVerdict');
    if (conv) {
      conv.classList.toggle('is-over', res.over);
      conv.classList.toggle('is-ok', !res.over && res.proposedRent > 0);
      if (res.convDeposit <= 0) {
        conv.textContent = '전환할 보증금을 입력하면 법정 한도 월세를 계산해 드려요.';
      } else if (res.proposedRent <= 0) {
        conv.textContent = '제안받은 월세를 입력하면 법정 한도 초과 여부를 확인해 드려요.';
      } else if (res.over) {
        conv.textContent = '법정 한도 초과! 최대 ' + fmtWon(res.maxMonthly) + '까지예요 — 제안 월세가 월 ' + fmtWon(res.excess) + '(연 ' + fmtWon(res.excessAnnual) + ') 높아요.';
      } else {
        conv.textContent = '법정 한도 이내예요 — 제안 월세는 한도의 ' + pctStr(res.ratio, 1) + ' 수준이에요.';
      }
    }
    var gaugeFill = $('#convGaugeFill');
    if (gaugeFill) gaugeFill.style.width = Math.max(0, Math.min(100, res.ratio)) + '%';
    setText('convGaugePct', res.proposedRent > 0 && res.maxMonthly > 0 ? pctStr(res.ratio, 1) : '—');

    var convNote = $('#convNote');
    if (convNote) {
      if (res.over && res.proposedRent > 0) {
        convNote.textContent = '이 월세(' + fmtWon(res.proposedRent) + ')가 법정 한도 안이 되려면 전환 보증금이 ' + fmtManWon(res.minDeposit, true) + ' 이상이어야 해요.';
      } else if (res.proposedRent > 0 && res.convDeposit > 0) {
        convNote.textContent = '제안 월세 ' + fmtWon(res.proposedRent) + '는 법정 최대 월세 ' + fmtWon(res.maxMonthly) + '보다 ' + fmtWon(Math.max(0, res.maxMonthly - res.proposedRent)) + ' 낮아요.';
      } else {
        convNote.textContent = '주택임대차보호법 제7조의2: 보증금 전부·일부를 월세로 바꿀 때 기준금리+2%와 연 10% 중 낮은 비율을 넘을 수 없어요.';
      }
    }

    syncQuery();
  }

  /* ---------- query sync ---------- */
  var QUERY_MAP = [
    ['years', 'years'], ['dep', 'depositRate'],
    ['jd', 'jeonseDeposit'], ['jl', 'jeonseLoan'], ['jr', 'jeonseLoanRate'], ['jm', 'jeonseMaint'], ['ju', 'jeonseUpfront'],
    ['md', 'monthlyDeposit'], ['mr', 'monthlyRent'], ['mm', 'monthlyMaint'], ['mu', 'monthlyUpfront'],
    ['cd', 'convDeposit'], ['pr', 'proposedRent']
  ];

  function syncQuery() {
    if (!window.history || !window.history.replaceState) return;
    try {
      var p = new URLSearchParams();
      QUERY_MAP.forEach(function (pair) {
        var el = $('#' + pair[1]);
        if (el) p.set(pair[0], el.value);
      });
      window.history.replaceState(null, '', window.location.pathname + '?' + p.toString());
    } catch (e) { /* ignore */ }
  }

  function readQuery() {
    try {
      var q = new URLSearchParams(window.location.search || '');
      QUERY_MAP.forEach(function (pair) {
        var v = q.get(pair[0]);
        var el = $('#' + pair[1]);
        if (v !== null && el) el.value = v;
      });
    } catch (e) { /* ignore */ }
  }

  /* ---------- copy summary ---------- */
  function summary() {
    var res = calcCore(readInputs());
    var jeonseCheaper = res.diff > 0;
    var lines = ['[전월세 저울] 전세 vs 월세 손익 비교 (기준 확인일 ' + POLICY.verified + ')'];
    lines.push('거주 ' + res.years + '년 · 예금금리 연 ' + pctStr(res.depositRate, 2) + '(세후 ' + pctStr(res.netDepositRate, 2) + ')');
    lines.push('전세 월 실질 주거비 ' + fmtWon(res.jMonthly) + ' (대출이자 ' + fmtWon(res.jInterest) + ', 관리비 ' + fmtWon(res.jMaint) + ', 기회비용 ' + fmtWon(res.jOpp) + ', 초기비용 월할 ' + fmtWon(res.jUpfrontM) + ')');
    lines.push('월세 월 실질 주거비 ' + fmtWon(res.mMonthly) + ' (월세 ' + fmtWon(res.mRent) + ', 관리비 ' + fmtWon(res.mMaint) + ', 기회비용 ' + fmtWon(res.mOpp) + ', 초기비용 월할 ' + fmtWon(res.mUpfrontM) + ')');
    if (Math.abs(res.diff) < 1) lines.push('결론: 월 실질 주거비 차이 없음');
    else lines.push('결론: ' + (jeonseCheaper ? '전세' : '월세') + '가 월 ' + fmtWon(Math.abs(res.diff)) + ' 유리 · ' + res.years + '년 총 ' + fmtManWon(Math.abs(res.totalDiff)) + ' 차이');
    lines.push('법정 전월세 전환율 ' + pctStr(res.legalRate, 2) + ' (기준금리 ' + pctStr(POLICY.baseRate, 2) + ' + 2.0%p)');
    lines.push('전환 보증금 ' + fmtManWon(res.convDeposit) + ' → 법정 최대 월세 ' + fmtWon(res.maxMonthly) + ' / 제안 월세 ' + fmtWon(res.proposedRent) + (res.over ? ' → 한도 초과 ' + fmtWon(res.excess) : ' → 한도 이내'));
    lines.push('참고용 모의계산입니다. 실제 계약 전 최신 기준금리·법령을 확인하세요.');
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { toast('결과를 복사했어요.'); }, function () { fallbackCopy(text); });
    }
    fallbackCopy(text);
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      toast('결과를 복사했어요.');
    } catch (e) { toast('복사에 실패했어요. 직접 선택해 복사해 주세요.'); }
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg; el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  /* ---------- banner slots (config-driven) ---------- */
  function renderSlots() {
    var kit = CFG.paidKit || {};
    var kitSlot = document.getElementById('paid-kit-slot');
    if (kitSlot) {
      if (kit.enabled && kit.url) {
        kitSlot.hidden = false;
        kitSlot.setAttribute('data-slot-state', 'active');
        kitSlot.innerHTML =
          '<aside class="promo-card promo-kit" id="paid-kit-card" aria-label="' + esc(kit.title || '연결 배너') + '">' +
            '<div class="promo-body">' +
              '<span class="promo-badge">' + esc(kit.badge || '추천') + '</span>' +
              '<h3 class="promo-title">' + esc(kit.title || '') + '</h3>' +
              '<p class="promo-desc">' + esc(kit.description || '') + '</p>' +
              (kit.note ? '<p class="promo-note">' + esc(kit.note) + '</p>' : '') +
            '</div>' +
            '<div class="promo-action">' +
              '<a class="btn btn-primary" id="paid-kit-cta" href="' + esc(kit.url) + '" target="_blank" rel="' + esc(kit.rel || 'noopener') + '" data-goatcounter-click="banner:rent-vs-jeonse-calc:ai-income-finder">' + esc(kit.ctaLabel || '보러 가기') + '</a>' +
            '</div>' +
          '</aside>';
      } else {
        kitSlot.hidden = true; kitSlot.setAttribute('data-slot-state', 'off'); kitSlot.innerHTML = '';
      }
    }

    var cp = CFG.coupangBanner || {};
    var cpSlot = document.getElementById('coupang-banner-slot');
    if (cpSlot) {
      if (cp.enabled && cp.url) {
        cpSlot.hidden = false; cpSlot.setAttribute('data-slot-state', 'active');
        cpSlot.innerHTML =
          '<aside class="promo-card promo-coupang" id="coupang-banner" aria-label="' + esc(cp.title || '쿠팡 파트너스 배너') + '">' +
            (cp.imageUrl ? '<img class="promo-image" src="' + esc(cp.imageUrl) + '" alt="" loading="lazy">' : '') +
            '<div class="promo-body">' +
              '<span class="promo-badge promo-badge-coupang">' + esc(cp.badge || '쿠팡 파트너스') + '</span>' +
              '<h3 class="promo-title">' + esc(cp.title || '') + '</h3>' +
              '<p class="promo-desc">' + esc(cp.description || '') + '</p>' +
              '<p class="promo-disclosure" id="coupang-disclosure">' + esc(cp.disclosure || '') + '</p>' +
            '</div>' +
            '<div class="promo-action"><a class="btn btn-primary" id="coupang-cta" href="' + esc(cp.url) + '" target="_blank" rel="noopener sponsored" data-goatcounter-click="coupang:rent-vs-jeonse-calc-bottom">' + esc(cp.ctaLabel || '보러 가기') + '</a></div>' +
          '</aside>';
      } else {
        cpSlot.hidden = true; cpSlot.setAttribute('data-slot-state', 'off'); cpSlot.innerHTML = '';
      }
    }

    var cm = CFG.coupangMidBanner || {};
    var cmSlot = document.getElementById('coupang-mid-slot');
    if (cmSlot) {
      if (cm.enabled && cm.url) {
        cmSlot.hidden = false; cmSlot.setAttribute('data-slot-state', 'active');
        cmSlot.innerHTML =
          '<a class="tip-pick" id="coupang-mid-card" href="' + esc(cm.url) + '" target="_blank" rel="noopener sponsored" data-goatcounter-click="coupang:rent-vs-jeonse-calc-mid">' +
            (cm.kicker ? '<span class="tip-pick-kicker">' + esc(cm.kicker) + '</span>' : '') +
            '<span class="tip-pick-title">' + esc(cm.title || '') + '</span>' +
            '<span class="tip-pick-desc">' + esc(cm.description || '') + '</span>' +
            '<span class="tip-pick-more" id="coupang-mid-cta">' + esc(cm.ctaLabel || '자세히 보기') + ' <span aria-hidden="true">→</span></span>' +
            '<span class="tip-pick-foot"><span class="tip-pick-partner">쿠팡 파트너스</span><span id="coupang-mid-disclosure">' + esc(cm.disclosure || '') + '</span></span>' +
          '</a>';
      } else {
        cmSlot.hidden = true; cmSlot.setAttribute('data-slot-state', 'off'); cmSlot.innerHTML = '';
      }
    }
  }

  function init() {
    var form = $('#calcForm');
    if (!form) return;
    readQuery();
    renderSlots();

    form.addEventListener('input', render);
    form.addEventListener('change', render);

    var copyBtn = $('#copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () { copyText(summary()); });

    /* 법정 전환율 입력은 계약서 폼 바깥 카드에 있어 따로 연결 */
    ['#convDeposit', '#proposedRent'].forEach(function (sel) {
      var el = $(sel);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });

    var resetBtn = $('#resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        var cd = $('#convDeposit'), pr = $('#proposedRent');
        if (cd) cd.value = cd.getAttribute('value') || '20000';
        if (pr) pr.value = pr.getAttribute('value') || '90';
        render();
      });
    }

    $all('.chip-btn[data-fill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sel = btn.getAttribute('data-target');
        var val = btn.getAttribute('data-fill');
        var el = $(sel);
        if (el) { el.value = val; render(); }
      });
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* public API for tests / debugging (no network) */
  window.RentScale = {
    POLICY: POLICY,
    calc: calcCore,
    fmtWon: fmtWon,
    fmtManWon: fmtManWon
  };
})();
