/* V5.17.2 – English reading presentation.
   The original Chinese oracle engine remains the source for card selection,
   guidance choices, safety rules and reading structure.
   This is a separate, original English rendering of the same selected cards
   and guidance intents, NOT a machine translation of the Chinese prose.
   The player's question and journal text are never translated. */
(()=>{
'use strict';
const lenses={pace:'the timing and preparation',resources:'the support and resources available',relation:'communication and personal boundaries',change:'possible changes and transitions',clarity:'what is known and what you feel',risk:'risks and safeguards',stability:'rest and steady routines',opportunity:'new possibilities worth exploring'};
const tagLabels={information:'Check the information before deciding',smallstep:'Try one small, manageable step',time:'Choose a time to review things again',energy:'Make space for your time and energy',resource:'Gather the tools or resources you need',support:'Ask someone reliable for support',communication:'Talk openly about expectations',boundary:'Set a boundary you can maintain',reciprocity:'Notice whether the exchange feels mutual',closure:'Finish what needs to be closed',adapt:'Change one approach that no longer fits',options:'Compare a few realistic alternatives',facts:'Separate facts from assumptions',emotion:'Notice which feelings matter to you',perspective:'Consider another reasonable perspective',constraint:'Identify a limit you need to respect',rest:'Give yourself space to rest',order:'Keep one helpful routine',explore:'Explore one possibility at your pace',inspiration:'Look for inspiration in past interests',prepare:'Get the essentials ready first',recovery:'Protect your room to recover'};
const q3Labels={
review:['When you have time today','After a few days and new experiences','When important new information appears'],
privacy:['Keep these thoughts to yourself for now','Talk with someone you trust','Discuss only what concerns the people involved'],
setback:['Take a little rest before revisiting it','Adjust one thing instead of starting over','Allow yourself to stop if this path no longer fits'],
record:['One fact you understand better now','The reason behind your choice','How you genuinely feel at this moment'],
precedent:['A past attempt that went well','A setback you learned from','How someone else handled a similar situation'],
effort:['Keep the thought without adding a task','Try one small, low-pressure action','Prepare first, then proceed gradually'],
ownership:['Keep the right to decide for yourself','Get agreement before making shared decisions','Accept advice without handing over your choice']};
const q3SpecialMoney=[ 'Decide according to your actual circumstances', 'Check the amounts, responsibilities and risks first', 'Consult qualified advice when useful, but keep the choice yours'];
const outcomes={
general:["A steadier everyday routine","Finishing one important task","More room to choose for yourself"],
love:["Feeling more at ease together","Following through on an important promise","Being able to express a different opinion"],
family:["Less pressure when spending time together","Clearer sharing of household or care duties","Having different opinions heard"],
friends:["Feeling more at ease when staying in touch","Following through on promises to each other","Speaking honestly about differences"],
ambiguous:["Less guessing about the relationship","Clearer expression of the other person's wishes","Keeping your own life in balance"],
partner:["Feeling safer and more at ease together","Completing one shared arrangement","Expressing different opinions comfortably"],
other:["Feeling more comfortable around each other","Understanding important commitments","Having your own needs respected"],
work:["Better practical work results","Clearer responsibilities and work conditions","Making room for both work and life"],
jobchange:["A concrete reply about a suitable role","A clearer understanding of job conditions","Skills or work samples you can carry forward"],
workplace:["Smoother everyday handovers","Clearer directions and responsibilities","Respect even when colleagues disagree"],
skills:["Completing a practical task independently","Explaining what you have learned clearly","Finding motivation to keep learning"],
venture:["Verifiable evidence of customer needs","A more complete estimate of costs","Specific feedback from a small test"],
money:["Essential living costs are covered","Clearer accounts and information","Plans that better match your personal goals"],
budget:["Paying necessary bills on time","Knowing what you can spend each month","Spending that matches your real needs"],
income:["Verifiable payment for your work","Finding demand that fits your abilities","Extra work without disrupting daily life"],
assets:["Clearer purpose and timing for funds","Transparent risks and fees","A plan aligned with long-term needs"],
security:["A stable source for basic expenses","Clearer understanding of coverage gaps","A backup plan for unexpected costs"],
self:["Understanding your own feelings better","Finishing something personally meaningful","Less pressure from other people's expectations"],
emotion:["Being able to name your feelings","Having one more way to handle pressure","Emotions taking up less of your whole day"],
values:["Choosing in line with your values","Knowing which abilities you admire","Letting outside opinions matter a little less"],
direction:["Learning about another way of living","Completing one realistic exploration step","Knowing what really matters to you"],
balance:["Having more genuine rest time","Completing an important everyday task","Being able to decline extra demands"]};
const keep={
general:['Time for rest','The steadiness you already have','The right to make your own choices'],
love:['Your personal life','Mutual respect','Reliable support'],
family:['Your own rest time','Family members’ freedom to choose','Necessary care arrangements'],
friends:['Your private life','Mutual respect','Kindness without expecting repayment'],
ambiguous:['Time for ordinary life','Not forcing either person','Your emotional steadiness'],
partner:['Time alone','Mutual respect','A stable everyday life'],
other:['Room for your personal life','Clear responsibilities and boundaries','A safe environment'],
work:['Basic income security','Your personal rest time','Professional principles'],
jobchange:['Essential living expenses','Reasonable working hours','Room for long-term growth'],
workplace:['Your time after work','Fair workplace rights','Professional cooperation'],
skills:['Time for ordinary living','Affordable learning costs','Freedom to choose your learning direction'],
venture:['Basic living security','Legal and contractual obligations','An affordable financial limit'],
money:['Emergency savings','Control over your personal money','Essential quality of life'],
budget:['Essential living expenses','Emergency reserves','Room for modest recreation'],
income:['Your existing income for essentials','Rest and family time','Reasonable labor rights'],
assets:['Emergency reserves','Necessary living expenses','The freedom to decide for yourself'],
security:['Necessary living expenses','Savings you can access quickly','Personal financial independence'],
self:['Rest for body and mind','The right to choose','Supportive relationships'],
emotion:['Quiet rest time','Room not to explain yourself','Relationships where you can ask for help safely'],
values:['Self-respect','Freedom to choose','Rest without having to prove your worth'],
direction:['Basic living security','The right to decide for yourself','Important relationships and support'],
balance:['Time for sleep','Necessary work and life security','Your personal time']};
const moneyScopes=new Set(['money','budget','assets','security']);
function third(q,scope){const id=(q.bankId||'').split('-q3-').pop();
 let labels=q3Labels[id];
 if(id==='outcome')labels=outcomes[scope]||outcomes.general;
 if(id==='limit')labels=keep[scope]||keep.general;
 if(id==='ownership'&&moneyScopes.has(scope))labels=q3SpecialMoney;
 const titles={outcome:'What change would tell you something is moving forward?',review:'When would you like to revisit this thought?',privacy:'Who would you feel comfortable sharing this with?',limit:'What would you most want to protect?',setback:'If things go differently than expected, how might you reassess?',record:'What would you like to remember about today?',precedent:'What past experience could offer a useful clue?',effort:'How much energy would you like to devote to this?',ownership:'How would you like decisions to be made?'};
 return {text:titles[id]||'What matters most for your next step?',labels:labels||q.options.map((_,i)=>['Observe','Consider','Choose'][i]||'Explore')};
}
function guide(q,topicLabel,scope){
 const topic=topicLabel||'this situation';
 if(q.kind==='five-closing')return third(q,scope);
 if((q.bankId||'').includes('-q1-'))return {text:`Meow—what part of ${topic.toLowerCase()} would you most like to explore?`,labels:q.options.map(o=>'Explore '+(lenses[o.tag]||'this part of the situation'))};
 const name=lenses[q.sourceKind||q.lens]||'this situation';
 return {text:`What feels most important to consider about ${name}?`,labels:q.options.map(o=>tagLabels[o.tag]||'Consider a useful next step')};
}
const roles={
'此刻的提醒':'A message for this moment','背景與現況':'Background and context','關鍵影響':'Key influence','可探索的方向':'A direction to explore','問題核心':'The central question','可運用的助力':'Available support','值得檢視的風險':'A risk to examine','可能的背景因素':'Possible background factors','下一步方向':'A possible next step','主題牌':'Main symbol','啟示牌':'Companion symbol'};
function role(zh){return roles[zh]||'A perspective';}
const topicLabels={general:'Everyday life',love:'Relationships',work:'Work and career',money:'Money and resources',self:'Inner life'};
const openings=[
'Meow. I have set the cards out like little footprints. They offer possibilities to reflect on—not a prediction of what must happen.',
'I was watching the light move across the windowsill when these cards caught my eye. Let us look at what each one might bring to your question.',
'There is no need to rush toward an answer. We can sit with these symbols for a moment, like a cat listening at an open window.'
];
function reading(cards,reading,topic,guideQuestions,answers,roleNames,scope=topic){
 const center=cards.length===5?cards[0]:cards[cards.length-1];
 const title='A little perspective · '+center.name;
 const intro=openings[(center.id+cards.length)%openings.length];
 const blocks=[{kind:'opening',text:intro}];
 const selected=guideQuestions.slice(0,2).map((q,i)=>q?.options?.find(o=>o.id===answers[i])).filter(Boolean);
 const guideLenses=selected.map(o=>lenses[o.tag]||tagLabels[o.tag]).filter(Boolean);
 if(guideLenses.length)blocks.push({kind:'reason',text:'You chose to explore '+guideLenses.join(' and ')+'. Keep that intention nearby while reading; it belongs to you, not to the cards.'});
 const thirdQ=guideQuestions?.[2];
 const thirdAnswer=thirdQ?.options?.find(o=>o.id===answers?.[2]);
 if(thirdQ&&thirdAnswer){
  const translatedThird=third(thirdQ,scope);
  const optionIndex=thirdQ.options.indexOf(thirdAnswer);
  const chosen=translatedThird.labels[optionIndex];
  if(chosen)blocks.push({kind:'reason',text:'For your additional question, you chose: '+chosen+'. You can treat that as another useful boundary or possibility to keep in view.'});
 }
 for(let i=0;i<cards.length;i++){
  const c=cards[i],position=role(roleNames[i]);
  let detail='';
  if(cards.length===5&&i===2)detail=c.caution;
  else if(cards.length===3&&i===1)detail=c.synthesis;
  else if(i===cards.length-1)detail=c.positive;
  else detail=c.synthesis;
  blocks.push({kind:'card',label:position+' · '+c.name,text:detail});
 }
 const focus=guideLenses[0]||'your own priorities';
 let next='My small suggestion: take one realistic, low-pressure step connected to '+focus+'. Check the facts, respect your limits, and leave yourself room to change course.';
 if(topic==='money')next='For money-related choices, check the actual figures, terms and risks. A card cannot verify financial facts; use reliable information and keep the decision yours.';
 else if(topic==='love')next='When relationships are involved, gentle and clear communication can help. The cards cannot tell you what another person thinks; their words and actions matter more.';
 else if(topic==='self')next='You do not have to turn every feeling into a task. A moment of quiet, or one small act of care, can be enough for today.';
 blocks.push({kind:'next',text:next});
 return {title,blocks,topic:topicLabels[topic]||'Your question',disclaimer:'For personal reflection only. This reading cannot reveal another person’s thoughts or replace facts and professional advice.'};
}
window.__catReadingEn={guide,reading,role};
})();
