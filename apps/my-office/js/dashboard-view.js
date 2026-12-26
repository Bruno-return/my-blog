// 대시보드: 지표, 자동화 단계, 연동 목록, 팀 카드, 결재, 브리핑, 결과물 창고

import { COMPANY, PROPOSAL, SAMPLE_OUTPUTS, STORAGE_LINK } from './config.js';
import { STATUS_CLASS, button, el, pixelEmployee, refs, setAttr, setClass, setText } from './dom.js';
import { PHASES } from './game/sim.js';
import { CEO, DEPT_BRIEF, DEPT_LEAD, STAFF } from './game/staff.js';
import { DEPT_ROOMS } from './game/world.js';
import { INTEGRATIONS } from './integrations.js';

const FILTERS = ['전체', '진행 중', '완료', '승인 대기', '연동 대기'];
const storageLink = /^https?:\/\//i.test(STORAGE_LINK) ? STORAGE_LINK : '';

function externalLink(className, ...children) {
  const node = el('a', className, ...children);
  node.href = storageLink;
  node.target = '_blank';
  node.rel = 'noreferrer';
  return node;
}

function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
}

export function createDashboardView({ root, onStart, onApprove, onSelect, onFilter }) {
  const ui = refs(root);

  setText(ui.windowLabel, `🎀 ${COMPANY.windowLabel}`);
  setText(
    ui.heroText,
    `AI는 비서, 결정은 대표님. ${DEPT_ROOMS.length}개 팀 ${STAFF.length}명의 조사부터 제작·저장·브리핑까지 한 흐름으로 관리해요.`,
  );
  setText(ui.metricStaff, STAFF.length);
  setText(ui.score, `${PROPOSAL.score}점`);
  setText(ui.proposalText, PROPOSAL.description);
  PROPOSAL.title.split('\n').forEach((line, i) => {
    if (i) ui.proposalTitle.append(el('br'));
    ui.proposalTitle.append(line);
  });
  setText(
    ui.dashNote,
    `대표 ${CEO.name}(${CEO.callsign}) · AI 직원 ${DEPT_ROOMS.length}개 부서 ${STAFF.length}명 · 이 화면은 라이브 오피스와 같은 상태를 공유해요.`,
  );

  // 자동화 단계
  const flow = PHASES.slice(1, 12).map((item, i) => {
    const mark = el('i', '', '·');
    const row = el('div', 'flow-row', el('span', '', String(i + 1).padStart(2, '0')), el('b', '', item), mark);
    ui.flow.append(row);
    return { row, mark, step: i + 1 };
  });

  // 연동 목록과 보관함
  if (storageLink) {
    ui.integrations.append(
      externalLink('integration-row', el('b', '', '결과물 보관함'), el('span', 'mini-badge mint', '링크 연결')),
    );
    ui.storageHeading.append(externalLink('btn btn-small', '보관함 열기'));
  }
  for (const item of INTEGRATIONS) {
    ui.integrations.append(
      el('div', 'integration-row', el('b', '', item.name), el('span', `mini-badge ${item.tone}`, item.status)),
    );
  }
  for (const item of SAMPLE_OUTPUTS) {
    const dept = DEPT_ROOMS.find((room) => room.id === item.dept)?.name ?? '—';
    ui.outputs.append(
      el(
        'div',
        'result-row',
        el('b', '', item.title),
        el('span', '', dept),
        el('span', 'status-pill done', item.status),
        el('span', '', '—'),
      ),
    );
  }

  // 팀 카드와 필터
  const filters = FILTERS.map((name) => {
    const node = button('', name);
    node.addEventListener('click', () => onFilter(name));
    ui.filters.append(node);
    return { name, node };
  });
  const teams = DEPT_ROOMS.map((room) => {
    const lead = DEPT_LEAD[room.id];
    const dot = el('span', 'status-dot waiting');
    dot.setAttribute('aria-hidden', 'true');
    const pill = el('span', 'status-pill waiting', '대기');
    const card = button(
      'team-card',
      dot,
      el('span', 'mini-pixel', pixelEmployee(lead)),
      el(
        'span',
        'team-copy',
        el('b', '', `${lead.name} · ${room.name}`),
        el('small', '', DEPT_BRIEF[room.id].task),
      ),
      pill,
    );
    card.addEventListener('click', () => onSelect(lead.id));
    ui.teams.append(card);
    return { id: room.id, card, dot, pill };
  });

  ui.start.addEventListener('click', onStart);
  ui.approve.addEventListener('click', onApprove);

  function update(snap, state) {
    setText(ui.start, snap.running ? 'AI 팀원들이 근무 중…' : '오늘 업무 시작하기');
    setAttr(ui.start, 'disabled', snap.running);

    setText(ui.metricDone, snap.stats.done);
    setText(ui.metricWorking, snap.stats.working);
    setText(ui.metricApproval, snap.stats.approval);
    setText(ui.metricBlocked, snap.stats.blocked);

    for (const { row, mark, step } of flow) {
      const past = snap.phaseIndex > step;
      setClass(row, `flow-row ${past ? 'past' : ''}`);
      setText(mark, snap.phaseIndex === step ? '●' : past ? '✓' : '·');
    }

    for (const { name, node } of filters) setClass(node, state.filter === name ? 'active' : '');
    for (const { id, card, dot, pill } of teams) {
      const status = snap.deptStatus[id] ?? '대기';
      setClass(dot, `status-dot ${STATUS_CLASS[status]}`);
      setClass(pill, `status-pill ${STATUS_CLASS[status]}`);
      setText(pill, status);
      setAttr(card, 'hidden', state.filter !== '전체' && state.filter !== status);
    }

    setClass(ui.approve, `btn approve-button ${snap.approved ? 'approved' : ''}`);
    setAttr(ui.approve, 'disabled', !snap.approvalPending);
    setText(
      ui.approve,
      snap.approved ? '승인 완료 · 제작팀 전달됨' : snap.approvalPending ? '이 콘텐츠 승인하기' : '대기 중인 안건 없음',
    );

    setText(ui.briefDate, `${today()} · ${snap.clock} 현재`);
    setText(ui.briefTitle, snap.dayComplete ? '대표님, 오늘 업무가 정리됐어요.' : '대표님, 현재 진행 상황이에요.');
    setText(ui.briefPhase, `${snap.phase} 진행 중 — 완료 ${snap.stats.done}팀`);
    setClass(ui.briefDot, `dot ${snap.approvalPending ? 'yellow' : 'green'}`);
    setText(ui.briefApproval, snap.approvalPending ? 'TOP 1 대표 확인 필요' : '대기 중인 결재 없음');
    setText(
      ui.briefDecision,
      snap.approvalPending
        ? 'TOP 1 콘텐츠를 제작할지 승인해주세요.'
        : snap.approved
          ? '결정 완료! 제작팀이 다음 업무를 진행해요.'
          : '아직 올라온 안건이 없어요.',
    );
  }

  return { update };
}
