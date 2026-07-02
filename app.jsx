const {useEffect,useMemo,useState}=React;
const DAYS=["월","화","수","목","금"];
const KEY="my_weekly_work_v5";
const OLD_KEYS=["my_weekly_work_v4","my_weekly_work_v3","my_weekly_work_v2"];
const emptyChecks=()=>[[false,false],[false,false],[false,false],[false,false],[false,false]];
const baseTasks=[
{id:1,title:"이메일 확인",status:"todo",memo:"",priority:"mid",due:"",pin:true,open:false,checks:emptyChecks()},
{id:2,title:"시설 점검",status:"doing",memo:"",priority:"high",due:"",pin:false,open:false,checks:[[true,false],[false,false],[false,false],[false,false],[false,false]]},
{id:3,title:"문서 작성",status:"done",memo:"",priority:"mid",due:"",pin:false,open:false,checks:[[true,true],[true,true],[false,false],[false,false],[false,false]]}
];
const defaultData={week:"",tab:"today",hideDone:false,closed:{todo:false,doing:false,done:true},tasks:baseTasks};
function normalize(d){
  if(!d)return structuredClone(defaultData);
  d.week=d.week||""; d.tab=d.tab||"today"; d.hideDone=!!d.hideDone;
  d.closed=d.closed||{todo:false,doing:false,done:true};
  d.tasks=(d.tasks||[]).map(t=>({id:t.id||Date.now()+Math.random(),title:t.title||"제목 없음",status:t.status||"todo",memo:t.memo||"",priority:t.priority||"mid",due:t.due||"",pin:!!t.pin,open:!!t.open,checks:t.checks||emptyChecks()}));
  return d;
}
function load(){
  try{let cur=JSON.parse(localStorage.getItem(KEY));if(cur)return normalize(cur);
    for(const k of OLD_KEYS){let old=JSON.parse(localStorage.getItem(k));if(old)return normalize(old)}
  }catch(e){}
  return structuredClone(defaultData);
}
function todayISO(){return new Date().toISOString().slice(0,10)}
function dday(due){if(!due)return ""; const a=new Date(todayISO()), b=new Date(due); const diff=Math.ceil((b-a)/86400000); return diff===0?"D-Day":diff>0?`D-${diff}`:`D+${Math.abs(diff)}`}

