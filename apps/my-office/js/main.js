// 진입점: 화면 상태, 하나뿐인 rAF 루프, 이벤트 연결

import { COMPANY } from './config.js';
import { createDashboardView } from './dashboard-view.js';
import { el, refs, scrollToCenter, setAttr, setClass, setText } from './dom.js';
import { Company } from './game/sim.js';
import { SECRETARY, STAFF, validateConfig } from './game/staff.js';
import { publish } from './integrations.js';
import { createLiveView } from './live-view.js';
import { createBriefingModal, createProfileModal, createToast } from './modals.js';
import { buildReport } from './report.js';

const RENDER_EVERY = 0.18;

const page = refs(document.body);

document.title = COMPANY.pageTitle;
setAttr(document.querySelector('meta[name="description"]'), 'content', COMPANY.description);
setText(page.logo, COMPANY.logoLetter);
setText(page.companyName, COMPANY.name);

const errors = validateConfig();
if (errors.length) showConfigErrors(errors);
else run();

/** 설정이 잘못됐을 때 빈 화면 대신 고칠 곳을 알려준다 */
function showConfigErrors(list) {
  setAttr(page.liveView, 'hidden', true);
  setAttr(document.querySelector('.nav-tabs'), 'hidden', true);
  page.liveView.before(
    el(
      'section',
      'win config-error',
      el('div', 'win-bar', el('span', '', '⚠️ config.js')),
      el(
        'div',
        'win-body',
        el('h2', '', 'js/config.js에서 고칠 곳이 있어요'),
        el('ul', '', ...list.map((message) => el('li', '', message))),
        el('p', '', '파일을 고쳐 저장한 뒤 새로고침해주세요.'),
      ),
    ),
  );
}

function run() {
  const engine = new Company();
  const ui = {
    view: 'live',
    selectedId: null,
    follow: true,
    filter: '전체',
    briefing: false,
    publishBusy: false,
    /** 오늘 보고를 자동으로 한 번 발행했는지 */
    published: false,
    /** 외부 서비스가 실제로 받았는지. 껍데기에서는 늘 false */
    sent: false,
  };

  const showToast = createToast(page.toast);
  const live = createLiveView({
    root: page.liveView,
    engine,
    onStart: start,
    onApprove: approve,
    onPublish: () => sendReport(false),
    onSelect: select,
    onFollow: () => patch({ follow: !ui.follow }),
    onChange: render,
  });
  const dashboard = createDashboardView({
    root: page.dashboardView,
    onStart: start,
    onApprove: approve,
    onSelect: select,
    onFilter: (filter) => patch({ filter }),
  });
  const profile = createProfileModal({ root: page.profile, onAsk: ask, onClose: () => select(null) });
  const briefing = createBriefingModal({ root: page.briefing, onClose: () => patch({ briefing: false }) });

  function patch(change) {
    Object.assign(ui, change);
    render();
  }

  function select(selectedId) {
    patch({ selectedId });
  }

  function render() {
    const snap = engine.snapshot();
    const isLive = ui.view === 'live';

    setAttr(page.liveView, 'hidden', !isLive);
    setAttr(page.dashboardView, 'hidden', isLive);
    setClass(page.tabLive, isLive ? 'active' : '');
    setClass(page.tabDashboard, isLive ? '' : 'active');
    setClass(page.tabTodo, `todo-tab ${snap.approvalPending ? 'urgent' : ''}`);
    setText(page.todoCount, snap.approvalPending ? 1 : 0);

    if (isLive) live.update(snap, ui);
    else dashboard.update(snap, ui);
    profile.update(ui.selectedId ? engine.agentById.get(ui.selectedId) : null);
    briefing.update(ui.briefing, snap);
  }

  // ── 대표의 행동 ─────────────────────────────────────────
  function start() {
    engine.start();
    patch({ briefing: false, view: 'live' });
    showToast(`07:00 — AI 직원 ${STAFF.length}명이 출근합니다 ✨`);
  }

  function approve() {
    engine.approve();
    render();
    showToast('승인 완료! 제작팀이 바로 움직여요');
  }

  function ask(id) {
    engine.command(`${engine.agentById.get(id).name} 지금 뭐해?`);
    patch({ view: 'live', selectedId: null });
    scrollToCenter(document.getElementById('ceo-console'));
  }

  async function sendReport(auto) {
    patch({ publishBusy: true });
    try {
      const { notion, discord } = await publish(buildReport(engine.snapshot()));
      const parts = [
        notion.ok ? 'Notion 저장 완료' : `Notion ${notion.detail ?? '실패'}`,
        discord.ok ? 'Discord 전송 완료' : `Discord ${discord.detail ?? '실패'}`,
      ];
      const all = notion.ok && discord.ok;
      ui.sent = notion.ok || discord.ok;
      engine.pushLog(
        all ? '📤' : '⚠️',
        `완료 보고 발행${ui.sent ? '' : ' 안 됨'} — ${parts.join(' / ')}`,
        all ? 'mint' : 'lav',
      );
      engine.pushChat('staff', SECRETARY.name, `보고서 발행 결과입니다.\n· ${parts.join('\n· ')}`);
      if (!auto) showToast(ui.sent ? '보고서를 발행했어요' : '발행되지 않았어요 — 연결된 서비스가 없어요');
    } catch (error) {
      ui.sent = false;
      engine.pushLog('⚠️', `완료 보고 발행 실패 — ${error.message}`, 'lav');
      if (!auto) showToast('발행 실패 — 연동 설정을 확인해주세요');
    }
    patch({ publishBusy: false });
  }

  /** 하루가 끝나면 자동으로 한 번 발행한다 */
  function autoPublish() {
    if (engine.dayComplete && !ui.published) {
      ui.published = true;
      sendReport(true);
    }
    if (!engine.dayComplete && engine.running) ui.published = false;
  }

  page.tabLive.addEventListener('click', () => patch({ view: 'live' }));
  page.tabDashboard.addEventListener('click', () => patch({ view: 'dashboard' }));
  page.tabTodo.addEventListener('click', () => {
    patch({ view: 'live' });
    scrollToCenter(document.getElementById('ceo-approval'));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.isComposing) return;
    if (ui.briefing) patch({ briefing: false });
    else if (ui.selectedId) select(null);
  });
  engine.setBriefingHandler(() => {
    ui.briefing = true;
  });

  // ── 루프 ────────────────────────────────────────────────
  let frame = 0;
  let last = null;
  let elapsed = 0;
  let mapVisible = true;

  function loop(now) {
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now;
    engine.tick(dt);
    elapsed += dt;
    if (elapsed >= RENDER_EVERY) {
      elapsed = 0;
      autoPublish();
      render();
    }
    if (ui.view === 'live' && mapVisible) live.paint();
    frame = requestAnimationFrame(loop);
  }

  function setAwake(awake) {
    document.body.classList.toggle('is-asleep', !awake);
    if (awake && !frame) {
      last = null;
      frame = requestAnimationFrame(loop);
    }
    if (!awake && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  render();
  // 블로그 카드(iframe)가 화면 밖이면 시뮬레이션과 애니메이션을 함께 멈춘다
  new IntersectionObserver((entries) => setAwake(entries.at(-1).isIntersecting)).observe(
    document.querySelector('.page-shell'),
  );
  new IntersectionObserver((entries) => {
    mapVisible = entries.at(-1).isIntersecting;
  }).observe(live.viewport);
}
