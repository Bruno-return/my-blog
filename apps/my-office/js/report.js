// 라이브 오피스의 하루 결과를 보고서 객체로 바꾼다. 실제 발행은 integrations.js가 맡는다.
import { COMPANY } from './config.js';
import { BLOCK_NEED, DEPT_BRIEF } from './game/staff.js';
import { roomOf } from './game/world.js';

export function buildReport(snap) {
  const entries = Object.entries(snap.deptStatus);

  const highlights = entries
    .filter(([, status]) => status === '완료')
    .map(([dept]) => `${roomOf(dept).name} — ${DEPT_BRIEF[dept]?.report ?? '완료'}`);

  const risks = entries
    .filter(([, status]) => status === '연동 대기')
    .map(([dept]) => `${roomOf(dept).name} — ${BLOCK_NEED[dept] ?? '외부 연동'} 대기로 오늘 진행 불가`);

  const decisions = snap.approved
    ? ['TOP 1 콘텐츠 제작 승인 — 대본·제작까지 진행 완료']
    : snap.approvalPending
      ? ['TOP 1 콘텐츠 승인 여부 (결재 대기 중)']
      : ['오늘 대표 결재 안건 없음'];

  const next = [
    ...risks.map((risk) => `${risk.split(' — ')[0]}: 연동 완료되면 즉시 재가동`),
    snap.approved ? '제작된 콘텐츠 업로드 및 성과 기록' : 'TOP 3 재검토',
  ];

  return {
    title: `${snap.clock} ${COMPANY.reportName} 일일 브리핑`,
    clock: snap.clock,
    phase: snap.phase,
    counts: {
      total: entries.length,
      done: snap.stats.done,
      working: snap.stats.working,
      approval: snap.stats.approval,
      blocked: snap.stats.blocked,
    },
    highlights,
    decisions,
    risks,
    next,
    log: [...snap.log].reverse().map((entry) => ({ time: entry.time, text: `${entry.icon} ${entry.text}` })),
  };
}
