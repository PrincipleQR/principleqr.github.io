'use strict';
const banks = window.TIKU_DATA;
const $ = selector => document.querySelector(selector);
const header = $('header'), main = $('main'), modal = $('dialog');
const paths = {
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
 wrong:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M4 18q0-2 3-2h12M10 7l5 5m0-5-5 5',
 star:'M12 2.7 15 9l7 .9-5 4.9 1.2 6.9-6.2-3.4-6.2 3.4L7 14.8 2 9.9 9 9Z',
 box:'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',
 moon:'M21 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',
 sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 date:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h1m3 0h1m3 0h1',
 pc:'M2 5q0-1 1-1h18q1 0 1 1v12H2zM8 21h8m-4-4v4M9 8l-3 2.5L9 13m6-5 3 2.5-3 2.5',
 flag:'M5 22V3m0 1c5-5 9 5 16 0v11c-7 5-11-5-16 0',
 english:'M2 20 8 4l6 16M5 14h6m5-3q6-3 6 2v7m0-5q-8 0-6 4 2 3 6-1',
 math:'M4 18v-5a8 8 0 0 0 8-8V3m-8 7h11M14 14l7 7m0-7-7 7',
 arrow:'M4 12h16m-6-6 6 6-6 6', back:'M20 12H4m6-6-6 6 6 6',
 close:'M6 6l12 12M6 18 18 6', check:'m4 13 5 5L20 6',
 clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m9-5v5l4 2',
 down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 up:'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
 search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6',
 book:'M2 4q5-2 10 2 5-4 10-2v15q-5-2-10 2-5-4-10-2zM12 6v15',
 edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn = (act, label, cls='', title='', disabled=false) =>
 `<button data-act="${act}" class="${cls}" ${title ? 'title="'+title+'" aria-label="'+title+'"' : ''} ${disabled?'disabled':''}>${label}</button>`;
const tabs = ['学习首页','错题本','收藏夹'], tabIcons=['home','wrong','star'];
const subjects=['pc','flag','english','math'], modes=['练习模式','背题模式','自测模式'];
const scopes=['全部题目','仅看未做','仅看错题','仅看收藏'];
const letters='ABCDEF', key='juchuang.progress.v1';
const all=banks.flatMap(b=>b.questions);
const byId = new Map(all.map(q=>[q.id,q]));
const empty = () => ({version:1,theme:'light',list:false,active:0,records:{},stars:{},sessions:{}});
let db=empty(), tab=0, sid=0, run=null, timer, storageError=false;
const bank=()=>banks[sid];
const current=()=>byId.get(run.ids[run.pos]);
const isTest=()=>run?.mode===2 && !run.review;
const has=(obj,id)=>Object.hasOwn(obj,id);
const answered=v=>typeof v==='string' && v.trim().length>0;
const correct=(q,v)=>!q.options.length ? null : v===q.answer;
const rate=(n,total)=>total?Number((n/total*100).toFixed(1))+'%':'0%';
function clock(ms){
 const secs=Math.floor(ms/1000), hours=Math.floor(secs/3600);
 return [...(hours?[hours]:[]),Math.floor(secs/60)%60,secs%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const elapsed=()=>run.spent+(run.since ? Date.now()-run.since : 0);

function toast(message){
 $('#toast').textContent=message;
 clearTimeout(timer);
 timer=setTimeout(()=>$('#toast').textContent='',3600);
}
function save(){
 try { localStorage.setItem(key,JSON.stringify(db)); }
 catch { toast('浏览器无法保存进度，请及时导出备份'); }
}
function stats(rows){
 let done=0, wrong=0, stars=0;
 for(const {id} of rows){
   if(db.records[id]){done++; if(!db.records[id].ok) wrong++;}
   if(db.stars[id]) stars++;
 }
 return {done,wrong,stars,accuracy:rate(done-wrong,done)};
}
function topbar(){
 const dark=db.theme==='dark';
 document.documentElement.dataset.theme=db.theme;
 header.innerHTML=`<div class="wrap top">
 ${btn('home','<img src="logo.svg" alt="">专升本题库<span>福建省理工类</span>','brand')}
 <nav>${tabs.map((t,i)=>btn('tab:'+i,icon(tabIcons[i])+t,tab===i?'active':'')).join('')}</nav>
 <div class="tools">${btn('manage',icon('box')+'<span>进度管理</span>','','管理进度')}
 ${btn('theme',icon(dark?'sun':'moon'),'square',dark?'切换浅色主题':'切换深色主题')}</div></div>`;
}
function pause(){
 if(run?.since){run.spent=elapsed();run.since=0;save();}
}
function home(t=0){
 pause();run=null; tab=t;topbar();
 const s=stats(all);
 const date=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
 const metrics=[['已做题数',s.done+'<small> / 2,253</small>'],['正确率',s.accuracy],['错题数',s.wrong],['收藏数',s.stars]];
 const total=t===1?s.wrong:s.stars;
 main.innerHTML=`<section class="hero">
 <div class="row"><h1>${t?tabs[t]:'学习总览'}</h1><span>${icon('date')}${date}</span></div>
 ${t?`<p>共 <b>${total}</b> 道${t===1?'错题，重新答对后将自动移出错题本。':'收藏题，点击星标即可取消收藏。'}</p>`:
 '<div class="metrics">'+metrics.map(([name,v])=>`<div><b>${v}</b>${name}</div>`).join('')+'</div>'}</section>
 <div class="sectionHead row"><h2>${t?'按科目复习':'我的科目'}</h2>
 <div class="toggle">${btn('grid',icon('grid'),db.list?'':'active','卡片视图')}${btn('list',icon('list'),db.list?'active':'','列表视图')}</div></div>
 <div class="cards ${db.list?'stack':''}">${banks.map(card).join('')}</div>
 <footer>${icon('check')} 进度保存在当前浏览器，建议定期导出备份</footer>`;
 window.scrollTo(0,0);
}
function card(b,i){
 const n=b.questions.length, s=stats(b.questions), session=db.sessions[i];
 const amount=tab===1?s.wrong:tab===2?s.stars:n;
 const action=tab?(tab===1?'复习错题':'查看收藏'):session?.mode===2&&!session.review?'继续自测':session||s.done?'继续刷题':'开始刷题';
 return `<article class="panel subject c${i}">
 <div class="row summary"><div class="tile">${icon(subjects[i])}</div>
 <div><h3>${b.name}</h3><span>${tab?amount+' 道'+(tab===1?'错题':'收藏题'):'共 '+n+' 题　·　'+b.chapters.length+' 个章节'}</span></div>
 ${btn('open:'+i,action+icon('arrow'),'primary','',!amount)}</div>
 <div class="details"><div class="data">
 ${[['已做',s.done],['正确率',s.accuracy],['错题',s.wrong],['收藏',s.stars]].map(([name,v],k)=>
 btn('metric:'+i+':'+k,name+'<b>'+v+'</b>','','查看'+name+(k===1?'统计':'题目'),k<2)).join('')}
 </div><div class="bar"><i style="width:${s.done/n*100}%"></i></div></div></article>`;
}
function matches(q,f){
 if(f.chapter && q.chapter!==f.chapter || f.type && q.type!==f.type) return false;
 if(f.scope===1&&db.records[q.id] || f.scope===2&&db.records[q.id]?.ok!==false || f.scope===3&&!db.stars[q.id]) return false;
 if(!f.word) return true;
 const text=[q.title,q.material,...q.options].join(' ').replace(/<img[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
 return text.toLowerCase().includes(f.word.toLowerCase());
}
function order(rows,random){
 if(!random) return rows.map(q=>q.id);
 const groups=new Map();
 for(const q of rows){
   const k=q.group?'group'+q.group:q.id;
   if(!groups.has(k)) groups.set(k,[]);
   groups.get(k).push(q.id);
 }
 const a=[...groups.values()];
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
 }
 return a.flat();
}
function start(f={},at=0){
 const filter={chapter:0,type:'',word:'',scope:0,random:false,...f};
 const ids=order(bank().questions.filter(q=>matches(q,filter)),filter.random);
 const pos=Math.max(0,ids.indexOf(at));
 run={...filter,ids,pos,drafts:{},grades:{},shown:{},mode:f.mode||0,review:false,spent:0,since:0};
 if(isTest()&&ids.length) run.since=Date.now();
 db.sessions[sid]=run; save(); page();
}
function settings(){
 const {chapter,type,scope,random,word,mode}=run;
 return {chapter,type,scope,random,word,mode};
}
function enter(i,scope=0){
 pause();sid=i; db.active=i;
 run=db.sessions[i];
 if(scope&&isTest()&&run.ids.length){
   if(!confirm('进入复习会结束该科未交卷的自测，是否继续？')){
     run=null;home(tab);return;
   }
 }
 if(scope) start({scope});
 else if(!run || !run.ids.length) start();
 else {
   if(isTest())run.since=Date.now();
   save();page();
 }
}
function select(name,label,items,value){
 return `<select aria-label="${label}" id="${name}">${items.map(([k,v])=>`<option value="${esc(k)}" ${k===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
}
function page(){
 topbar();
 const b=bank(), f=run;
 const types=[...new Set(b.questions.map(q=>q.type))];
 main.innerHTML=`<div class="studyHead row">
 ${btn('home',icon('back'),'square','返回首页')}
 ${select('subject','切换科目',banks.map((b,i)=>[i,b.name]),sid)}
 ${btn('filters',icon('filter')+'筛选'+(f.chapter||f.word||f.type||f.scope||f.random?' · 已启用':''),'filterBtn outline')}
 <div class="toggle modes">${modes.map((v,i)=>btn('mode:'+i,icon(['edit','book','clock'][i])+v,f.mode===i?'active':'')).join('')}</div></div>
 <form class="filters panel">
 ${select('chapter','章节',[[0,'全部章节'],...b.chapters.map(c=>[c.id,c.name])],f.chapter)}
 ${select('type','题型',[['','全部题型'],...types.map(t=>[t,t])],f.type)}
 ${select('scope','答题状态',scopes.map((s,i)=>[i,s]),f.scope)}
 ${select('order','顺序',[[0,'顺序刷题'],[1,'随机顺序']],+f.random)}
 <label>${icon('search')}<input type="search" id="word" value="${esc(f.word)}" placeholder="搜索题目或材料" aria-label="关键词"><button type="submit">搜索</button></label></form>
 <div class="study"><div id="work"></div><aside class="panel"></aside></div>`;
 draw();
 window.scrollTo(0,0);
}
function change(f,at=0){
 if(isTest()&&run.ids.length&&Object.values(run.drafts).some(answered)&&
    !confirm('更改模式或范围会清除本次未交卷的自测作答，继续吗？'))return page();
 start(f,at);
}
function filter(){
 const visible=$('.filters').classList.contains('visible');
 change({...settings(),chapter:+$('#chapter').value,type:$('#type').value,scope:+$('#scope').value,
 random:!!+$('#order').value,word:$('#word').value.trim()});
 if(visible)$('.filters').classList.add('visible');
}
function draw(reset=false){
 const work=$('#work');
 if(!run.ids.length){
   work.innerHTML=`<div class="panel empty"><h2>当前条件下没有题目</h2>${btn('clear','查看全部题目','primary')}</div>`;
   $('aside').hidden=true;return;
 }
 $('aside').hidden=false;
 const q=current(), id=q.id, pos=run.pos, size=run.ids.length;
 const grade=run.grades[id], marked=typeof grade==='boolean';
 const reveal=run.mode===1||run.review||marked||!!run.shown[id];
 const value=run.drafts[id]||'', multi=q.type==='多选题';
 const chapter=bank().chapters.find(c=>c.id===q.chapter).name;
 const old=$('#material');
 const keep=old && q.group && old.dataset.group===String(q.group);
 const offset=keep?old.scrollTop:0;
 const options=q.options.map((v,i)=>{
   const l=letters[i], selected=value.includes(l);
   const state=reveal?(q.answer.includes(l)?'good':selected?'bad':''):selected?'picked':'';
   return btn('pick:'+i,`<strong>${l}</strong><span class="rich">${v}</span>${state==='good'?icon('check'):state==='bad'?icon('close'):''}`,'option '+state,'',reveal);
 }).join('');
 work.innerHTML=`<div class="panel question">
 <div class="row qhead"><span class="tag">${q.type}</span><b>${pos+1} <small>/ ${size}</small></b>
 ${btn('star',icon('star')+(db.stars[id]?'已收藏':'收藏'),db.stars[id]?'gold':'','收藏或取消收藏 (S)')}
 ${btn('sheet',icon('grid')+'答题卡','mobile')}</div>
 <div class="chapter">${esc(chapter)}</div>
 ${q.material?`<section id="material" data-group="${q.group}"><h4>${bank().name==='高等数学'?'作答要求':'公共材料'}</h4><div class="rich">${q.material}</div></section>`:''}
 <div class="rich title">${q.title}</div>
 ${options || (run.mode===1?'':`<textarea aria-label="我的答案" placeholder="在这里输入你的答案…" ${reveal?'readonly':''}>${esc(value)}</textarea>`)}
 ${multi&&!reveal?'<p class="muted">可选择多个选项，须全部选对。</p>':''}
 ${!reveal&&run.mode===0?(multi?btn('submit','确认答案','primary','',!value):!options?btn('reveal','查看参考答案','primary'):''):''}
 ${reveal?`<section class="explain">
 <div class="row"><h4>${options?'正确答案　'+q.answer.split('').join('、'):'参考答案'}</h4>
 ${marked?`<b class="${grade?'yes':'no'}">${grade?'回答正确':'回答错误'}</b>`:run.review&&!answered(value)?'<b>未作答</b>':''}</div>
 ${options?'':'<div class="rich">'+q.answer+'</div>'}
 <h4>解析</h4><div class="rich">${q.analysis||'暂无解析'}</div>
 ${!options&&run.mode!==1&&!marked&&(!run.review||answered(value))?
 '<div class="row assess">自评'+btn('bad','答错','bad')+btn('good','答对','good')+'</div>':''}
 ${run.mode===0?btn('retry','重新作答','link'):''}</section>`:''}
 <div class="row paging">${btn('prev',icon('back')+'上一题','outline','',pos===0)}
 ${run.review?btn('result','查看成绩','link'):isTest()?btn('finish',icon('clock')+'<span id="clock">'+clock(elapsed())+'</span> 交卷','link'):''}
 ${pos===size-1&&!isTest()?btn('end',run.review?'回到成绩':'完成练习','primary'):btn('next','下一题'+icon('arrow'),'primary','',pos===size-1)}</div>
 </div>`;
 if(keep)$('#material').scrollTop=offset;
 sheet();
 if(reset){
   if(matchMedia('(max-width:740px)').matches&&window.scrollY>0)work.scrollIntoView();
   else window.scrollTo(0,0);
 }
}
function sheet(){
 const grid=run.ids.map((id,i)=>{
   const grade=run.mode===2||has(run.drafts,id)||run.shown[id]?run.grades[id]:db.records[id]?.ok;
   const state=grade===true?'good':grade===false?'bad':answered(run.drafts[id])?'picked':'';
   return btn('goto:'+i,(i+1)+(db.stars[id]?'<i>★</i>':''),'num '+state+(i===run.pos?' here':''),'第 '+(i+1)+' 题');
 }).join('');
 const html=`<div class="row"><h3>答题卡</h3><span>共 ${run.ids.length} 题</span>${btn('close',icon('close'),'mobile','关闭答题卡')}</div>
 <div class="legend"><span>未做</span><span class="picked">已答</span>${isTest()?'':'<span class="good">答对</span><span class="bad">答错</span>'}<b class="gold">★ 收藏</b></div>
 <div class="nums">${grid}</div>
 ${run.review?btn('result','查看成绩','outline wide'):isTest()?btn('finish','交卷','primary wide'):''}
 <div class="keys">← → 切题　 A–F / 1–6 选项　 S 收藏</div>`;
 const box=$('aside'), prior=box.querySelector('.nums')?.scrollTop||0;
 box.innerHTML=html;
 const list=box.querySelector('.nums'), here=box.querySelector('.here');
 list.scrollTop=prior;
 if(here.offsetTop<list.scrollTop||here.offsetTop+here.offsetHeight>list.scrollTop+list.clientHeight)
    list.scrollTop=here.offsetTop-list.clientHeight/2;
}
function record(id,ok){
 const history=db.records[id]?.history||[];
 history.push([Date.now(),run.drafts[id]||'',ok]);
 db.records[id]={ok,history};
 run.grades[id]=ok;
}
function score(ok){
 record(current().id,ok);
 save();draw();
 const panel=$('.explain');
 if(panel.getBoundingClientRect().top>innerHeight-180)panel.scrollIntoView({block:'center'});
}
function pick(i){
 const q=current(), l=letters[i];
 if(!q.options[i]||run.review||run.mode===1||has(run.grades,q.id))return;
 const v=run.drafts[q.id]||'',multi=q.type==='多选题';
 run.drafts[q.id]=multi?(v.includes(l)?v.replace(l,''):[...v,l].sort().join('')):l;
 if(!multi&&!isTest())score(correct(q,l));
 else {save();draw();}
}
function jump(pos){
 if(pos<0||pos>=run.ids.length)return;
 run.pos=pos;save();draw(true);
}
function popup(title,body,cls=''){
 modal.className=cls;
 modal.innerHTML=`<div class="row modalTitle"><h2>${title}</h2>${btn('close',icon('close'),'square','关闭')}</div>${body}`;
 if(!modal.open)modal.showModal();
}
function finish(){
 $('aside').classList.remove('opened');
 const done=run.ids.filter(id=>answered(run.drafts[id])).length;
 popup('确认交卷',`<p>共 ${run.ids.length} 题，已答 ${done} 题，未答 ${run.ids.length-done} 题。</p>
 <p>每题 1 分，未答不得分。已作答的填空和主观题需要交卷后自评。</p>
 <div class="actions">${btn('close','继续作答','outline')}${btn('hand','确认交卷','primary')}</div>`);
}
function hand(){
 run.spent=elapsed();run.since=0;run.review=true;run.full=[...run.ids];
 for(const id of run.full){
   const v=run.drafts[id];
   if(!answered(v)) continue;
   const ok=correct(byId.get(id),v);
   if(ok!==null)record(id,ok);
 }
 save();draw(true);result();
}
function reviewIds(kind){
 return run.full.filter(id=>kind==='all'||(kind==='errors'?run.grades[id]===false:
 kind==='pending'?answered(run.drafts[id])&&!has(run.grades,id):!answered(run.drafts[id])));
}
function result(){
 $('aside').classList.remove('opened');
 const total=run.full.length, good=run.full.filter(id=>run.grades[id]===true).length;
 const pending=reviewIds('pending').length, wrong=reviewIds('errors').length, blank=reviewIds('blank').length;
 popup('自测成绩',`<div class="score"><strong>${good}</strong> / ${total} 分${pending?'（待自评）':''}
 <p>正确率 ${rate(good,total)}　·　用时 ${clock(run.spent)}</p></div>
 <p>答对 ${good}　答错 ${wrong}　未答 ${blank}　待自评 ${pending}</p>
 <div class="resultActions">${pending?btn('review:pending','前往自评','primary'):''}
 ${btn('review:errors','只看错题','outline','',!wrong)}${btn('review:blank','查看未答','outline','',!blank)}
 ${btn('review:all','回顾全部','outline')}${btn('again','重新自测','outline')}</div>`);
}
function manage(){
 popup('进度管理',`<p>记录保存在当前浏览器。切换浏览器或打开方式前，请先导出进度。</p>
 <div class="actions">${btn('export',icon('down')+'导出进度 JSON','primary')}${btn('import',icon('up')+'导入进度 JSON','outline')}</div>
 <hr><h3>重置科目进度</h3><p>将清除所选科目的答题记录、收藏和上次位置。</p>
 <div class="actions">${select('resetSubject','重置科目',banks.map((b,i)=>[i,b.name]),run?sid:db.active)}${btn('reset','重置当前科目进度','bad')}</div>`);
}
function reset(){
 const index=+$('#resetSubject').value;
 if(!confirm('确认清除「'+banks[index].name+'」的全部进度？此操作无法撤销。'))return;
 for(const {id} of banks[index].questions){delete db.records[id];delete db.stars[id];}
 delete db.sessions[index];
 modal.close();save();home();
}
function download(){
 const a=document.createElement('a');
 a.download='聚创题库进度-'+new Date().toISOString().slice(0,10)+'.json';
 const snap=JSON.parse(JSON.stringify(db));
 if(run?.since){snap.sessions[sid].spent=elapsed();snap.sessions[sid].since=0;}
 a.href=URL.createObjectURL(new Blob([JSON.stringify(snap)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function validate(x){
 const check=ok=>{if(!ok)throw Error('进度文件无效');};
 const dict=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const bool=v=>typeof v==='boolean';
 const valid=(id)=>String(+id)===id&&byId.has(+id);
 check(x.version===1&&['light','dark'].includes(x.theme)&&bool(x.list)&&Number.isInteger(x.active)&&banks[x.active]);
 check(dict(x.stars)&&dict(x.records)&&dict(x.sessions));
 for(const [id,v] of Object.entries(x.stars)) check(valid(id)&&v===true);
 for(const [id,v] of Object.entries(x.records)){
   check(valid(id)&&bool(v.ok)&&Array.isArray(v.history)&&v.history.length);
   for(const row of v.history)check(Array.isArray(row)&&Number.isFinite(row[0])&&typeof row[1]==='string'&&bool(row[2]));
   check(v.history.at(-1)[2]===v.ok);
 }
 for(const [k,s] of Object.entries(x.sessions)){
   const b=banks[k];
   check(String(+k)===k&&b&&[0,1,2].includes(s.mode)&&[0,1,2,3].includes(s.scope)&&bool(s.review)&&bool(s.random));
   check(typeof s.word==='string'&&(!s.type||b.questions.some(q=>q.type===s.type))&&
     (s.chapter===0||b.chapters.some(c=>c.id===s.chapter)));
   const ids=new Set(b.questions.map(q=>q.id));
   const subset=a=>Array.isArray(a)&&a.every(i=>ids.has(i))&&new Set(a).size===a.length;
   check(subset(s.ids)&&Number.isInteger(s.pos)&&s.pos>=0&&s.pos<Math.max(1,s.ids.length));
   check(!s.review||s.mode===2&&subset(s.full)&&s.ids.every(i=>s.full.includes(i)));
   check(Number.isFinite(s.spent)&&s.spent>=0&&s.spent<8e15);
   s.since=0;
   for(const obj of [s.grades,s.shown,s.drafts]){
     check(dict(obj));
     for(const [id,v] of Object.entries(obj)){
       check(valid(id)&&ids.has(+id));
       check(obj===s.drafts?typeof v==='string'&&(!byId.get(+id).options.length||/^[A-F]*$/.test(v)):bool(v));
     }
   }
   if(s.mode===2&&!s.review)check(!Object.keys(s.grades).length&&!Object.keys(s.shown).length);
 }
 return x;
}
$('#openFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
   const imported=validate(JSON.parse(await file.text()));
   if(!confirm('导入将替换全部科目进度及主题，确定继续？'))return;
   localStorage.setItem(key,JSON.stringify(imported));
   db=imported;run=null;modal.close();home();toast('进度已导入');
 }catch{modal.close();toast('导入失败，请检查进度文件格式与浏览器可用空间');}
};
document.addEventListener('submit',e=>{e.preventDefault();filter();});
document.addEventListener('change',e=>{
 if(e.target.id==='subject')enter(+e.target.value);
 if(e.target.matches('.filters select'))filter();
});
document.addEventListener('input',e=>{
 if(e.target.matches('textarea')){
   run.drafts[current().id]=e.target.value;
   save();
   const num=$('aside .here');
   if(num){num.classList.remove('good','bad');num.classList.toggle('picked',answered(e.target.value));}
 }
});
function closeModal(){
 modal.close();
 $('aside')?.classList.remove('opened');
}
document.addEventListener('click',e=>{
 if(e.target===modal){
   const r=modal.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
   return;
 }
 if(e.target.matches('.rich img')){
   popup('图片预览','<div class="zoom"><img src="'+e.target.getAttribute('src')+'" alt="题图放大预览"></div>','lightbox');
   return;
 }
 if(e.target.matches('.zoom img')){e.target.classList.toggle('large');return;}
 const target=e.target.closest('[data-act]');
 if(!target||target.disabled)return;
 const [action,arg,z]=target.dataset.act.split(':'), i=Number(arg);
 const id=run?.ids[run.pos];
 switch(action){
   case 'home':home();break;
   case 'tab':home(i);break;
   case 'theme':db.theme=db.theme==='dark'?'light':'dark';save();topbar();break;
   case 'grid':case 'list':db.list=action==='list';save();home(tab);break;
   case 'manage':manage();break;
   case 'export':download();break;
   case 'import':$('#openFile').click();break;
   case 'reset':reset();break;
   case 'close':closeModal();break;
   case 'open':enter(i,tab?tab+1:0);break;
   case 'metric':enter(i,+z);break;
   case 'mode':if(i!==run.mode)change({...settings(),mode:i},i===2?0:id);break;
   case 'filters':$('.filters').classList.toggle('visible');break;
   case 'clear':start({mode:run.mode});break;
   case 'star':if(db.stars[id])delete db.stars[id];else db.stars[id]=true;save();draw();break;
   case 'pick':pick(i);break;
   case 'submit':score(correct(current(),run.drafts[id]));break;
   case 'reveal':run.shown[id]=true;save();draw();$('.explain').scrollIntoView({block:'nearest'});break;
   case 'good':case 'bad':score(action==='good');if(run.review){
     const left=reviewIds('pending');
     if(!left.length)result();
     else if(run.ids.includes(left[0]))jump(run.ids.indexOf(left[0]));
   }break;
   case 'retry':run.drafts[id]='';delete run.grades[id];delete run.shown[id];save();draw();break;
   case 'prev':jump(run.pos-1);break;
   case 'next':jump(run.pos+1);break;
   case 'sheet':$('aside').classList.add('opened');sheet();break;
   case 'goto':closeModal();jump(i);break;
   case 'finish':finish();break;
   case 'hand':hand();break;
   case 'result':result();break;
   case 'review':run.ids=reviewIds(arg);modal.close();jump(0);break;
   case 'again':modal.close();start(settings());break;
   case 'end':if(run.review)result();else home();break;
 }
});
document.addEventListener('keydown',e=>{
 if(!run||modal.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('input,select,textarea'))return;
 if(e.key==='Escape')return closeModal();
 if($('aside').classList.contains('opened'))return;
 const k=e.key.toUpperCase();
 if(!run.ids.length)return;
 if(k==='ARROWLEFT'||k==='ARROWRIGHT'){e.preventDefault();jump(run.pos+(k==='ARROWLEFT'?-1:1));}
 else if(!e.repeat&&k==='S')$('[data-act="star"]').click();
 else if(!e.repeat&&/^[A-F1-6]$/.test(k))pick(letters.includes(k)?letters.indexOf(k):Number(k)-1);
});
setInterval(()=>{if($('#clock'))$('#clock').textContent=clock(elapsed());},1000);
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',()=>{if(isTest()&&!run.since)run.since=Date.now();});
try{
 const prior=localStorage.getItem(key);
 if(prior)db=validate(JSON.parse(prior));
}catch{storageError=true;}
home();
if(storageError)toast('读取本地进度失败，请检查浏览器设置或导入备份');
