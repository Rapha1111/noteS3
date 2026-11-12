const courses = [{name:'PRODUIRE',ecues:[
  {name:'PROGB5',coef:2,threshold:8,parts:[['TP condition exam',20],['Moyenne des TP',20],['Exam final',60]]},
  {name:'PROGB6',coef:3,threshold:8,parts:[['TP condition exam',20],['Moyenne des TP',20],['Exam final',60]]},
  {name:'ARCHI',coef:3,threshold:5,parts:[['QCM Moodle',10],['ExamB5',45],['ExamB6',45]]},
  {name:'ALGOTREE',coef:3,threshold:7,parts:[['QCM Moodle',20],['ExamB5',80]]},
  {name:'ALGOGRAPH',coef:3,threshold:8,parts:[['QCM Moodle',20],['ExamB6',80]]}
]}, {name:'CONCEVOIR',ecues:[
  {name:'THLR',coef:1,threshold:7,parts:[['QCM Moodle',15],['TP',20],['QCM en classe',25],['QCM final',40]]},
  {name:'MATH-ASN',coef:2,threshold:7,parts:[['QCM Moodle',20],['CC',30],['Exam',50]]},
  {name:'MATH-PSE',coef:3,threshold:7,parts:[['QCM Moodle',10],['CC1',10],['CC2',30],['Exam',50]]},
  {name:'MATH-AL',coef:5,threshold:7,parts:[['QCM Moodle',20],['CC',30],['Exam',50]]},
  {name:'ELEC',coef:2,threshold:5,parts:[['QCM Moodle',10],['ExamB5',45],['ExamB6',45]]},
  {name:'PHYSIQUE-ELECTRO',coef:1,threshold:5,parts:[['QCM Moodle',10],['Exam',90]]},
  {name:'PHYSIQUE-QUANTIQUE',coef:1,threshold:5,parts:[['QCM Moodle',10],['Exam',90]]}
]}];

