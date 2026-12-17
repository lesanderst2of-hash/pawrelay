const $=s=>document.querySelector(s)
const key=location.hash.slice(1)||sessionStorage.getItem('field')
if(location.hash){sessionStorage.setItem('field',key);history.replaceState(null,'','/')}
const app=$('#app')
let state, timer, waiting=false, draftQueue=Promise.resolve()
const button=(id,label,main=false)=>'<button data-act="'+id+'" class="'+(main?'primary':'')+'">'+label+'</button>'
const options=(values)=>Object.entries(values).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')
const choice=(id,title,values)=>'<label class="row"><span>'+title+'</span><select id="'+id+'">'+options(values)+'</select></label>'
const check=(id,label)=>'<label><input type="checkbox" id="'+id+'">'+label+'</label>'
const escapeHtml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const back=()=>button('back','返回')
const stopButton=()=>button('end','结束本次演练')
const sheet=()=>'<section class="sheet" lang="en"><h2>Participant Study Sheet</h2>'+state.prompts.map(s=>'<p>'+escapeHtml(s)+'</p>').join('')+'</section>'
const steps=['选宠','模拟首捐','传递链接','好友补齐']
const labels=['软键盘','原生分享','相册权限','移动读屏']
const outcomes={unknown:'未测',pass:'通过',fail:'失败',blocked:'环境受限'}
const reasonMap=[{FILTER:'选宠 / 筛选'},{QUOTE:'报价与费用',CONFIRM:'确认付款'},{ENTRY:'分享入口',PREVIEW:'预览或串窗',CARD:'卡片或照片'},{AMOUNT:'尾款金额',CONFIRM:'好友确认',STALE:'报价变化'}]
async function send(action, extra={}) {
  if(waiting) return
  waiting=true
  const buttons=[...document.querySelectorAll('button:not(:disabled)')]
  buttons.forEach(b=>b.disabled=true)
  $('#err').textContent=''
  try{
    const res=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Field':key||''},body:JSON.stringify({action,id:state?.run?.id,...extra})})
    const data=await res.json()
    if(!res.ok)throw Error(data.error||'请通过 Finder 双击启动文件，使用自动打开的页面。')
    if(!data.run || data.run.kind!=='study' || !data.run.stats)sessionStorage.removeItem('scoreDraft')
    if(data.quit){document.body.textContent='测试台已关闭。可以关闭本页。';return}
    state=data
    if(action==='deviceDraft'){
      $('#draft-note').textContent='草稿已保存在本机，尚未计入实测。'
    }else if(action!=='folder'){
      render()
      if(['deviceResult','finish'].includes(action)){
        const receipt=document.createElement('p')
        receipt.className='note'
        receipt.setAttribute('role','status')
        receipt.textContent=action==='finish'?'本场已保存。首批已登记 '+state.batch.slots+' / 5。':'手机结果已保存，临时访问已关闭。'
        app.prepend(receipt)
      }
    }
  }catch(e){
    $('#err').textContent=e.message
    if(action==='deviceDraft' && $('#draft-note')) $('#draft-note').textContent='草稿未保存，请检查测试台连接。'
    window.scrollTo(0,0)
  }
  finally{waiting=false;buttons.forEach(b=>b.disabled=false)}
}
function title(k,h){return '<div class="tag">'+k+'</div><h1>'+h+'</h1>'}
function observations(b){
  if(!b.slots)return ''
  const blockers=Object.entries(b.blockers).sort((a,b)=>b[1]-a[1]).map(([code,n])=>{
    const [,task,key]=code.split('-')
    const i=Number(task?.slice(1))-1
    const reason=reasonMap[i]?.[key]
    return (steps[i]||'其他')+' · '+(typeof reason==='string'?reason:'其他或未观察')+' '+n+' 人'
  })
  return '<details><summary>查看匿名汇总</summary>'+
    '<p>主持人逐项观察　'+steps.map((s,i)=>s+' '+b.stages[i]).join('　·　')+'</p>'+
    '<p>看懂筹满及模拟性质　是 '+b.t5.yes+'　否 '+b.t5.no+'　未观察 '+b.t5.miss+'</p>'+
    (blockers.length?'<p>首次受阻　'+blockers.join('　/　')+'</p>':'')+
    '<aside>各项独立统计。完整通过还需核对账本，T5 仅供诊断。撤回和技术中断不参与逐项统计。</aside></details>'
}
function home(){
  const b=state.batch
  const history=Object.entries(state.device||{}).map(([name,d])=>'<p>'+escapeHtml(name)+' · '+d.checks.map((k,i)=>labels[i]+outcomes[k]).join(' / ')+(d.build!==state.build?'（旧构建）':'')+'</p>').join('')
  app.innerHTML=title(state.sandbox?'验证沙盒 · 不计入真人':'PAWRELAY　/　12','今天想测什么？')+
  '<div class="grid"><section class="card hero"><span class="tag">01　约 5 分钟</span><h2>拿手机扫码自测</h2><p>手机与 Mac 连同一私人 Wi-Fi。手动开启后才允许手机访问，20 分钟后自动关闭。</p><div class="actions">'+button('wifi','准备手机测试',true)+'</div></section>'+
  '<section class="card"><span class="tag">02　每人约 10 分钟</span><h2>请 5 位成年人独立试用</h2><p>一台 Mac 就够了。自动打开两个隔离的 Chrome 窗口，先自己演练，再请真人操作。</p><div class="actions">'+button('practice','先演练，不计分',true)+(!b.locked&&b.slots<5?button('brief','真人试用'):'')+'</div></section></div>'+
  '<section><div class="row"><h2>首批进度　'+b.slots+' / 5</h2><b>'+b.result+'</b></div><div class="track">'+Array.from({length:5},(_,i)=>'<i class="'+(i<b.slots?'on':'')+'"></i>').join('')+'</div>'+
  '<p>平时不接触救助或众筹 '+b.unfamiliar+' 人（至少 2 人）</p><p>已核实独立完成 '+b.success+' 人　·　待核对 '+b.conflicts+'　·　技术中断 '+b.technical+'　·　撤回 '+b.withdrawn+'</p>'+
  (b.locked?'<p class="warning">构建已变，原批次封存。请勿合并不同版本的试用。</p>':'')+
  observations(b)+
  history+'<div class="actions">'+button('card','英文任务卡')+button('folder','查看本地记录')+'</div></section><aside>构建 '+state.build+'　·　不采集姓名、联系方式或私人照片。试用结果不代表真实捐赠。</aside>'
}
function clock(r){
  function tick(){
    const s=Math.floor((Date.now()-r.started)/1000)
    const phone=r.kind==='device'
    if(phone&&s>=1200){
      if(!waiting) draftQueue.then(()=>send('state'))
      return
    }
    const t=phone?1200-s:s
    if($('#time'))$('#time').textContent=(phone?'剩余 ':'用时 ')+Math.floor(t/60)+' 分 '+t%60+' 秒'
  }
  tick();timer=setInterval(tick,1000)
}
function phone(r){
  const live=title(state.sandbox?'验证沙盒 · 无手机连接':'仅限同一可信 Wi-Fi','用手机相机扫这里')+'<div class="grid"><section class="center">'+
    (r.qr?'<img class="qr" alt="手机测试入口二维码" src="'+r.qr+'">':'<p>二维码不可用，请在手机浏览器输入下方地址。</p>')+
    '<code>'+r.base+'</code><p id="time"></p><aside>打不开时，确认两端连同一非访客网络。只使用虚构信息。关闭本页不会立即停服，请点下方停止按钮。</aside></section>'
  const offline=title('局域网已关闭','核对手机测试草稿')+'<div class="grid"><section><h2>无需重新扫码</h2><p>仅保留已选项目，没有恢复手机连接。请核对实测内容，没做的保留「未测」。</p></section>'
  app.innerHTML=(r.offline?offline:live)+
    '<section><h2>在 Mac 记录结果</h2>'+choice('platform','手机系统',{'':'请选择',ios:'iPhone',android:'Android'})+
    choice('c0','① Demo studio → New pet<br>弹出键盘后仍能滚动、填写和提交',outcomes)+
    choice('c1','② 原生分享需安全连接<br>普通 HTTP 请记「环境受限」',{unknown:'未测',blocked:'环境受限'})+
    choice('c2','③ 宠物页打开分享卡<br>取消选图或拒绝权限，仍能复制链接',outcomes)+
    choice('c3','④ 开启 VoiceOver 或 TalkBack<br>依次读出金额、按钮和确认状态',outcomes)+'</section></div>'+
    '<p id="draft-note" role="status">'+(r.draft.version?'已恢复本机草稿，尚未计入实测。':'选择后自动存为草稿。')+'</p>'+
    check('confirmed','由我在实体手机上操作，以上为实测结果。保存将更新同系统的上次记录。')+
    '<div class="actions">'+button('deviceResult','保存并停止',true)+button('end',r.offline?'放弃草稿':'不保存，立即停止')+'</div>'
  $('#platform').value=r.draft.platform
  r.draft.checks.forEach((x,i)=>$('#c'+i).value=x)
  for(const el of app.querySelectorAll('select')){
    el.onchange=()=>{
      const data=phoneValues()
      $('#confirmed').checked=false
      $('#draft-note').textContent='正在保存草稿…'
      draftQueue=draftQueue.then(()=>send('deviceDraft',{...data,version:state.run.draft.version}))
    }
  }
  if(!r.offline)clock(r)
}
function phoneValues(){
  return {platform:$('#platform').value,checks:labels.map((_,i)=>$('#c'+i).value)}
}
function interrupted(){
  return '<div class="actions">'+button('technical','技术中断')+button('withdrawn','受试者撤回')+'</div>'
}
function active(r){
  const practice=r.kind==='practice'
  const b=state.batch
  app.innerHTML=title(practice?'演练 · 不写入真人批次':'第 '+b.slots+' 位 · 只给受试者看 Chrome 窗口','让受试者独立完成 T1–T5')+
    '<section><h2 id="time"></h2><p>大窗口 A 为网站，窄窗口 B 显示英文任务卡并充当好友。受试者可在 B 的地址栏打开收到的链接。请勿指点操作。若需保留任务卡，可让受试者在 B 中另开标签页。</p><p>单步连续卡住 3 分钟或接受提示，记为需要协助。T5 结束请回到此页，在任何退款之前锁定结果。</p><div class="actions">'+button('freeze','T5 结束，核对本场',true)+'</div></section>'+
    (practice?'<div class="actions">'+stopButton()+'</div>':interrupted())
  clock(r)
}
function score(r) {
  const m=r.stats
  const practice=r.kind==='practice'
  app.innerHTML=title(practice?'仅供演练 · 不计分':'主持人填写 · 受试者离开后操作','核对本场结果')+
    '<section><div class="note">有效开链 '+m.visits+'　·　结账 '+m.started+'　·　有效会话 '+m.donors+'　·　过滤 '+m.filtered+'　·　接力净额 RM'+(m.netSen/100).toFixed(2)+'</div>'+
    '<p>'+(m.matched?'账本显示同一项目已由两方补齐。独立完成情况仍由主持人判断。':'账本未确认完整接力。如人工记录均为通过，将标记为待核对。')+'</p>'+
    steps.map((s,i)=>choice('s'+i,'T'+(i+1)+'　'+s,{'':'请选择',pass:'独立完成',assist:'需要协助',fail:'未完成',miss:'未观察'})).join('')+
    choice('t5','T5　看懂筹满及模拟性质',{'':'请选择',yes:'是',no:'否',miss:'未观察'})+
    '<div id="reason"></div>'+(!practice?check('attested','以上为我本人观察，未把演练、自动化或他人协助计为独立完成。'):'')+
    '<div class="actions">'+(practice?stopButton():button('finish','保存并关闭两窗口',true))+'</div></section>'+(practice?'':interrupted())
  // Per-tab transient choices. Never restore the facilitator's attestation.
  function firstIssue(){return steps.findIndex((_,i)=>$('#s'+i).value!=='pass')}
  function reason(previous){
    const first=firstIssue()
    $('#reason').innerHTML=first<0||!$('#s'+first).value?'':choice('code','第一次受阻的原因',{'':'请选择',...reasonMap[first],OTHER:'其他或未观察'})
    if($('#code') && previous?.first===first && previous.code)$('#code').value=previous.code
  }
  function snapshot(){
    return {id:r.id,first:firstIssue(),code:$('#code')?.value,steps:steps.map((_,i)=>$('#s'+i).value),t5:$('#t5').value}
  }
  let last=snapshot()
  if(!practice){
    let saved
    try { saved=JSON.parse(sessionStorage.getItem('scoreDraft')) } catch {}
    if(saved?.id===r.id && saved.steps?.length===4){
      steps.forEach((_,i)=>$('#s'+i).value=saved.steps[i])
      $('#t5').value=saved.t5
      reason(saved)
      last=snapshot()
    }
  }
  app.querySelector('section').onchange=e=>{
    if(e.target.tagName!=='SELECT')return
    if(e.target.id.startsWith('s'))reason(last)
    last=snapshot()
    if(!practice){
      $('#attested').checked=false
      sessionStorage.setItem('scoreDraft',JSON.stringify(last))
    }
  }
}
function render(){
  clearInterval(timer)
  const r=state.run
  $('#quit').hidden=!!r
  if(r?.kind==='device')phone(r)
  else if(r)r.stats?score(r):active(r)
  else if(state.batch.pending)app.innerHTML=title('本次已中断','上次试用没有完成登记')+'<p>已保留席位，请如实选择中断原因。不能将同一人重测计为新参与者。</p>'+interrupted()
  else home()
  window.scrollTo(0,0)
}
$('#quit').onclick=()=>send('quit')
app.onclick=e=>{
  const act=e.target.dataset.act
  if(!act)return
  if(act==='back')return render()
  if(state.run?.kind==='device' && ['deviceResult','end'].includes(act)){
    if(act==='end' && state.run.draft.version && !confirm('将放弃本次手机草稿，之前已确认的结果不变。确定放弃？'))return
    const data={...phoneValues(),confirmed:$('#confirmed').checked}
    return draftQueue.then(()=>send(act,{...data,version:state.run.draft.version}))
  }
  if(act==='folder'||act==='freeze'||act==='end')return send(act)
  if(act==='card')app.innerHTML=sheet()+'<div class="actions">'+button('print','打印')+back()+'</div>'
  if(act==='print')window.print()
  if(act==='wifi')app.innerHTML=title('手机自测','确认两端都在私人 Wi-Fi')+'<section>接下来仅通过所选 Wi-Fi 网卡开放一个临时 HTTP 演示，局域网内其他设备也可能访问。请勿使用公共网络、输入私人信息或发送真实消息。'+check('trusted','我确认是可信私人网络，同意临时开启。')+'<div class="actions">'+button('device','开启并显示二维码',true)+back()+'</div></section>'
  if(act==='device')return send('begin',{kind:'device',trusted:$('#trusted').checked})
  if(act==='practice')return send('begin',{kind:'practice'})
  if(act==='brief')app.innerHTML=title('真人试用 · 第 '+(state.batch.slots+1)+' 位','先读知情说明，再开始')+'<section>'+state.prompts.slice(0,3).map(s=>'<p lang="en">'+escapeHtml(s)+'</p>').join('')+
    '<aside>前五人中至少两位平时不接触救助或公益众筹。请事先说明可随时停止，手动提交前可以撤回。</aside>'+
    choice('experience','平时接触救助或公益众筹吗？',{'':'请选择',no:'不接触',yes:'接触'})+
    check('consent','受试者知情同意，是首次参与的独立成年人，未参与项目开发。本场为现场真人试用。')+
    '<div class="actions">'+button('study','开两扇隔离窗口',true)+back()+'</div></section>'
  if(act==='study'){
    const choice=$('#experience').value
    if(!choice||!$('#consent').checked){$('#err').textContent='请先选择背景并确认参与条件。';return}
    return send('begin',{kind:'study',consent:true,unfamiliar:choice==='no'})
  }
  if(act==='finish')return send('finish',{steps:steps.map((_,i)=>$('#s'+i).value),code:$('#code')?.value,t5:$('#t5').value,attested:$('#attested').checked})
  if(['withdrawn','technical'].includes(act)&&confirm('本场保留席位，仅记录中断类别，不记录个人操作。确认结束？'))return send('end',{reason:act})
  $('#err').textContent=''
  if(!['print','withdrawn','technical'].includes(act))window.scrollTo(0,0)
}
send('state')
