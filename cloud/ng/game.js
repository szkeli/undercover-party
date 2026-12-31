const host=new URLSearchParams(location.search).get('host')==='1',key=host?decodeURIComponent(location.hash.slice(1)):'';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prefix='ng-cloud-v1-',token=localStorage.getItem(prefix+'player')||crypto.randomUUID();localStorage.setItem(prefix+'player',token);
let S=null,last='',busy=false,polling=false,show=false,online=false,timer;
const paw='<svg viewBox="0 0 20 20"><ellipse cx="10" cy="12.8" rx="4.2" ry="3.3"/><circle cx="4.7" cy="8.6" r="1.7"/><circle cx="8" cy="5.7" r="1.8"/><circle cx="12" cy="5.7" r="1.8"/><circle cx="15.3" cy="8.6" r="1.7"/></svg>';
function btn(t,a,c='primary'){return '<button type="button" class="'+c+'" onclick="'+a+'">'+t+'</button>'}
function error(t){$('error').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('error').textContent='',4000)}
async function req(action,data={}){let r=await fetch(API+'/api/ng/'+(action?'action':'state'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,key,action,data}),cache:'no-store',signal:AbortSignal.timeout(8000)});let d=await r.json();if(!r.ok)throw Error(d.error||'请求失败');return d}
function receive(d){let sig=JSON.stringify(d);if(sig===last)return;if(S?.round!==d.round||d.phase==='lobby')show=false;S=d;last=sig;render()}
async function act(a,data={}){if(busy)return;busy=true;try{receive(await req(a,data))}catch(e){error(e.message)}finally{busy=false}}
async function poll(){if(polling||busy)return;polling=true;try{let d=await req();online=true;receive(d)}catch(e){online=false}finally{polling=false}}
function join(){act('join',{name:$('name').value})}
function hit(id,index){if(confirm('确认这张牌已触发？扣除一条命并换牌。'))act('hit',{id,index})}
function copy(){let link=location.origin+location.pathname;navigator.clipboard?.writeText(link).then(()=>error('已复制玩家链接')).catch(()=>prompt('复制玩家链接',link))||prompt('复制玩家链接',link)}
function maxLives(){return S?.max_lives??5}
function chosenLives(){return Number(localStorage.getItem(prefix+'lives')||'2')}
function startGame(){act('start',{lives:chosenLives()})}
function hearts(n){return '<div class="hearts">'+Array.from({length:maxLives()},(_,i)=>'<span class="'+(i<n?'':'lost')+'">♥</span>').join('')+'</div>'}
function paper(me){let n=me.lives;return '<div class="paper-wrap"><div class="tape">'+paw+'</div><div class="paper pop"><div class="paper-label">禁止行为 · 第 '+Math.min(maxLives(),maxLives()+1-n)+' 张</div><div class="ngword">'+(n?esc(me.card):'已出局')+'</div>'+hearts(n)+'</div></div>'}
function form(h){return '<form class="'+(h?'hostform':'join')+'" onsubmit="event.preventDefault();join()"><input id="name" maxlength="18" autocomplete="off" placeholder="输入名字或序号" required><button class="'+(h?'':'primary')+'">加入游戏</button></form>'}
function home(){return '<a class="muted" href="../'+(host?'?host=1#'+encodeURIComponent(key):'')+'">← 谁是卧底</a>'}
function render(){let s=S,o='';if(!s){$('app').innerHTML='<div class="center"><h1>害你在心口难开</h1><p class="sub">正在连接服务器…</p>'+btn('重新连接','location.reload()','plain')+'</div>';return}
let me=s.me,p=s.players,phase=s.phase;
if(!host){if(!me)o='<div class="center"><h1 class="title">害你在心口难开</h1><p class="sub">每张牌一条命</p>'+form(false)+'<div style="margin-top:24px">'+home()+'</div></div>';
else if(phase==='lobby')o='<div class="center"><div class="eyebrow">已入场</div><h1 class="title">'+esc(me.name)+'</h1><p class="sub">等待房主开始</p></div>';
else if(phase==='finished')o='<div class="center"><h1 class="title">游戏结束</h1><div class="paper-wrap"><div class="tape">'+paw+'</div><div class="paper"><div class="paper-label">获胜者</div><div class="ngword">'+esc(s.winner)+'</div>'+hearts(me.lives)+'</div></div><p class="hint">等待下一局</p></div>';
else o='<div class="ng-card-screen"><div class="eyebrow">'+esc(me.name)+'</div>'+paper(me)+(me.lives?holdButton(me):'')+'<p class="hint">屏幕朝外 · 不要偷看自己的牌</p></div>'}
else{
o='<div class="hosthead"><h1>害你在心口难开</h1><span class="badge">房主</span></div><div class="status">第 '+s.round+' 局 · '+({lobby:'等待入场',playing:'进行中',finished:'已结束'}[phase])+'</div><div style="margin-top:12px">'+home()+'</div>';
o+='<div class="section"><div class="section-head"><h2>玩家名单</h2><span class="count">'+p.length+' / 8</span></div><div class="seat-grid">'+Array.from({length:8},(_,i)=>{let v=p[i];return v?'<div class="seat '+(!v.lives?'out ':'')+(me?.id===v.id?'self':'')+'"><b>'+esc(v.name)+'</b><small>'+(me?.id===v.id?'你 · ':'')+v.lives+' / '+maxLives()+' 命</small>'+(phase==='lobby'?btn('移除',"act('kick',{id:'"+v.id+"'})",''):phase==='playing'&&v.lives?btn('−1 命',"hit('"+v.id+"',"+(maxLives()-v.lives)+")",''):'')+'</div>':'<div class="seat empty">＋</div>'}).join('')+'</div>'+btn('复制玩家入口','copy()','secondary')+'</div>';
if(!me&&phase==='lobby')o+='<div class="section"><h2 style="margin-bottom:10px">我也参加</h2>'+form(true)+'</div>';
if(me&&phase==='playing'){o+='<div class="section"><h2>我的卡牌</h2>'+btn('展示我的牌（屏幕朝外）','show=true;render()','secondary')+'</div>';if(show)o+='<div class="ngoverlay"><div class="ng-card-screen"><div class="eyebrow">'+esc(me.name)+'</div>'+paper(me)+(me.lives?holdButton(me):'')+btn('返回房主控制台','show=false;render()','plain ng-back')+'</div></div>'}
let controls=phase==='lobby'?'<div class="inline"><span class="muted">每人生命次数</span><select id="life-count" onchange="localStorage.setItem(prefix+\'lives\',this.value)">'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'" '+(i+1===chosenLives()?'selected':'')+'>'+(i+1)+' 次</option>').join('')+'</select></div>'+btn('随机发牌 · 开始游戏','startGame()'):phase==='finished'?'<h2>获胜者：'+esc(s.winner)+'</h2>'+btn('开始新一局',"act('reset')"):btn('撤销上一次扣命',"act('undo')",'secondary')+btn('结束并结算',"if(confirm('现在结束？'))act('finish')",'secondary');
controls+=btn('刷新对局（保留玩家）',"if(confirm('重新开始本局？'))act('reset')",'secondary')+btn('清空房间',"if(confirm('清除全部玩家？'))act('clear')",'plain danger');
o+='<div class="section controls"><h2>游戏控制</h2>'+controls+'</div>';if(s.history.length)o+='<div class="section"><h2>扣命记录</h2>'+s.history.slice(-10).reverse().map(h=>'<div class="row"><span>'+esc(h.name)+'</span><span class="count">剩余 '+h.lives+' 命</span></div>').join('')+'</div>';
}
cancelHold();let name=$('name')?.value,focus=document.activeElement?.id;$('app').innerHTML=o;if($('name')&&name!==undefined){$('name').value=name;if(focus==='name')$('name').focus()}
}

