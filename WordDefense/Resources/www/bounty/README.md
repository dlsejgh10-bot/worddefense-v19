# Daily bounty — current local implementation

One normal-game boss type is selected per account and KST calendar day. Required kills are1–3; claiming is once per day after the goal is reached. Goals and progress persist with the existing account save. There is no six-boss daily list and no automatic gold per kill.

Gold = round(8000 × boss strength/4 × required kills/3 /100) ×100, capped8000. Strength follows existing normal-game stages10/30/50/75. This combines boss difficulty and required kill count; it is not a fixed reward for a boss type.

| Target | 1 kill | 2 kills | 3 kills |
|---|---:|---:|---:|
| 킹슬라임 |700|1300|2000|
| 킹고블린 |1300|2700|4000|
| 킹골렘 |2000|4000|6000|
| 킹해골 |2700|5300|8000|

Only the final boss portrait/progress/stamp is red; intermediate bosses use navy. Native sprite alpha bounds anchor feet to the portrait bottom; breathing uses a2.8sec cycle. The user-selected closed-mouth hunter avatar unlocks after10 completed daily goals and also breathes. The full profile frame and buttons remain native assets.

Verified KST midnight, all goal sizes, exclusions, duplicate kills/claims, one credit, saved flags,9/10 unlock boundary, breathing transforms, foot edge and phone/tablet/wide screenshots. QA ran in isolated browser contexts, not a live member account. No deployment or APK was created in this batch.
