
const host=new URLSearchParams(location.search).get('host')==='1', key=host?decodeURIComponent(location.hash.slice(1)):'';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prefix='undercover-cloud-v1-', randomId=()=>crypto.randomUUID(), token=localStorage.getItem(prefix+'player')||randomId();
localStorage.setItem(prefix+'player',token);
let S=null,waiting=sessionStorage.getItem(prefix+'waiting')==='1',online=false,last='',busy=false,polling=false,errTimer;
const labels={lobby:'等待入场',dealt:'已发牌',playing:'游戏进行中',finished:'本局结束'};
const paw='<svg viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="12.8" rx="4.2" ry="3.3"/><circle cx="4.7" cy="8.6" r="1.7"/><circle cx="8" cy="5.7" r="1.8"/><circle cx="12" cy="5.7" r="1.8"/><circle cx="15.3" cy="8.6" r="1.7"/></svg>';
function btn(t,a,c='primary'){return '<button type="button" class="'+c+'" onclick="'+a+'">'+t+'</button>'}
function error(t){$('error').textContent=t;clearTimeout(errTimer);if(t)errTimer=setTimeout(()=>$('error').textContent='',4500)}
function receive(s){if(S&&S.round!==s.round){waiting=false;sessionStorage.removeItem(prefix+'waiting')}let sig=JSON.stringify(s);if(sig!==last){S=s;last=sig;if(s.phase==='lobby'&&!s.me){waiting=false;sessionStorage.removeItem(prefix+'waiting')}render()}}
async function req(action,data={}){const r=await fetch(API+'/api/'+(action?'action':'state'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,key,action,data}),cache:'no-store',signal:AbortSignal.timeout(8000)});const d=await r.json();if(!r.ok)throw Error(d.error||'请求失败');return d}
async function act(a,data={}){if(busy)return;busy=true;try{receive(await req(a,data));online=true}catch(e){error(e.message)}finally{busy=false}}
async function poll(){if(busy||polling)return;polling=true;try{let d=await req();let was=online;online=true;receive(d);if(!was)render()}catch(e){online=false;if(!S)render()}finally{polling=false}}
function join(){act('join',{name:$('name').value})}
function wait(){waiting=true;sessionStorage.setItem(prefix+'waiting','1');render()}
function deal(){act('deal',{spy:$('spy').value,white:$('white').value})}
function eliminate(){let id=$('elim').value,p=S.players.find(p=>p.id===id);if(p&&confirm('确定淘汰 '+p.name+'？'))act('eliminate',{id})}
function copy(){let link=location.origin+location.pathname;navigator.clipboard?.writeText(link).then(()=>error('已复制玩家链接')).catch(()=>prompt('复制玩家链接',link))||prompt('复制玩家链接',link)}
function paper(body,cls=''){return '<div class="paper-wrap '+cls+'"><div class="tape">'+paw+'</div><div class="paper pop">'+body+'</div></div>'}
function mypaper(me,history=[]){return paper('<div class="paper-label">'+(me.alive?'你的词语':'你已出局')+'</div><div class="word" style="min-height:58px">'+(me.word?esc(me.word):'&nbsp;')+'</div>'+(me.word?'':'<div class="paper-tip">白牌 · 卧底阵营</div>')+(history.length?'<div class="paper-tip" style="margin-top:15px">'+esc(history.at(-1).name)+' 已淘汰 · '+esc(history.at(-1).role)+'</div>':''))}
function joinform(isHost){return '<form class="'+(isHost?'hostform':'join')+'" onsubmit="event.preventDefault();join()"><input id="name" maxlength="18" autocomplete="off" placeholder="输入名字或序号" required><button class="'+(isHost?'':'primary')+'">'+(isHost?'加入游戏':'进入游戏')+'</button></form>'}
function reveal(s){return paper('<div class="paper-label">'+esc(s.winner)+'</div><div class="word">'+(s.words||[]).map(esc).join(' / ')+'</div>'+s.reveal.map(v=>'<div class="row reveal-row"><b>'+esc(v.name)+'</b><small>'+esc(v.role)+(v.word?' · '+esc(v.word):'')+'</small></div>').join(''),'finish')}
function render(){let s=S,o='';if(!s){$('app').innerHTML='<div class="center"><h1 class="title">谁是卧底</h1><p class="sub">正在连接服务器…</p><button class="plain" onclick="location.reload()">重新连接</button></div>';return}let p=s.players,me=s.me,phase=s.phase,alive=p.filter(v=>v.alive);
if(!host){if(!me){o='<div class="center"><h1 class="title">谁是卧底</h1><p class="sub">输入名字，加入游戏</p>'+joinform(false)+'</div>'}else if(!waiting){o='<div class="center"><h1 class="title">'+esc(me.name)+'</h1><div class="join">'+btn('等待发牌','wait()')+'</div></div>'}else if(phase==='lobby'){o='<div class="center"><div class="waitdots">•••</div><p class="sub">等待发牌</p></div>'}else if(phase==='finished'){o='<div class="center">'+reveal(s)+'</div>'}else{o='<div class="center">'+mypaper(me,s.history)+'</div>'}}
else{o='<div class="hosthead"><h1>谁是卧底</h1><span class="badge">房主</span></div><div class="status">'+(online?'已连接':'连接中')+' · '+labels[phase]+' · 第 '+s.round+' 局</div><div class="section"><div class="section-head"><h2>玩家名单</h2><span class="count">'+p.length+' / 8</span></div><div class="seat-grid">'+Array.from({length:8},(_,i)=>{let v=p[i];if(!v)return '<div class="seat empty"><small>'+String(i+1).padStart(2,'0')+'</small>＋</div>';return '<div class="seat '+(!v.alive?'out ':'')+(me&&me.id===v.id?'self':'')+'"><b>'+esc(v.name)+'</b><small>'+(me&&me.id===v.id?'你 · ':'')+(!v.alive?'出局':'在场')+'</small>'+(phase==='lobby'?btn('移除',"act('kick',{id:'"+v.id+"'})",''):'')+'</div>'}).join('')+'</div>'+btn('复制玩家入口','copy()','secondary')+'</div>';
if(!me&&phase==='lobby')o+='<div class="section"><div class="section-head"><h2>我也参加</h2></div>'+joinform(true)+'</div>';
if(me&&phase!=='lobby'&&phase!=='finished')o+='<div class="section"><div class="section-head"><h2>我的卡牌</h2></div>'+mypaper(me)+'</div>';
let opts=(d)=>Array.from({length:8},(_,i)=>'<option value="'+i+'" '+(i===d?'selected':'')+'>'+i+' 张</option>').join(''),controls='';
if(phase==='lobby')controls='<div class="inline"><span class="muted">卧底数量</span><select id="spy">'+opts(1)+'</select></div><div class="inline"><span class="muted">白牌数量</span><select id="white">'+opts(0)+'</select></div>'+btn('随机发牌','deal()');
if(phase==='dealt')controls=btn('开始游戏',"act('start')");
if(phase==='playing')controls='<p class="muted">现场讨论、投票后，由房主直接淘汰。</p><div class="inline"><select id="elim"><option value="">选择淘汰玩家</option>'+alive.map(v=>'<option value="'+v.id+'">'+esc(v.name)+'</option>').join('')+'</select>'+btn('确认淘汰','eliminate()','small')+'</div>'+btn('卧底或白牌猜中好人的词',"if(confirm('确定猜中了？'))act('guess')",'secondary');
if(phase==='finished')controls=btn('开始新一局',"act('reset')");
controls+=btn('刷新对局（保留玩家）',"if(confirm('重新发牌前，将本局重置为等待状态，保留所有玩家？'))act('restart')",'secondary')+btn('清空房间（所有人重新加入）',"if(confirm('清空所有玩家及本局进度？'))act('clear')",'plain danger');
if(['dealt','playing'].includes(phase))controls+=btn('提前结束本局',"if(confirm('结束并揭晓？'))act('finish')",'plain danger');
o+='<div class="section"><div class="section-head"><h2>游戏控制</h2></div><div class="controls">'+controls+'</div></div>';
if(phase==='playing')o+='<div class="section"><h2 style="margin-bottom:8px">发言顺序</h2><div class="order">'+s.order.map(id=>p.find(v=>v.id===id)).filter(v=>v?.alive).map(v=>esc(v.name)).join(' → ')+'</div></div>';
if(s.history.length)o+='<div class="section"><h2>淘汰记录</h2>'+s.history.map(h=>'<div class="row"><span>第'+h.turn+'轮 · '+esc(h.name)+'</span><span class="count">'+esc(h.role)+'</span></div>').join('')+'</div>';if(phase==='finished')o+=reveal(s)}
let active=document.activeElement,focus=active?.id,values=Object.fromEntries(['name','spy','white','elim'].map(id=>[id,$(id)?.value]));$('app').innerHTML=o;for(const [id,v] of Object.entries(values))if($(id)&&v!==undefined&&[...($(id).options||[])].some(x=>x.value===v)||id==='name'&&$(id)&&v!==undefined)$(id).value=v;if(focus==='name'&&$('name'))$('name').focus();
}
render();poll();setInterval(poll,650);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
