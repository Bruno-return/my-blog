// 라이브 화면: 재생 막대, 대표 지시창, 결재 카드, 피드, 직원 명단

import { COMPANY, PROPOSAL } from './config.js';
import { STATUS_CLASS, button, el, refs, setAttr, setClass, setText, syncList } from './dom.js';
import { createOfficeWorld } from './game/office-world.js';
import { PHASES } from './game/sim.js';
import { APPROVER_NAMES, STAFF, withSubject } from './game/staff.js';
import { DEPT_ROOMS, roomOf } from './game/world.js';

const QUICK_ORDERS = [
  { label: '현황 보고', command: '현황 보고해줘' },
  { label: '왜 늦어져?', command: '왜 늦어지고 있어?' },
  { label: '회의 소집', command: '전 부서 회의 소집' },
  { label: '지금 브리핑', command: '지금 브리핑 올라와' },
  { label: '집중 모드', command: '집중 모드' },
  { label: '속도 올려', command: '속도 좀 올려줘' },
];

function createFeedItem(entry) {
  return el('li', entry.tone, el('b', '', entry.time), el('i', '', entry.icon), el('span', '', entry.text));
}

function createChatLine(entry) {
  return el(
    'div',
    `console-line ${entry.from}`,
    el('b', '', entry.from === 'ceo' ? '대표님' : entry.name),
    el('p', '', entry.text),
    el('small', '', entry.time),
  );
}