let tapTimer=null,tapElement=null,tapAt=0,tapKey='';
function holdButton(me){return '<button type="button" class="ng-hold" data-id="'+me.id+'" data-index="'+me.index+'"><span>连续点击两次 · 换牌</span></button>'}
function cancelHold(){clearTimeout(tapTimer);tapTimer=null;if(tapElement){tapElement.classList.remove('holding');tapElement.querySelector('span').textContent='连续点击两次 · 换牌'}tapElement=null;tapAt=0;tapKey=''}
document.addEventListener('click',e=>{let b=e.target.closest('.ng-hold');if(!b||busy)return;const id=b.dataset.id,index=Number(b.dataset.index),k=id+':'+index,now=Date.now();if(S?.phase!=='playing'||S.me?.id!==id||S.me?.index!==index)return;if(tapKey===k&&now-tapAt<=1200){cancelHold();if(navigator.vibrate)navigator.vibrate(60);act('hit',{id,index});return}cancelHold();tapElement=b;tapAt=now;tapKey=k;b.classList.add('holding');b.querySelector('span').textContent='再点一次 · 扣一命';tapTimer=setTimeout(cancelHold,1200)});
document.addEventListener('contextmenu',e=>{if(e.target.closest('.ng-hold'))e.preventDefault()});document.addEventListener('visibilitychange',cancelHold);window.addEventListener('blur',cancelHold);
render();poll();setInterval(poll,700);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
