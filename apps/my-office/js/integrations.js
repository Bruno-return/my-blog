// 외부 서비스를 붙일 자리. 지금은 아무 데도 연결하지 않으며, 요청도 보내지 않는다.
//
// 나중에 진짜로 연결할 때는 이 파일의 INTEGRATIONS와 publish()만 바꾸면 된다.
// 주의: 이 폴더의 파일은 누구나 볼 수 있다. 토큰이나 웹훅 주소 같은 비밀 값을 여기에
// 적으면 그대로 공개된다. 비밀 값을 보관하고 대신 요청해 줄 서버를 따로 두어야 한다.

/** 대시보드 integrations.link에 보이는 목록. tone은 배지 색(mint, yellow, lav) */
export const INTEGRATIONS = [
  { name: 'Notion 저장', status: '키 미설정', tone: 'lav' },
  { name: 'Discord 전송', status: '웹훅 미설정', tone: 'lav' },
  { name: 'Instagram', status: '필요: Meta 비즈니스 앱 + 장기 액세스 토큰', tone: 'lav' },
  { name: 'Gmail', status: '필요: Google OAuth 클라이언트 + 리프레시 토큰', tone: 'lav' },
  { name: '재무 파일', status: '필요: 대표가 현황 파일 업로드', tone: 'lav' },
];

/**
 * 보고서 발행. 껍데기라서 보고서를 어디로도 보내지 않고 항상 "연동 없음"을 돌려준다.
 * 연결한 뒤에는 인자로 buildReport()의 결과를 받아 같은 모양으로 답하면 된다.
 */
export async function publish() {
  return {
    notion: { ok: false, status: 'unconfigured', detail: '연동 없음' },
    discord: { ok: false, status: 'unconfigured', detail: '연동 없음' },
  };
}