const number = value => Number.parseFloat(value);
function gradeFor(ecue){
  const inputs=[...ecue.querySelectorAll('input')];
  const entered=inputs.filter(input=>input.value.trim()!=='');
  if(!entered.length)return null;
  const weighted=entered.reduce((sum,input)=>sum+number(input.value)*Number(input.dataset.weight),0);
  const weight=entered.reduce((sum,input)=>sum+Number(input.dataset.weight),0);
  return {grade:weighted/weight,complete:entered.length===inputs.length};
}
function render(){
  const list=document.querySelector('#ue-list');list.innerHTML='';
  courses.forEach(course=>{
    const card=document.createElement('article');card.className='ue-card';
    const head=document.createElement('div');head.className='ue-head';
    head.innerHTML=`<div><div class="ue-name">${course.name}</div><div class="ue-meta">${course.ecues.length} ECUE · moyenne pondérée</div></div><div class="ue-result"><div class="ue-average" data-ue-average>—<small> /20</small></div><span class="badge pending" data-ue-badge>À compléter</span></div>`;
    card.append(head);
    course.ecues.forEach(item=>{
      const row=document.createElement('section');row.className='ecue';
      row.innerHTML=`<div class="ecue-top"><div><div class="ecue-title">${item.name} <span style="font-weight:500;color:#858b82">· coef ${item.coef}</span></div><div class="ecue-info">Seuil de validation : ${item.threshold}/20</div><div class="minimum-note" data-minimum></div></div><div class="ecue-grade" data-grade>—<small> /20</small><span class="threshold">seuil ${item.threshold}</span></div></div><div class="components">${item.parts.map(([label,weight],partIndex)=>`<div class="component"><label><span>${label}</span><span>${weight}%</span></label><input type="number" min="0" max="20" step="0.25" inputmode="decimal" placeholder="/ 20" aria-label="${item.name} — ${label}, sur 20" data-weight="${weight}" data-key="${course.name}.${item.name}.${partIndex}"></div>`).join('')}</div>`;
      card.append(row);
    });
    list.append(card);
  });
  try {
    const saved=JSON.parse(localStorage.getItem('mes-notes-v1')||'{}');
    list.querySelectorAll('input[data-key]').forEach(input=>{
      if(Object.hasOwn(saved,input.dataset.key)) input.value=saved[input.dataset.key];
    });
  } catch { /* Le calculateur reste utilisable si le stockage local est indisponible. */ }
  list.addEventListener('input',event=>{
    if(!event.target.matches('input'))return;
    update();
    try {
      const saved=JSON.parse(localStorage.getItem('mes-notes-v1')||'{}');
      if(event.target.value.trim()==='') delete saved[event.target.dataset.key];
      else saved[event.target.dataset.key]=event.target.value;
      localStorage.setItem('mes-notes-v1',JSON.stringify(saved));
    } catch { /* Le stockage peut être désactivé par le navigateur. */ }
  });
  document.querySelector('#ue-count').textContent=`${String(courses.length).padStart(2,'0')} UE`;
  update();
}
function update(){
  let knownUE=0,allUEValid=true,anyIncomplete=false,totalWeighted=0,totalCoef=0;
  document.querySelectorAll('.ue-card').forEach((card,index)=>{
    const course=courses[index];let weighted=0,coef=0,allThresholds=true,allComplete=true,hasGrades=false;
    card.querySelectorAll('.ecue').forEach((row,i)=>{
      const result=gradeFor(row),item=course.ecues[i],display=row.querySelector('[data-grade]'),inputs=[...row.querySelectorAll('input')];
      const entered=inputs.filter(input=>input.value.trim()!==''),remainingWeight=inputs.filter(input=>input.value.trim()==='').reduce((s,input)=>s+Number(input.dataset.weight),0);
      const currentWeighted=entered.reduce((s,input)=>s+number(input.value)*Number(input.dataset.weight),0);
      const needed=remainingWeight>0?(item.threshold*100-currentWeighted)/remainingWeight:null;
      const note=row.querySelector('[data-minimum]');
      if(remainingWeight>0){
        note.className='minimum-note';
        if(needed>20)note.textContent='Seuil impossible à atteindre avec les notes restantes.';
        else note.textContent=`Pour atteindre le seuil : vise au moins ${Math.max(0,needed).toFixed(2)}/20 sur chaque note restante.`;
      }else note.textContent='';
      row.classList.toggle('ecue-failed',Boolean(result?.complete&&result.grade<item.threshold));
      if(!result){display.innerHTML=`—<small> /20</small><span class="threshold">seuil ${item.threshold}</span>`;allComplete=false;allThresholds=false;return}
      hasGrades=true;display.innerHTML=`${result.grade.toFixed(2)}<small> /20</small><span class="threshold">seuil ${item.threshold} · ${result.grade>=item.threshold?'atteint':'non atteint'}</span>`;
      if(result.grade<item.threshold)allThresholds=false;
      if(!result.complete)allComplete=false;
      weighted+=result.grade*item.coef;coef+=item.coef;
    });
    const avg=coef?weighted/coef:null,badge=card.querySelector('[data-ue-badge]');
    card.querySelector('[data-ue-average]').innerHTML=avg===null?'—<small> /20</small>':`${avg.toFixed(2)}<small> /20</small>`;
    if(!hasGrades){badge.className='badge pending';badge.textContent='À compléter';allUEValid=false;anyIncomplete=true}
    else if(!allComplete){badge.className='badge pending';badge.textContent='En cours';allUEValid=false;anyIncomplete=true}
    else if(avg<10||!allThresholds){badge.className='badge no';badge.textContent=avg<10?'Moyenne < 10':'Seuil ECUE non atteint';allUEValid=false;knownUE++}
    else{badge.className='badge ok';badge.textContent='UE validée';knownUE++}
    if(avg!==null){totalWeighted+=avg*course.ecues.reduce((s,e)=>s+e.coef,0);totalCoef+=course.ecues.reduce((s,e)=>s+e.coef,0)}
  });
  document.querySelector('#general-average').innerHTML=totalCoef?`${(totalWeighted/totalCoef).toFixed(2)}<small>/20</small>`:'—<small>/20</small>';
  const status=document.querySelector('#semester-status'),detail=document.querySelector('#semester-detail'),mark=document.querySelector('#semester-mark');
  if(!knownUE&&!totalCoef){status.textContent='En attente de tes notes';detail.textContent='Complète les notes pour voir où tu en es.';mark.textContent='…'}
  else if(anyIncomplete||knownUE<courses.length){status.textContent='Semestre en cours';detail.textContent=`${knownUE} UE validée${knownUE>1?'s':''} sur ${courses.length} renseignée${courses.length>1?'s':''} · les autres UE restent à compléter.`;mark.textContent='↗'}
  else if(allUEValid){status.textContent='UE renseignées validées';detail.textContent='Tous les seuils et moyennes des UE renseignées sont atteints.';mark.textContent='✓'}
  else{status.textContent='Validation à surveiller';detail.textContent='Au moins une condition de validation n’est pas remplie.';mark.textContent='!'}
}
render();
