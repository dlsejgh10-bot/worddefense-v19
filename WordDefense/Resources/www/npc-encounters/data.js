(function(root){'use strict';
 const pools={"success": ["됐어 / 뭘 그렇게 놀라", "박수 안 치냐", "아까 의심한 거 다 봤다", "성공했으니까 아까 실패한 건 잊어", "내가 뭐랬냐 / 아무 말 안 했다고?", "감사는 골드로 받는다", "됐네 / 이제 웃어도 돼", "봤냐 / 이래서 내가 아직 장사한다", "잘 나왔네 / 기분 좋을 때 한 번 더 누르든가", "너 나한테 맡기길 잘했어 / 다른 데 갔으면 똑같이 됐겠지만", "성공이다 / 아까 욕한 거 취소해", "입 벌리지 마 / 불똥 들어간다", "사진 찍어도 돼 / 얼굴은 돈 받고", "됐어 / 못 믿겠으면 다시 두드려 줄까", "이제 가 봐 / 나 잘 때 네 얼굴 보일 것 같아", "좋아하지 마 / 다음 것도 될 줄 안다", "됐지? / 이제 네가 잘하면 된다", "내 솜씨 어디 안 간다 / 가끔 좀 멀리 갈 뿐이지", "손님이 운이 좋네 / 내가 오늘 출근해서", "야 이거 봐라 / 아니다 만지지는 말고", "이 정도면 됐어 / 네가 나보다 잘 알겠냐", "이 검 팔 생각 없냐 / 네가 낸 돈보단 싸게 살 건데", "이걸로 어디 가서 맞고 오면 / 우리 가게 이름은 말하지 마", "돈값 하네 / 누가 보면 내가 공짜로 해 준 줄 알겠다", "성공했어 / 아까 사장 나오라던 놈 아직 있냐", "오늘 잘 풀리네 / 손님 지갑도 잘 풀리고", "내가 해냈다 / 네가 한 건 버튼 누른 거고", "웃으니까 보기 좋네 / 다음에도 그렇게 웃어 봐", "잘 챙겨 가 / 두고 가면 내 거다", "됐어 다음 / 아직 돈 남았잖아"], "failure": ["실패했네 / 그래서?", "뭘 봐 / 내가 누르랬냐?", "강화석 돌려달라고? / 이미 뜨거워서 못 만져", "실패가 아니라 / 성공을 안 한 거다", "불만 있으면 말해 / 고칠 생각은 없고", "신고해 / 경비대장도 여기서 터졌다", "환불? / 우리 가게에 없는 단어다", "표정 풀어 / 누가 보면 내가 네 돈 쓴 줄 알겠다", "후기 남긴다고? / 글 쓸 힘은 남았나 보군", "다음 손님! / 너밖에 없어도 다음 손님!", "사장 나오라고? / 내가 사장인데", "검은 멀쩡하잖아 / 네 지갑은 내가 못 고쳐", "아까 설명했잖아 / 안 했으면 지금 한 걸로 하고", "내 탓이라고? / 망치는 내가 쳤지 버튼은 네가 눌렀고", "노려보면 뭐 / 성공으로 바뀌냐", "영수증 필요해? / 실패했다는 증거는 남겨 줄게", "서비스 달라고? / 방금 욕은 공짜로 들어줬잖아", "오늘 장사 끝났냐고? / 네 돈 떨어지면 끝나지", "내가 실패한 게 아니고 / 네 검이 버틴 거다", "문 세게 닫지 마 / 저것도 네 강화비로 고친 거다", "불 좀 꺼 달라고? / 네 속은 내가 못 꺼", "강화석이 어디 갔냐고? / 나도 같이 보고 있었잖아", "다른 데 간다고? / 길은 안 막는다", "조용히 좀 해 / 다음 실패 소리 안 들리잖아", "한 번만 더 해 달라고? / 골드부터 한 번 더 내고", "내가 웃었냐? / 원래 이렇게 생겼다", "실패 확률도 샀다고 생각해 / 아주 제대로 뽑았네", "손님 진정해 / 망치는 내가 들고 있잖아", "아직도 여기 있었냐 / 난 다음 강화 기다리는 줄 알았지", "위로라도 해 달라고? / 검 안 부러졌네 축하해"]};
 // Each sword starts at +0; successful enhancement raises it once and failures keep its level.
 function successCount(state){
  let levels=0;for(let i=0;i<9;i++){const lv=Number(state?.swords?.[i]?.lv);if(Number.isFinite(lv))levels+=Math.max(0,Math.min(20,Math.floor(lv)));}
  const saved=Number(state?.smith?.successes);return Math.max(Number.isFinite(saved)?Math.max(0,Math.floor(saved)):0,levels);
 }
 function record(state,ok,to,random=Math.random){
  const stats=state.smith||(state.smith={attempts:0,successes:0});
  stats.attempts=(stats.attempts|0)+1;if(ok)stats.successes=(stats.successes|0)+1;stats.successes=successCount(state);
  if(!ok&&!stats.firstFailure){stats.firstFailure=true;return 'smithFirstFailure';}
  if(ok&&to>=8&&!stats.firstEight){stats.firstEight=true;return 'smithFirstEight';}
  if(stats.attempts%5!==0)return null;
  const kind=ok?'success':'failure',pool=pools[kind],key='last_'+kind;
  let index=Math.floor(random()*pool.length);if(index===stats[key])index=(index+1)%pool.length;
  stats[key]=index;const id='SM'+stats.attempts;
  const entries=state.smithLines||(state.smithLines={});entries[id]=pool[index];return id;
 }
 root.WDNpcData={pools,record,successCount};if(typeof module!=='undefined')module.exports=root.WDNpcData;
})(typeof window==='undefined'?globalThis:window);