export function createLiveView({ root, engine, onStart, onApprove, onPublish, onSelect, onFollow, onChange }) {
  const ui = refs(root);
  const speedButtons = [...root.querySelectorAll('[data-speed]')];
  const world = createOfficeWorld({ engine, viewport: ui.viewport, onSelect });
  const feedNodes = new Map();
  const chatNodes = new Map();
  const chips = new Map();
  const deptDots = new Map();
  let lastChat = null;

  // 바뀌지 않는 글
  setText(ui.staffCount, STAFF.length);
  setText(ui.titlePrefix, COMPANY.titlePrefix);
  setText(ui.titleAccent, COMPANY.titleAccent);
  setText(ui.proposalBadge, `TOP 1 제안 · ${PROPOSAL.score}점`);
  setText(ui.proposalTitle, PROPOSAL.title.replace(/\s*\n\s*/g, ' '));
  setText(ui.proposalWaiting, `회의실에서 ${withSubject(APPROVER_NAMES)} 대표님을 기다리고 있어요.`);
  ui.proposalReasons.append(...PROPOSAL.reasons.map((reason) => el('span', '', reason)));

  for (const room of DEPT_ROOMS) {
    const dot = el('i', 'rm-dot waiting');
    deptDots.set(room.id, dot);
    const list = el('div', 'roster-chips');
    for (const seed of STAFF.filter((s) => s.deptId === room.id)) {
      const mark = el('i');
      mark.style.background = seed.shirt;
      mark.style.borderColor = seed.hair;
      const status = el('small', '', '출근 전');
      const chip = button('roster-chip', mark, seed.name, status);
      chip.addEventListener('click', () => onSelect(seed.id));
      chips.set(seed.id, { chip, status });
      list.append(chip);
    }
    ui.roster.append(el('div', 'roster-dept', el('p', '', el('b', '', `${room.icon} ${room.name}`), dot), list));
  }

  function send(text) {
    const value = text.trim();
    if (!value) return;
    engine.command(value);
    ui.input.value = '';
    onChange();
  }

  for (const order of QUICK_ORDERS) {
    const node = button('', order.label);
    node.addEventListener('click', () => send(order.command));
    ui.quick.append(node);
  }
  ui.form.addEventListener('submit', (event) => {
    event.preventDefault();
    send(ui.input.value);
  });

  ui.start.addEventListener('click', onStart);
  ui.approve.addEventListener('click', onApprove);
  ui.publish.addEventListener('click', onPublish);
  ui.follow.addEventListener('click', onFollow);
  ui.pause.addEventListener('click', () => {
    engine.togglePause();
    onChange();
  });
  ui.skip.addEventListener('click', () => {
    engine.skipToDecision();
    onChange();
  });
  for (const node of speedButtons) {
    node.addEventListener('click', () => {
      engine.setSpeed(Number(node.dataset.speed));
      onChange();
    });
  }

  function updateBar(snap, state) {
    const progress = Math.round((snap.phaseIndex / (PHASES.length - 1)) * 100);
    const onDuty = engine.agents.filter((agent) => agent.status !== '출근 전').length;

    setText(ui.clock, snap.clock);
    setText(ui.phase, snap.phase);
    setText(ui.start, snap.running ? '직원들이 일하는 중…' : snap.dayComplete ? '다시 출근시키기' : '오늘 업무 시작하기');
    setAttr(ui.start, 'disabled', snap.running);
    setText(ui.pause, snap.paused ? '▶ 재생' : '⏸ 일시정지');
    for (const node of speedButtons) {
      setClass(node, !snap.turbo && snap.speed === Number(node.dataset.speed) ? 'on' : '');
    }
    setText(ui.skip, snap.turbo ? '건너뛰는 중…' : '⏭ 결정까지');
    setClass(ui.skip, `skip ${snap.turbo ? 'on' : ''}`);
    setAttr(ui.skip, 'disabled', !snap.running || snap.approvalPending);
    setText(ui.follow, `🎥 자동 추적 ${state.follow ? 'ON' : 'OFF'}`);
    setClass(ui.follow, `btn btn-ghost ${state.follow ? 'on' : ''}`);
    setText(ui.publish, state.publishBusy ? '발행 중…' : '📤 보고 발행');
    setClass(ui.publish, `btn btn-ghost publish-btn ${state.sent ? 'sent' : ''}`);
    setAttr(ui.publish, 'disabled', state.publishBusy);
    setText(ui.progressText, `${snap.phase} · ${progress}%`);
    setAttr(ui.progressBar, 'style', `width: ${progress}%`);
    setText(ui.onDuty, `근무 ${onDuty}`);
    setText(ui.countDone, `완료 ${snap.stats.done}`);
    setText(ui.countWorking, `진행 ${snap.stats.working}`);
    setText(ui.countBlocked, `연동대기 ${snap.stats.blocked}`);
  }

  function updateConsole(snap) {
    setText(ui.focusBadge, snap.focusMode ? '집중 모드 ON' : '평시 운영');
    setClass(ui.focusBadge, `mini-badge ${snap.focusMode ? 'yellow' : 'mint'}`);
    setAttr(ui.orderBadge, 'hidden', !snap.busyWithOrder);

    syncList(ui.chat, chatNodes, snap.chat, createChatLine);
    const latest = snap.chat.at(-1) ?? null;
    if (latest !== lastChat) {
      lastChat = latest;
      ui.chat.scrollTop = ui.chat.scrollHeight;
    }
  }

  function updateApproval(snap) {
    setAttr(ui.approvalPending, 'hidden', !snap.approvalPending);
    setAttr(ui.approvalIdle, 'hidden', snap.approvalPending);
    setText(ui.approvalBadge, snap.approved ? '오늘 결재 완료' : '결재 대기 없음');
    setText(ui.approvalTitle, snap.approved ? '승인하신 안으로 제작 중이에요' : '아직 올라온 안건이 없어요');
    setText(
      ui.approvalText,
      snap.approved
        ? '대표 승인 이후 원고 → 제작 → 보관까지 이어집니다.'
        : `업무를 시작하면 ${withSubject(roomOf('strategy1').name)} TOP 3를 회의실로 올려요.`,
    );
  }

  function update(snap, state) {
    updateBar(snap, state);
    updateConsole(snap);
    updateApproval(snap);

    setAttr(ui.meeting, 'hidden', !snap.meetingTitle);
    if (snap.meetingTitle) setText(ui.meeting, `💬 회의 진행 중 — ${snap.meetingTitle}`);
    syncList(ui.feed, feedNodes, snap.log, createFeedItem);

    for (const [id, dot] of deptDots) setClass(dot, `rm-dot ${STATUS_CLASS[snap.deptStatus[id] ?? '대기']}`);
    for (const [id, { chip, status }] of chips) {
      setClass(chip, `roster-chip ${state.selectedId === id ? 'on' : ''}`);
      setText(status, engine.agentById.get(id)?.status ?? '출근 전');
    }
    world.update(snap, state);
  }

  return { update, paint: world.paint, viewport: ui.viewport };
}