function App(){
  const [data,setData]=useState(load);
  const [newTitle,setNewTitle]=useState("");
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  useEffect(()=>localStorage.setItem(KEY,JSON.stringify(data)),[data]);
  const update=(fn)=>setData(prev=>{const n=structuredClone(prev);fn(n);return n});
  const add=()=>{const title=newTitle.trim(); if(!title)return; update(d=>d.tasks.unshift({id:Date.now(),title,status:"todo",memo:"",priority:"mid",due:"",pin:false,open:false,checks:emptyChecks()})); setNewTitle("")};
  const patch=(id, obj)=>update(d=>{const t=d.tasks.find(x=>x.id===id); if(t)Object.assign(t,obj)});
  const del=(id)=>{if(confirm("삭제할까요?")) update(d=>d.tasks=d.tasks.filter(t=>t.id!==id))};
  const toggleCheck=(id,di,ki)=>update(d=>{const t=d.tasks.find(x=>x.id===id); if(t)t.checks[di][ki]=!t.checks[di][ki]});
  const stats=useMemo(()=>{
    let start=0,done=0; const day=DAYS.map((_,i)=>{let s=0,c=0;data.tasks.forEach(t=>{if(t.checks[i][0])s++;if(t.checks[i][1])c++});start+=s;done+=c;return{s,c}});
    const possible=data.tasks.length*5; return {start,done,rate:possible?Math.round(done/possible*100):0,day};
  },[data.tasks]);
  const filtered=useMemo(()=>{
    let arr=[...data.tasks].sort((a,b)=>(b.pin-a.pin)||a.id-b.id);
    if(search.trim()) arr=arr.filter(t=>(t.title+t.memo).toLowerCase().includes(search.toLowerCase()));
    if(filter!=="all") arr=arr.filter(t=>t.priority===filter);
    if(data.tab==="today") arr=arr.filter(t=>!t.due || t.due<=todayISO() || t.pin || t.status==="doing");
    if(data.hideDone) arr=arr.filter(t=>t.status!=="done");
    return arr;
  },[data.tasks,search,filter,data.tab,data.hideDone]);
  const groups={todo:filtered.filter(t=>t.status==="todo"),doing:filtered.filter(t=>t.status==="doing"),done:filtered.filter(t=>t.status==="done")};
  return <main className="app">
    <header className="header"><div><p className="eyebrow">React PWA V5</p><h1>나만쓰는 업무보드</h1><p className="muted">오늘 할 일 · 우선순위 · 마감일 · 즐겨찾기</p></div><button className="ghost" onClick={()=>update(d=>d.hideDone=!d.hideDone)}>{data.hideDone?"완료 보이기":"완료 숨기기"}</button></header>
    <section className="card quick"><input value={newTitle} onChange={e=>setNewTitle(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")add()}} placeholder="업무 빠르게 추가"/><button onClick={add}>추가</button></section>
    <section className="stats"><div className="stat"><span>전체</span><b>{data.tasks.length}</b></div><div className="stat"><span>시작</span><b>{stats.start}</b></div><div className="stat"><span>완료</span><b>{stats.done}</b></div><div className="stat"><span>완료율</span><b>{stats.rate}%</b><div className="progress"><div style={{width:stats.rate+"%"}}/></div></div></section>
    <section className="card"><b>시작 vs 완료</b><div className="chart">{stats.day.map((x,i)=><div className="day" key={i}><div className="bars"><div className="bar s" style={{height:Math.max(3,x.s/Math.max(1,data.tasks.length)*88)}}/><div className="bar d" style={{height:Math.max(3,x.c/Math.max(1,data.tasks.length)*88)}}/></div><small>{DAYS[i]}<br/>{x.s}/{x.c}</small></div>)}</div></section>
    <div className="tabs"><button className={"tab "+(data.tab==="today"?"active":"")} onClick={()=>update(d=>d.tab="today")}>오늘</button><button className={"tab "+(data.tab==="all"?"active":"")} onClick={()=>update(d=>d.tab="all")}>전체</button></div>
    <div className="tools"><input placeholder="검색" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">전체 우선순위</option><option value="high">긴급</option><option value="mid">보통</option><option value="low">낮음</option></select><button className="ghost" onClick={()=>downloadCSV(data.tasks)}>CSV 저장</button></div>
    {["todo","doing","done"].map(s=><Section key={s} status={s} title={s==="todo"?"해야 할 일":s==="doing"?"진행 중":"완료"} tasks={groups[s]} closed={data.closed[s]} toggle={()=>update(d=>d.closed[s]=!d.closed[s])} patch={patch} del={del} toggleCheck={toggleCheck}/>)}
  </main>
}
function Section({status,title,tasks,closed,toggle,patch,del,toggleCheck}){
  return <section className={"section "+(closed?"closed":"")}><button className="section-head" onClick={toggle}><strong>{closed?"▸":"▾"} {title}</strong><em>{tasks.length}</em></button><div className="list">{tasks.map(t=><Task key={t.id} t={t} patch={patch} del={del} toggleCheck={toggleCheck}/>)}</div></section>
}
function Task({t,patch,del,toggleCheck}){
  const p=Math.round(t.checks.flat().filter(Boolean).length/10*100);
  return <article className="task"><div className="task-top"><input className="task-title" value={t.title} onChange={e=>patch(t.id,{title:e.target.value})}/><button className="ghost" onClick={()=>patch(t.id,{open:!t.open})}>{t.open?"접기":"자세히"}</button></div>
    <div className="badges"><span className={"badge "+t.priority}>{t.priority==="high"?"🔴 긴급":t.priority==="mid"?"🟡 보통":"🟢 낮음"}</span>{t.pin&&<span className="badge pin">📌 고정</span>}{t.due&&<span className="badge">{dday(t.due)}</span>}<span className="badge">{p}%</span></div>
    <div className="progress"><div style={{width:p+"%"}}/></div>
    {t.open&&<div className="detail"><textarea placeholder="메모" value={t.memo} onChange={e=>patch(t.id,{memo:e.target.value})}/><div className="row"><select value={t.status} onChange={e=>patch(t.id,{status:e.target.value})}><option value="todo">해야 할 일</option><option value="doing">진행 중</option><option value="done">완료</option></select><select value={t.priority} onChange={e=>patch(t.id,{priority:e.target.value})}><option value="high">긴급</option><option value="mid">보통</option><option value="low">낮음</option></select><input type="date" value={t.due} onChange={e=>patch(t.id,{due:e.target.value})}/><button className="ghost" onClick={()=>patch(t.id,{pin:!t.pin})}>{t.pin?"고정해제":"고정"}</button></div><div className="week">{DAYS.map((d,i)=><div className="daycheck" key={d}><strong>{d}</strong><label><input type="checkbox" checked={t.checks[i][0]} onChange={()=>toggleCheck(t.id,i,0)}/> 시작</label><label><input type="checkbox" checked={t.checks[i][1]} onChange={()=>toggleCheck(t.id,i,1)}/> 완료</label></div>)}</div><div className="task-actions"><span></span><button className="red" onClick={()=>del(t.id)}>삭제</button></div></div>}
  </article>
}
function downloadCSV(tasks){
  const rows=[["상태","업무","우선순위","마감일","메모","월 시작","월 완료","화 시작","화 완료","수 시작","수 완료","목 시작","목 완료","금 시작","금 완료"]];
  tasks.forEach(t=>rows.push([t.status,t.title,t.priority,t.due,t.memo,...t.checks.flat().map(v=>v?"체크":"")]));
  const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\\n");
  const blob=new Blob(["\\ufeff"+csv],{type:"text/csv;charset=utf-8"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="업무보드.csv"; a.click();
}
ReactDOM.createRoot(document.getElementById("root")).render(<App/>);
