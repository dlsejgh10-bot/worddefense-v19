/* 12/10 제물보스(심연의 발록) 교체용 설정. 그림은 아래 파일만 바꾸면 되고, 이름은 여기 한 줄만 바꾸면 됨.
   - boss:     combat/altar/altar-boss.png          (전투 보스 그림, 투명 배경 PNG)
   - portrait: combat/altar/altar-boss-portrait.png (프사 · 10회 처치 보상, 정사각형)
   - altar:    combat/altar/altar.png               (맵 제단 그림, 정사각형)
   지금 그림은 모두 임시. 이름은 보스 체력바·적 정보 창·제단 창·프사 이름에 같이 쓰임. */
window.WD_ALTAR_BOSS = {
  name: '고대의 군주',   /* 12/11 사용자 지시: 제물군주 → 고대의 군주 */ //   /* 12/11 사용자 지시: 제물군주 */
  boss: 'combat/altar/lord/idle.png?v=3',   /* 12/11 사용자 시안 1번 = 평소 */
  skill: 'combat/altar/lord/skill.png?v=3',
  eye: [.686, .328, .761, .337],        /* 12/11 눈 위치 (그림 비율, 왼눈 x,y 오른눈 x,y) */
  skillEye: [.709, .459, .770, .471],   /* 12/11 사용자 시안 5번 = 스킬 쓸 때 (세 스킬 공통) */
  portrait: 'combat/altar/lord/portrait.png?v=3',   /* 12/11 사용자 지시: 제물군주 프사 = 평소 그림 상반신 */
  altar: 'combat/altar/altar.png?v=3'
};
