(() => {
  'use strict';
  const P = {
    sn:'26792:145804',hub:'26792:147598',siteAddress:'26804:515',filledAddress:'26792:146627',equipment:'26804:70',engineer:'26804:292',outTip:'26804:944',inTip:'26804:1249',
    sys:'26804:1897',sysFilled:'26804:2707',accessories:'26804:2900',check:'26804:6332',list:'26804:5056',info:'26805:121',passChoice:'26805:1121',issueChoice:'26805:1483',
    pass:'26805:491',issue:'26805:708',single:'26805:1980',checked:'26805:2469',electrical:'26805:2721',cables:'26805:3425',water:'26805:3730',
    photos:'26807:147312',review:'26807:148808',follow:'26808:182',finish:'26808:624'
  };
  const R=window.recordViews.routes;
  const recordScroll=new Map();
  let viewedRecord=window.recordViews.demoHistory[0], historyQuery='', viewedGroup='Installation site';
  const checkTemplates=window.recordViews.checkTemplates;
  const groupTemplates=Array.from(checkTemplates.keys());
  const hubs=[P.hub,'26804:1454','26804:3515','26807:146873','26807:148387'];
  const hubStage={...Object.fromEntries(hubs.map((id,i)=>[id,i])), '26804:3301':1,'26804:3742':2,'26807:147093':3,'26807:148600':4, 'installation-complete':4};
  const sourceDialogs = new Map([
    [R.qr,P.sn], [R.group,R.site], [R.follow,R.review], ...groupTemplates.map(id=>[id,P.list]), [P.outTip, P.equipment], [P.inTip, P.equipment], [P.info, P.list], [P.passChoice, P.list],
    [P.issueChoice, P.list], [P.pass, P.list], [P.issue, P.list], [P.cables, P.electrical], [P.follow, P.review]
  ]);
  const steps=[P.siteAddress,P.sys,P.check,P.photos];
  const labels=['Device & Personnel','System Setup','On-site Checks','Photo Evidence'];
  const groups=[
    ['Installation site','Outdoor unit clearances','Indoor service clearance','Refrigerant safety zone'],
    ['Electrical safety','Breaker, RCD & cables','Earthing test','Wiring & external loads'],
    ['Water circuit','System flush','Filter check','Leak check','Air purge','Pump & flow','Flow protection test','Pressure-reducing valve'],
    ['Freeze protection & water quality','Pipe frost protection','Water quality & treatment']
  ];
  const applicableCheck=(name,fields)=>name!=='Indoor service clearance'||fields.indoor!=='No';
  const photos=['Installation site','Water circuit overview','Electrical protection','On-site readings','Additional close-ups'];
  const personnelFields = {engineer:'Commissioning Engineer',phone:'Contact phone',company:'Company'};
  const outdoorModels = ['STU1-C16R290', 'STU1-C12R290', 'STU1-C10R290'];
  const indoorModels = ['STN1-C02', 'STN1-C01', 'STN1-C03'];
  const appAccount = window.heatAccount || {username:'Admin_howie'};
  const value=Object.create(null), media=new Map(), checks=new Map(), done=new Set(), trail=[];
  const records=window.heatRecords;
  let activeRecord, activeKey='', enteringFromBack=false;
  let ctx, modal, lastTrigger, toastTimer, sourceTrigger, checkName=groups[0][1], pendingResult='', expectedId, lastId, groupOpen=null, stagedResult='';
  const el=(tag,cls,txt)=>{const n=document.createElement(tag); if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
  const css=el('style');
  css.textContent=`
  .ix-hit,.ix-input,.ix-extra{position:absolute;box-sizing:border-box;z-index:5;pointer-events:auto;font:inherit;color:#17203f}
  button.ix-hit{border:0;background:transparent;padding:0;cursor:pointer;appearance:none;-webkit-tap-highlight-color:transparent}
  button.ix-hit:disabled,.ix-sheet button:disabled{cursor:default}
  .ix-action-disabled{background:#bdc7d4!important}
  .ix-sheet .ix-actions button:disabled{color:#9aa3b4}
  .ix-hit:focus,.ix-input:focus,.ix-modal button:focus{outline:none}
  .keyboard-focus .ix-hit:focus-visible,.keyboard-focus .ix-modal button:focus-visible{outline:2px dashed #525959;outline-offset:1px}
  .ix-input{margin:0;border:0;background:transparent;padding:0;resize:none;line-height:1.35;outline:0;box-shadow:none;border-radius:0;appearance:none}
  .ix-input::placeholder{opacity:1;color:#959aaa;text-transform:var(--placeholder-case,none)}.ix-input:focus::placeholder,.ix-modal input:focus::placeholder,.ix-modal textarea:focus::placeholder{color:transparent}
  button.ix-hit.ix-radio{background:white;font-size:14px;text-align:left;display:flex;align-items:center;gap:8px}
  .ix-radio:before{content:'';width:14px;height:14px;border-radius:50%;border:1px solid #a3a8b4;box-sizing:border-box}.ix-radio.on:before{border:4px solid #17203f}
  .ix-modal{position:absolute;inset:0;background:#0009;display:flex;align-items:flex-end;z-index:10;color:#141e3d;font:14px/1.4 Inter,-apple-system,BlinkMacSystemFont,sans-serif}
  .ix-modal-center{align-items:center;justify-content:center}
  .ix-sheet{display:flex;flex-direction:column;width:100%;max-height:calc(100% - 24px);overflow:hidden;background:white;border-radius:16px 16px 0 0}
  .ix-modal-center .ix-sheet{width:calc(100% - 64px);border-radius:12px}
  .ix-sheet h2{margin:0;padding:16px;min-height:54px;border-bottom:1px solid #e8e8e8;font-size:16px;font-weight:var(--dialog-title-weight);text-align:center;overflow-wrap:anywhere}
  .ix-modal-center h2{border:0;background:linear-gradient(180deg,#e1edf7,#fff);min-height:56px}
  .ix-sheet-body{overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
  .ix-sheet-body>p{margin:0;padding:16px;color:#515b70}
  .ix-modal-center .ix-sheet-body>p{text-align:center;padding:4px 20px 18px}
  .ix-sheet button,.ix-sheet input,.ix-sheet textarea{font:inherit}
  .ix-sheet button{border:0;cursor:pointer;color:#141e3d;background:transparent}
  .ix-sheet .ix-opt,.ix-sheet .ix-source{display:flex;align-items:center;justify-content:space-between;width:100%;padding:12px 16px;min-height:48px;text-align:left}
  .ix-sheet .ix-opt[aria-checked=true]::after{content:'✓';color:white;background:#141e3d;width:20px;height:20px;text-align:center;border-radius:50%;line-height:20px}
  .ix-sheet .ix-source+.ix-source{border-top:1px solid #f1f2f5}
  .ix-actions{display:flex;flex:none;justify-content:stretch;border-top:8px solid #f4f6f8}
  .ix-actions button{position:relative;flex:1;min-height:48px;padding:10px 6px}
  .ix-actions button:last-child{font-weight:600}
  .ix-actions button+button::before{content:'';position:absolute;left:0;height:24px;top:calc(50% - 12px);border-left:1px solid #edf0f3}
  .ix-modal-center .ix-actions{border-top:1px solid #e8e8e8}
  .ix-home{flex:none;margin:11px auto 8px;width:134px;height:5px;border-radius:4px;background:#000}
  .ix-sheet textarea{display:block;border:0;background:#f6f8fa;border-radius:8px;width:calc(100% - 32px);padding:12px;color:inherit;margin:8px 16px 16px;min-height:72px;resize:vertical}
  .ix-sheet textarea[hidden]{display:none}
  .ix-sheet img{display:block;width:100%;height:auto;max-height:50vh;object-fit:contain}
  .ix-calendar{padding:8px 16px 14px}
  .ix-calendar-nav{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ix-calendar-nav button{width:42px;height:42px;font-size:22px}
  .ix-calendar-days{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
  .ix-calendar-days span{align-self:center;font-size:12px;color:#667189}
  .ix-calendar-days button{min-height:36px;border-radius:6px}
  .ix-calendar-days button[aria-pressed=true]{color:white;background:#141e3d}
  .ix-popup-close{position:absolute;right:8px;top:7px;width:40px;height:40px;color:#141e3d;border:0;background:transparent;cursor:pointer;font:23px/1 Inter,sans-serif;z-index:6}
  .ix-follow-list{overflow:auto;display:grid;align-content:start;gap:8px;padding:4px 0}
  .ix-follow-list p{display:flex;align-items:center;gap:8px;margin:0;padding:12px;min-height:45px;border-radius:10px;background:#f6f8fa}
  .ix-follow-list p::before{content:'!';display:inline-grid;place-items:center;width:15px;height:15px;flex:none;border-radius:50%;color:white;background:#eba823;font-size:11px;font-weight:700}
  .ix-toast{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#18213be8;color:white;border-radius:8px;padding:10px 16px;font:14px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;text-align:center;width:max-content;max-width:80%;box-sizing:border-box;z-index:1005;pointer-events:none}
  .ix-gallery{z-index:5;pointer-events:auto;display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;align-items:flex-start}
  .ix-gallery>div{position:relative;flex:0 0 74px;padding-top:4px}
  .ix-gallery button{border:0;margin:0;padding:0;cursor:pointer;background:transparent}
  .ix-gallery img{width:70px;height:70px;border-radius:8px;display:block;object-fit:cover}
  .ix-gallery button+button{position:absolute;right:0;top:0;width:18px;height:18px;background:#0009;color:white;border-radius:100%;font:16px/18px sans-serif}
  .ix-extra{background:white;border-radius:8px;font-size:14px;padding:10px 12px}.ix-extra button{display:block;width:100%;text-align:left;border:0;background:white;padding:7px 0;font:inherit;color:#4e5873;cursor:pointer}
  `;document.head.insertBefore(css,document.querySelector('link[href^="./form-controls.css"]'));

  function go(id,remember=true,options) {
    if(!id)return;
    if (sourceDialogs.has(id) && !sourceDialogs.has(ctx?.id)) sourceTrigger = document.activeElement?.getAttribute('aria-label');
    if(id!==ctx?.id && ctx?.board.recordPage && !sourceDialogs.has(ctx.id))
      recordScroll.set(ctx.id,window.heatRenderer.viewport.scrollTop);
    if(id!==ctx?.id && remember && ctx && !sourceDialogs.has(id))trail.push(ctx.id);
    expectedId=id;
    enteringFromBack=Boolean(options?.backward);
    close();
    window.heatRenderer.navigate(id,options);
  }
  function redraw(){const scrollTop=window.heatRenderer.viewport.scrollTop;window.heatRenderer.render(ctx.id,{force:true,scrollTop});}
  function snapshot(){
    return {fields:{...value}, images:new Map([...media].map(([key,urls])=>[key,[...urls]])),
      checks:new Map([...checks].map(([key,result])=>[key,{...result}])), completed:new Set(done)};
  }
  function showRecord(record){
    viewedRecord=record;
    recordScroll.delete(R.detail);
    go(R.detail);
  }
  function recordView(c){
    window.recordViews.render(c,{
      record:viewedRecord, history:records.list('submitted').concat(window.recordViews.demoHistory),
      query:historyQuery, setQuery:q=>{historyQuery=q;}, group:viewedGroup, groups, photos, sn:P.sn,
      go, bindBack:bindTop, bubble, dismiss:dismissSource, openRecord:showRecord,
      nameplate:indoor=>go(indoor?P.inTip:P.outTip),
      openGroup:name=>{viewedGroup=name;go(R.group);},
      preview:(title,src)=>{
        const panel=sheet(title,true),img=el('img');img.src=window.heatAsset(src);img.alt=title;
        panel.append(img);actions(panel,[['Close',close]]);
      }
    });
  }
  function saveActive(status='draft'){
    if(!activeRecord)return;
    Object.assign(activeRecord,snapshot(),{status,updated:Date.now()});
    records.save(activeRecord);
  }
  function resetEditor(){
    for(const key of Object.keys(value))delete value[key];
    media.clear();checks.clear();done.clear();groupOpen=null;
    activeRecord=null;activeKey='';trail.length=0;
  }
  function openDraft(record){
    resetEditor();
    activeRecord=record;activeKey=record.key;
    Object.assign(value,record.fields,{sn:record.sn});
    for(const [key,urls] of record.images)media.set(key,[...urls]);
    for(const [key,result] of record.checks)checks.set(key,{...result});
    for(const index of record.completed)done.add(index);
    const hub=progressBoard();
    trail.push(P.sn);
    if(record.resume && !(record.resume in hubStage))trail.push(hub);
    go(record.resume && !(record.resume in hubStage)?record.resume:hub,false);
  }
  function register(sn){
    const existing=records.list('draft').find(row=>row.sn.toLowerCase()===sn.toLowerCase());
    openDraft(existing||{key:crypto.randomUUID?.()||('record-'+Date.now()+'-'+Math.random()),
      sn,name:'Heat pump',plant:'',fields:{sn},images:new Map(),checks:new Map(),completed:new Set()});
  }
  document.addEventListener('heat:storage-unavailable',()=>toast('Record saved for this session only.'));
  window.addEventListener('pagehide',()=>saveActive());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveActive();});
  const hasText = (key,fields=value) => Boolean(fields[key]?.trim());
  const addressReady = () => ['address','installDate','commissionDate'].every(key=>hasText(key));
  const equipmentReady = () => hasText('model') && hasText('outSN');
  const personnelReady = () => Object.keys(personnelFields).every(key=>hasText(key));
  function missingWaterFields(fields) {
    const required = [
      ['volume','Estimated effective system water volume'],
      ...(fields.freeze==='Glycol' ? [['glycolType','Glycol type'],['concentration','Measured system concentration']] : []),
      ['waterQuality','Water quality / treatment basis'],
      ['refrigerant','Was refrigerant work performed?']
    ];
    return required.filter(([key])=>{
      if(key==='refrigerant')return !['Yes','No'].includes(fields[key]);
      if(key==='volume'||key==='concentration')return !/^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(fields[key]?.trim()||'');
      return !hasText(key,fields);
    });
  }
  function evidenceReady(){
    if(value.evidence===evidence[0])return Boolean(media.get('Electrical test evidence')?.length);
    return evidence.includes(value.evidence) && hasText('evidence:'+value.evidence);
  }
  const deviceReady = () => addressReady() && equipmentReady() && personnelReady();
  const waterReady = () => !missingWaterFields(value).length;
  const siteReady = () => evidenceReady() && waterReady();
  function checkCompletedSections(){
    if(activeKey){
      if(done.has(0)&&!deviceReady())done.delete(0);
      if(done.has(2)&&!siteReady())done.delete(2);
    }
  }
  function refreshValidation(){
    checkCompletedSections();
    ctx?.refreshAction?.();
    if(activeKey)saveActive();
  }
  function gatedAction(c,label,allowed,perform){
    const title=c.at(label);
    const button=c.click(title,()=>{if(allowed())perform();});
    c.refreshAction=()=>{
      button.disabled=!allowed();
      title.parent.element.classList.toggle('ix-action-disabled',button.disabled);
    };
    c.refreshAction();
  }
  function complete(i) {
    done.add(i);
    if(activeRecord)activeRecord.resume=null;
    trail.length = 0;
    go(progressBoard(), false);
  }
  function progressBoard() {
    checkCompletedSections();
    const first=steps.findIndex((_,i)=>!done.has(i));
    return first<0?hubs.at(-1):hubs[first];
  }
  function dismissSource() {
    const target = window.heatRenderer.backdrop?.id || sourceDialogs.get(ctx.id);
    go(target, false);
    const trigger = Array.from(document.querySelectorAll('button[aria-label]')).find(button => button.getAttribute('aria-label') === sourceTrigger);
    trigger?.focus({preventScroll: true});
    sourceTrigger = null;
  }
  function toast(msg){document.querySelector('.ix-toast')?.remove(); const box=el('div','ix-toast',msg);box.setAttribute('role','status');document.body.append(box);clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.remove(),2100);}
  function close(){
    if(!modal)return;
    modal.remove();modal=null;
    const original = document.querySelector('#board');
    original.inert = false;
    if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});
    lastTrigger=null;
    window.heatMobile?.syncHistory();
    notifyDemoState();
  }
  function sheet(title, centered=false){
    close();lastTrigger=document.activeElement;
    const original=document.querySelector('#board');
    original.inert=true;
    modal=el('div',centered?'ix-modal ix-modal-center':'ix-modal');
    const panel=el('section','ix-sheet');
    panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',title);
    const content=el('div','ix-sheet-body');
    panel.append(el('h2','',title),content);
    modal.append(panel);document.body.append(modal);
    window.heatMobile?.syncHistory();
    notifyDemoState();
    // Keep the sheet in the same logical coordinate system as the design.
    modal.style.zoom=window.heatRenderer.scale;
    modal.onclick=e=>{if(e.target===modal)close();};
    panel.tabIndex=-1;panel.focus({preventScroll:true});
    return content;
  }
  function btn(label,fn,cls=''){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
  function actions(content,defs){
    const bar=el('div','ix-actions');
    for(const [name,fn] of defs)bar.append(btn(name,fn));
    const panel=content.parentElement;
    panel.append(bar);
    if(!modal.classList.contains('ix-modal-center'))panel.append(el('div','ix-home'));
    return bar;
  }
  function picker(label,options,curr,apply){
    const panel=sheet(label);panel.parentElement.classList.add('ix-select-sheet');panel.setAttribute('role','radiogroup');panel.setAttribute('aria-label',label);let selected=curr;const buttons=[];
    for(const opt of options){const b=btn(opt,()=>{selected=opt;confirm.disabled=false;buttons.forEach(n=>n.setAttribute('aria-checked',String(n.textContent===opt)));},'ix-opt');
      b.setAttribute('role','radio');b.setAttribute('aria-checked',String(curr===opt));panel.append(b);buttons.push(b);}
    const confirm=actions(panel,[['Cancel',close],['Confirm',()=>{close();apply(selected);}]]).lastElementChild;
    confirm.disabled=!options.includes(selected);
  }
  function inspect(title,message){const p=sheet(title,true);p.append(el('p','',message));actions(p,[['Got it',close]]);}
  function bubble(trigger,message) {
    const existing=document.querySelector('.ix-bubble');
    if (existing) {
      existing.remove();
      return;
    }
    const box=el('div','ix-bubble',message);
    box.role='tooltip';
    Object.assign(box.style,{position:'absolute',zIndex:'9',width:'calc(100% - 32px)',left:'16px',
      padding:'9px 12px',borderRadius:'8px',background:'#323232e8',color:'white',fontSize:'13px',pointerEvents:'none'});
    const root=document.querySelector('#board');
    root.append(box);
    const anchor=trigger.getBoundingClientRect(), bounds=root.getBoundingClientRect(), scale=window.heatRenderer.scale;
    const arrow=el('span');
    const above=(anchor.top-bounds.top)/scale>box.offsetHeight+14;
    const y=above?anchor.top:anchor.bottom;
    box.style.top=((y-bounds.top)/scale+(above?-box.offsetHeight-5:5))+'px';
    Object.assign(arrow.style,{position:'absolute',width:'8px',height:'8px',background:'#323232e8',rotate:'45deg',
      left:((anchor.left+anchor.width/2-bounds.left)/scale-20)+'px',[above?'bottom':'top']:'-4px'});
    box.append(arrow);
    setTimeout(()=>box.remove(),3500);
    document.addEventListener('pointerdown',()=>box.remove(),{once:true,capture:true});
    document.getElementById('viewport').addEventListener('scroll',()=>box.remove(),{once:true});
  }
  function calendar(label,current,apply) {
    const panel=sheet('Choose date');
    panel.parentElement.classList.add('ix-date-sheet');
    panel.parentElement.setAttribute('aria-label',label);
    const read=window.dateWheels(panel,current);
    actions(panel,[['Cancel',close],['Confirm',()=>{const date=read();close();apply(date);}]]);
  }
  function releasePhoto(url){
    if(url?.startsWith('blob:'))records.releasePhoto(url);
  }
  function removePhoto(key,index){
    const pictures=[...(media.get(key)||[])], [removed]=pictures.splice(index,1);
    releasePhoto(removed);
    media.set(key,pictures);
    close();redraw();
  }
  function photo(key,index=null){
    const panel=sheet(index==null?'Add photo':key), pictures=media.get(key)||[], current=index==null?null:pictures[index];
    if(current){const img=el('img');img.src=window.heatAsset(current);img.alt=key;panel.append(img);}
    function choose(capture){
      const input=el('input');input.type='file';input.accept='image/*';if(capture)input.setAttribute('capture','environment');
      input.onchange=()=>{
        const file=input.files?.[0];if(!file)return;
        const updated=pictures.slice(),next=records.photoURL(file);
        if(index==null)updated.push(next);else updated[index]=next;
        releasePhoto(current);
        media.set(key,updated);close();redraw();toast(index==null?'Photo added':'Photo updated');
      };
      input.click();
    }
    panel.append(btn('Take photo',()=>choose(true),'ix-source'),btn('Upload photo',()=>choose(false),'ix-source'));
    if(current)panel.append(btn('Remove photo',()=>removePhoto(key,index),'ix-source'));
    actions(panel,[['Cancel',close]]);
  }
  function build(board,root){
    const nodes=[], coords=new Map(), controls=[], changes=[];
    const scope = sourceDialogs.has(board.id) ? document.getElementById('modal-layers') : root;
    const elements=new Map(Array.from(scope.querySelectorAll('[data-node]'),e=>[e.dataset.node,e]));
    function visit(n,px,py,parent){
      if(n.visible===false)return;
      const record={...n, X:px+(n.x||0),Y:py+(n.y||0),parent,element:elements.get(n.id)};
      coords.set(n.id,record);nodes.push(record);for(const c of n.children||[])visit(c,record.X,record.Y,record);
    }
    board.children.forEach(n=>visit(n,0,0,null));
    const texts=(name)=>nodes.filter(n=>n.text===name && n.element).sort((a,b)=>a.Y-b.Y||a.X-b.X);
    function at(name,i=0){return texts(name)[i];}
    function outer(n,limit=68){
      let p=n;
      while(p?.parent && p.parent.h<=limit && p.parent.w>=p.w && p.parent.w<=345) p=p.parent;
      return p;
    }
    function layer(n){
      if(n?.element?.closest('#bottom-layers'))return document.getElementById('bottom-layers');
      if(n?.element?.closest('#top-layers'))return document.getElementById('top-layers');
      return document.getElementById('scene');
    }
    function place(element,x,y,w,h,n){
      const modalHost=n?.element?.closest('.design-dialog-slot');
      const host=modalHost||layer(n);
      if (modalHost) {
        x -= Number(modalHost.dataset.originX);
        y -= Number(modalHost.dataset.originY);
      }
      element.classList.add('ix-positioned'); Object.assign(element.style,{position:'absolute',left:x+'px',width:w+'px',height:h+'px'});
      if(host.id==='bottom-layers')element.style.bottom=(board.h-y-h)+'px';else element.style.top=y+'px';
      host.append(element);controls.push({element,y,h,host,source:n});return element;
    }
    function hit(x,y,w,h,label,fn,n){const b=btn('',fn,'ix-hit');b.setAttribute('aria-label',label);return place(b,x,y,w,h,n);}
    function click(n,fn,label=n?.text,limit=68){
      if(!n)return;
      const a=outer(n,limit);
      if(a.element?.closest('#flow-footer')){
        const button=btn('',fn,'ix-hit');
        button.setAttribute('aria-label',label);
        Object.assign(button.style,{inset:'0',width:'100%',height:'100%'});
        a.element.append(button);
        return button;
      }
      return hit(a.X,a.Y,a.w,a.h,label,fn,n);
    }
    function add(label,fn,i=0){return click(at(label,i),fn,label);}
    function update(n,text){const t=n?.element?.querySelector('.text-content');if(t)t.textContent=text;}
    function field(n,key,label,options={}){
      if(!n)return;
      const {initial='',placeholder='Please enter',multiline=false,numeric=false,type='text',w=280,transient=false}=options;
      const input=el(multiline?'textarea':'input','ix-input');if(!multiline)input.type=type;
      input.required=Boolean(options.required);
      input.setAttribute('aria-label',label);input.value=transient?initial:value[key]??initial;input.placeholder=placeholder;if(key!=='sn'&&!transient)value[key]=input.value;
      input.inputMode='none';
      input.autocomplete='off';input.spellcheck=false;
      input.style.fontSize=(n.size||15)+'px';input.style.fontFamily=n.element.style.fontFamily;
      const span=n.element.querySelector('.text-content');if(span)span.style.visibility='hidden';
      input.oninput=()=>{
        input.style.textTransform='none';
        if(transient)return;
        value[key]=numeric?input.value.replace(/[^0-9.,-]/g,''):input.value;
        if(numeric&&input.value!==value[key])input.value=value[key];
        refreshValidation();
      };
      input.onkeydown=e=>{
        if(e.isComposing||e.keyCode===229)return;
        if(e.key==='Escape'){e.stopPropagation();input.blur();}
        else if(e.key==='Enter'&&!multiline)input.blur();
      };
      if(options.fullBox){
        input.style.paddingInline=n.x+'px';
        input.style.color=n.color;
        return place(input,n.parent.X,n.parent.Y,n.parent.w,n.parent.h,n);
      }
      return place(input,n.X,n.Y-(multiline?0:6),Math.min(w,355-n.X),multiline?(options.h||64):Math.max(29,(n.h||16)+12),n);
    }
    function showChoice(n,current) {
      update(n,current||'Please Select');
      n.element.classList.add('ix-choice-value');
      n.element.style.width=Math.min(280,330-n.X)+'px';
      n.element.style.color=current?'var(--ink)':'var(--placeholder)';
      n.element.style.textTransform='none';
    }
    function choice(n,key,label,options,initial,onChange){
      if(!n)return;const curr=value[key]||'';showChoice(n,curr);const a=outer(n,40);
      return hit(28,a.Y-3,319,Math.max(33,a.h),label,()=>picker(label,options,curr,v=>{value[key]=v;if(onChange)onChange(v);else redraw();}),n);
    }
    function date(n,key,label){
      if(!n)return;const current=value[key]||'';showChoice(n,current);
      hit(28,n.Y-6,319,34,label,()=>calendar(label,current,selected=>{
        value[key]=selected;
        redraw();
      }),n);
    }
    function radio(n,key,label,initial,fn,caption=n?.text){
      if(!n)return;
      const row=n.parent;
      const selected=value[key]===caption;
      const pair=row.parent;
      const sample=pair.children.flatMap(option=>option.children||[]).find(icon=>icon.name===(selected?'1':'0')&&icon.asset);
      const art=row.element.querySelector('img');
      if(art&&sample)art.src=window.heatAsset(sample.asset);
      n.element.style.color=selected?'var(--ink)':'var(--secondary)';
      const input=el('input','ix-native-radio');
      input.type='radio';input.name=key;input.checked=selected;
      input.setAttribute('aria-label',label+' — '+caption);
      input.onchange=()=>{value[key]=caption;if(fn)fn(caption);else redraw();};
      place(input,row.X,row.Y-6,row.w,row.h+12,n);
      return input;
    }
    function chip(n,key,initial,after){
      if(!n)return;let a=n.parent;while(a?.parent && (a.h<29||a.w<90))a=a.parent;
      if(!a||a.h>58)a=n;
      const selected=!!value[key];
      const accessory=board.id===P.accessories;
      a.element.style.outline='1px solid '+(selected?'#141e3d':'#efefef');
      a.element.style.outlineOffset='-1px';
      n.element.style.color=selected||accessory?'var(--ink)':'var(--secondary)';
      let mark=a.element.querySelector('[data-name="容器 25"]');
      if(selected&&!mark){
        mark=el('img','ix-chip-mark');mark.alt='';
        mark.src=window.heatAsset(accessory?'../assets/img-1b0656ef.svg':'../assets/img-5b5b1ee2.svg');
        mark.width=accessory?12:17;mark.height=accessory?12:11;
        a.element.append(mark);
      }
      if(mark)mark.hidden=!selected;
      const b=hit(a.X,a.Y,a.w,a.h,n.text,()=>{value[key]=!selected;if(after)after();else redraw();},n);
      b.setAttribute('aria-pressed',String(selected));
    }
    function collapseAfter(previous,last){
      const before=typeof previous==='string'?coords.get(previous):previous;
      const end=typeof last==='string'?coords.get(last):last;
      changes.push([before.Y+before.h,end.Y+end.h]);
    }
    function adapt(){
      if(!changes.length)return;
      const map=y=>changes.reduce((v,[start,end,extra])=>v+(extra? (y>=start?extra:0):-Math.max(0,Math.min(y,end)-start)),y);
      for(const n of nodes){
        if(!n.element||n.element.closest('#top-layers,#bottom-layers,#flow-footer'))continue;
        if(changes.some(([s,e,d])=>!d&&n.Y>=s&&n.Y+n.h<=e+.1)){n.element.style.display='none';continue;}
        if(n.transform||n.rotation)continue;
        const delta=map(n.Y)-n.Y-(n.parent?(map(n.parent.Y)-n.parent.Y):0);
        if(delta)n.element.style.top=((n.y||0)+delta)+'px';
        const height=map(n.Y+n.h)-map(n.Y);
        if(height!==n.h&&n.h>40)n.element.style.height=Math.max(0,height)+'px';
      }
      for(const control of controls){
        if(control.host.id!=='scene')continue;
        const source=control.source;
        const removed=changes.some(([start,end,added])=>!added&&(
          (source&&source.Y>=start&&source.Y+source.h<=end+.1)||
          (control.y>=start&&control.y+control.h<=end+.1)
        ));
        if(removed){control.element.hidden=true;control.element.style.display='none';}
        else control.element.style.top=map(control.y)+'px';
      }
      document.getElementById('scene').style.height=map(board.h)+'px';
    }
    return {id:board.id,board,root,nodes,coords,at,texts,hit,add,click,field,choice,date,update,radio,chip,place,changes,collapseAfter,adapt};
  }
  function back(fallback=P.sn){
    const target=trail.pop()||fallback;
    go(target in hubStage ? progressBoard() : target, false, {backward:true});
    if(recordScroll.has(target))window.heatRenderer.viewport.scrollTop=recordScroll.get(target);
  }
  function bindTop(c,fallback){
    if(window.heatMobile){
      window.heatMobile.bindBack(()=>back(fallback));
      return;
    }
    const top=c.nodes.find(n=>n.element?.closest('#top-layers')&&n.Y<90);
    c.hit(3,43,46,45,'Back',()=>back(fallback),top);
  }
  function tip(c,id,label,open){
    const n=c.coords.get(id);if(n?.element)c.hit(n.X-6,n.Y-6,Math.max(n.w+12,28),Math.max(n.h+12,28),label,open,n);
  }
  function snScreen(c){
    const field=c.at('Please Enter');if(c.at('Enter your email')?.element)c.at('Enter your email').element.style.visibility='hidden';
    c.field(field,'sn','Heat pump serial number',{required:true,placeholder:'Please Enter',w:255});
    function scan(){
      const p=sheet('Scan heat pump QR code');p.append(el('p','','Use the sample nameplate to try scanning a heat pump.'));
      actions(p,[['Cancel',close],['Scan sample QR',()=>{value.sn='DEMO-OUTDOOR-001';close();redraw();toast('Sample SN filled in');} ]]);
    }
    c.add('Where is the QR code?',()=>go(R.qr));
    tip(c,'26792:145834','Scan heat pump QR code',scan);
    gatedAction(c,'Register',()=>records.loaded&&hasText('sn'),()=>register(value.sn.trim()));
    const section=c.at('Unsubmitted').parent;
    section.element.hidden=true;
    const drafts=el('section','draft-section');
    drafts.style.paddingTop=section.Y+'px';
    drafts.append(el('h2','draft-title','Unsubmitted'));
    const list=el('div','record-list');
    drafts.append(list);
    const scene=document.getElementById('scene');
    scene.append(drafts);
    scene.style.height='auto';
    scene.style.minHeight=c.board.h+'px';
    for(const record of records.loaded?records.list('draft'):[]){
      list.append(window.recordViews.listCard(record,'Edit',()=>openDraft(record)));
    }
    if(records.loaded && !list.childElementCount)list.append(el('p','record-empty','No unsubmitted records'));
    const openHistory=()=>{historyQuery='';recordScroll.clear();go(R.history);};
    if(window.heatMobile)window.heatMobile.recordHeader(openHistory);
    else tip(c,'26809:3','Installation history',openHistory);
    const backIcon=c.nodes.find(n=>n.name==='svg'&&n.Y<95);
    if(backIcon?.element)c.click(backIcon,()=>inspect('Installation','This is the entry screen for the installation preview.'),'Back',28);
  }
  function overview(c){
    checkCompletedSections();
    const rail=c.nodes.find(n=>n.name==='时间轴');
    const headings=c.nodes.filter(n=>n.name==='组合 3062' && n.parent?.parent?.id===rail.parent.id);
    const gaps=[];
    for(const heading of headings){
      heading.element.classList.add('overview-step-heading');
      heading.element.style.background='transparent';
      const start=heading.Y-rail.Y,end=start+heading.h;
      if(end>0)gaps.push(`black ${start}px, transparent ${start}px ${end}px, black ${end}px`);
    }
    // Interrupt the line at each heading without painting a flat patch over the gradient.
    rail.element.classList.add('overview-step-line');
    const mask='linear-gradient(to bottom, '+gaps.join(', ')+')';
    rail.element.style.webkitMaskImage=mask;
    rail.element.style.maskImage=mask;
    const completeBoard = window.boards.find(board => board.id === 'installation-complete');
    const pendingBoard = window.boards.find(board => board.id === P.hub);
    const variantCard = (board, index) => board.children.find(node => node.name === 'communication').children[index + 1].children[0];
    for(const [i,label] of labels.entries()){
      const n=c.at(label);
      const card=n?.parent?.parent;
      if(!card?.element) continue;
      const completed=done.has(i);
      card.element.dataset.task=label;
      card.element.dataset.status=completed?'complete':'pending';
      const variant=variantCard(completed?completeBoard:pendingBoard,i);
      for (const name of ['标签','组合 3067']) {
        const original=card.children.find(node=>node.name===name);
        const replacement=variant.children.find(node=>node.name===name);
        const element=original&&c.coords.get(original.id)?.element;
        if (element && replacement && original.id!==replacement.id) element.replaceWith(window.heatRenderer.makeNode(replacement));
      }
      c.hit(card.X,card.Y,card.w,card.h,label,()=>go(i===1&&(value.zones||value.tank)?P.sysFilled:steps[i]),n);
    }
    const ready=steps.every((_,i)=>done.has(i));
    const submit=c.at('Submit');
    submit.parent.element.style.background=ready?'#141e3d':'#bdc7d4';
    c.click(submit,()=>go(P.review)).disabled=!ready;
    bindTop(c,P.sn);
  }
  function modelChoice(c,key,label,models){
    const text=c.at(models[0]);
    const trigger=c.click(text,()=>{
      const current=value[key];
      const options=current&&!models.includes(current)?[current,...models]:models;
      picker(label,options,current,selected=>{
        value[key]=selected;
        display();
        refreshValidation();
      });
    },label,66);
    trigger.setAttribute('aria-haspopup','dialog');
    function display(){
      const selected=value[key];
      c.update(text,selected||'Please Select');
      text.element.style.width='calc(100% - 24px)';
      text.element.style.color=selected?'var(--secondary)':'var(--placeholder)';
      trigger.setAttribute('aria-description',selected||'Please Select');
    }
    display();
  }
  function device(c){
    if([P.outTip,P.inTip].includes(c.id)){c.add('I got it',dismissSource);return;}
    bindTop(c,P.hub);
    const caption=c.nodes.find(n=>n.text?.endsWith('editable.Fill in'));
    const link=caption?.element?.querySelector('.text-content span:last-child');
    if(link){
      const action=btn('Fill in',fillDemoPage,'ix-fill-link');
      if(c.id===P.engineer&&link.previousElementSibling)
        link.previousElementSibling.textContent=link.previousElementSibling.textContent.replace('All fields stay editable.','Username is read-only.');
      link.replaceWith(document.createTextNode(' '),action);
    }
    c.add('Fill from APP',fillDemoPage);
    if([P.siteAddress,P.filledAddress].includes(c.id)){
      const prefilled=c.id===P.filledAddress;
      c.field(c.at(prefilled?'replace with the actual installation address':'Please enter'),'address','Installation address',{required:true,multiline:true,placeholder:'Please enter'});
      c.add('Use my location',()=>{value.address='12 Example Street, Demo City';redraw();toast('Demo location filled in');});
      c.date(c.at(prefilled?'2026/10/01':'Please Select'),'installDate','Installation date',prefilled?'2026/10/01':'');
      c.date(prefilled?c.at('2026/11/01'):c.at('Please Select',1),'commissionDate','Commissioning date',prefilled?'2026/11/01':'');
      gatedAction(c,'Next',addressReady,()=>go(P.equipment));return;
    }
    if(c.id===P.equipment){
      modelChoice(c,'model','Outdoor unit model',outdoorModels);
      c.field(c.at('DEMO-OUTDOOR-001'),'outSN','Outdoor unit SN',{required:true,initial:value.sn||'',w:245});
      modelChoice(c,'inModel','Indoor unit model',indoorModels);
      c.field(c.at('DEMO-INDOOR-001'),'inSN','Indoor unit SN',{w:245});
      for(const option of ['Yes','No'])c.radio(c.at(option),'indoor','Indoor unit included?');
      if(value.indoor!=='Yes')c.collapseAfter('26804:239','26804:268');
      tip(c,'26804:689','Outdoor unit SN tips',()=>go(P.outTip));tip(c,'26804:692','Indoor unit SN tips',()=>go(P.inTip));
      c.nodes.filter(n=>/scan/i.test(n.name)&&n.element&&n.w>=16&&n.w<42).forEach(n=>c.click(n,()=>{const k=n.Y<500?'outSN':'inSN';value[k]=k==='outSN'?'DEMO-OUTDOOR-002':'DEMO-INDOOR-002';redraw();toast('Sample SN filled in');},n.Y<500?'Scan outdoor SN':'Scan indoor SN',32));
      gatedAction(c,'Next',equipmentReady,()=>go(P.engineer));return;
    }
    const trainingLabel=c.at('Indoor unit model');
    if(trainingLabel){c.update(trainingLabel,'Training authorisation code');trainingLabel.element.style.width='285px';}
    value.username=appAccount.username;
    const account=c.field(c.coords.get('26804:370'),'username','SolaXCloud Username',{fullBox:true});
    account.readOnly=true;
    account.disabled=true;
    const fields = {
      engineer:c.field(c.coords.get('26822:2318'),'engineer',personnelFields.engineer,{fullBox:true}),
      phone:c.field(c.at('+49 151 2345 6789'),'phone',personnelFields.phone,{type:'tel',fullBox:true}),
      company:c.field(c.at('SunVolt Energy GmbH'),'company',personnelFields.company,{fullBox:true})
    };
    Object.values(fields).forEach(input=>input.required=true);
    c.field(c.at('installer@solax.eu'),'email','Email',{type:'email'});
    c.field(c.at('**********'),'trainingCode','Training authorisation code',{type:'password'});
    ['Yes','No'].forEach(o=>c.radio(c.at(o),'training','Completed SolaX training?','Yes'));
    if(value.training!=='Yes')c.collapseAfter('26805:4176','26804:394');
    gatedAction(c,'Completed',activeKey?deviceReady:personnelReady,()=>complete(0));
  }
  const emitters=['Underfloor','Radiators','Fan coils','Mixed / other'];
  function system(c){
    bindTop(c,hubs[1]);
    if(c.id===P.accessories){
      const items=['External circulation pump','External 3-way valve','Mixing valve','Room thermostat','Tank heater','External heat source','Internet gateway','Smart Grid signal'];
      tip(c,'26804:5675','About the hydraulic overview',event=>bubble(event.currentTarget,'Add a photo of the hydraulic installation to the record.'));
      items.forEach(t=>c.chip(c.at(t),'chip:'+t,['External circulation pump','Room thermostat','External heat source','Smart Grid signal'].includes(t)));
      c.add('Take a photo / Add a photo',()=>photo('Hydraulic overview'));bindPhotoSlots(c,['Hydraulic overview']);c.add('Completed',()=>complete(1));return;
    }
    const filled=c.id===P.sysFilled;
    if(!filled){
      if(value.zones==null)value.zones='';
      if(value.tank==null)value.tank='';
    }
    ['Heating','Cooling','Domestic hot water'].forEach(t=>c.chip(c.at(t),'chip:'+t,false,()=>{
      if(!filled && t==='Domestic hot water' && value['chip:'+t])go(P.sysFilled);
      else redraw();
    }));
    const zone=c.at(filled?'2 zones':'Please Select');
    c.choice(zone,'zones','Heating / cooling zones',['1 zone','2 zones','3 zones'],filled?'2 zones':null,()=>{if(filled)redraw();else go(P.sysFilled);});
    const tank=filled?c.at('Yes'):c.at('Please Select',1);
    c.choice(tank,'tank','Buffer tank',['Yes','No'],filled?'Yes':null,()=>{if(filled)redraw();else go(P.sysFilled);});
    const help=(event)=>bubble(event.currentTarget,'Choose the number of independently controlled zones. Select the emitter used in each zone.');
    tip(c,filled?'26804:2771':'26804:2441','About heating / cooling zones',help);
    if(filled){
      const zones=parseInt(value.zones,10)||0;
      c.choice(c.at('Underfloor'),'emitter1','Zone 1 emitter',emitters,'Underfloor');
      c.choice(c.at('Radiators'),'emitter2','Zone 2 emitter',emitters,'Radiators');
      if(zones===0)c.collapseAfter('26804:2762','26804:2821');
      else if(zones===1)c.collapseAfter('26804:2825','26804:2833');
      if(zones===3){
        const card=c.coords.get('26804:2823'),second=c.coords.get('26804:2833');
        const pitch=second.Y-c.coords.get('26804:2825').Y;
        const after=second.Y+second.h+1;
        c.changes.push([after,after,pitch]);
        const clone=(node,top)=>{
          const part=node.element.cloneNode(true);
          for(const item of [part,...part.querySelectorAll('[data-node]')])item.removeAttribute('data-node');
          part.style.top=top+'px';card.element.append(part);return part;
        };
        const divider=c.coords.get('26804:2832');
        clone(divider,divider.Y+pitch-card.Y).style.left=(divider.X-card.X)+'px';
        const row=clone(second,second.Y+pitch-card.Y);
        row.style.left=(second.X-card.X)+'px';
        const [title,answer]=row.querySelectorAll('.text-content');
        title.textContent='Zone 3 emitter';answer.textContent=value.emitter3||'Please Select';
        answer.parentElement.style.color=value.emitter3?'var(--ink)':'var(--placeholder)';
        const trigger=btn('',()=>picker('Zone 3 emitter',emitters,value.emitter3||'',v=>{value.emitter3=v;redraw();}),'ix-hit');
        trigger.setAttribute('aria-label','Zone 3 emitter');
        Object.assign(trigger.style,{inset:'0',width:'100%',height:'100%'});row.append(trigger);
      }
      c.field(c.at('100'),'tankVolume','Buffer tank volume',{numeric:true,w:194});
      if(value.tank!=='Yes')c.collapseAfter('26804:2809','26804:2892');
      c.radio(c.at('Yes',1),'cylinder','Is an external DHW cylinder installed?','Yes');
      c.radio(c.at('No'),'cylinder','Is an external DHW cylinder installed?','Yes');
      if(!value['chip:Domestic hot water'])c.collapseAfter('26804:2807','26804:2859');
    }
    c.add('Next',()=>go(P.accessories));
  }
  function bindPhotoSlots(c,titles){
    const adds=c.nodes.filter(n=>n.name==='添加'&&n.element).sort((a,b)=>a.Y-b.Y);
    const samples=c.nodes.filter(n=>n.name==='蒙版'&&n.element&&n.w>=59&&n.w<=85).sort((a,b)=>a.Y-b.Y);
    adds.forEach((n,i)=>{
      const key=titles[i]||titles[0],sample=samples[i],a=n.parent||n;
      const original=sample?.asset||sample?.children?.find(layer=>layer.asset)?.asset;
      if(!media.has(key))media.set(key,[]);
      c.hit(a.X,a.Y,Math.max(40,a.w),Math.max(40,a.h),'Add photo for '+key,()=>photo(key),n);
      const pictures=media.get(key);
      if(sample && pictures.length===1 && pictures[0]===original){
        c.hit(sample.X,sample.Y,sample.w,sample.h,'Preview '+key,()=>photo(key,0),sample);
        c.hit(sample.X+sample.w-15,sample.Y-4,22,22,'Remove '+key,()=>removePhoto(key,0),sample);
        return;
      }
      if(sample?.parent?.element)sample.parent.element.style.visibility='hidden';
      if(!pictures.length)return;
      const gallery=el('div','ix-gallery');
      pictures.forEach((src,j)=>{
        const item=el('div'), img=el('img'),open=btn('',()=>photo(key,j)),remove=btn('×',()=>removePhoto(key,j));
        const suffix=j?' '+(j+1):'';open.setAttribute('aria-label','Preview '+key+suffix);remove.setAttribute('aria-label','Remove '+key+suffix);
        img.src=window.heatAsset(src);img.alt='';open.append(img);item.append(open,remove);gallery.append(item);
      });
      const x=sample?.X??a.X+78,y=(sample?.Y??a.Y)-4;
      c.place(gallery,x,y,347-x,78,n);
    });
  }
  function siteMenu(c){
    const helpId=c.nodes.find(node=>node.name==='Tooltip/page@16x16'&&node.element)?.id;
    tip(c,helpId,'About the on-site checklist',event=>bubble(event.currentTarget,'Open each applicable check to record the result and any follow-up actions.'));
    const collapsed=c.id===P.check, single=c.id===P.single;
    const open=groupOpen||groups.map((_,i)=>!collapsed&&(!single||i===0));
    const examples=new Map();
    function keepShownResults(){
      for(const [name,status] of examples)checks.set(name,{status,note:''});
    }
    groups.forEach(([name,...items],index)=>{
      const heading=c.at(name);
      if(!heading)return;
      const toggle=c.hit(16,heading.Y-12,343,60,name,()=>{
        keepShownResults();
        groupOpen=open.slice();groupOpen[index]=!open[index];
        const next=groupOpen.some(Boolean)?P.list:P.check;
        if(next!==c.id)go(next,false);else redraw();
      },heading);
      toggle.setAttribute('aria-expanded',String(open[index]));
      const arrow=heading.parent.children.find(n=>n.name==='icon/功能/跳转');
      if(arrow){
        const icon=c.coords.get(arrow.id).element;
        const top=(heading.parent.h-arrow.h)/2;
        icon.style.top=(open[index]?top+arrow.h:top)+'px';
        icon.style.transform=open[index]?'matrix(0,-1,-1,0,0,0)':'matrix(-1,0,0,1,0,0)';
      }
      if(!open[index]){
        const last=c.at(items.at(-1));
        if(last)c.collapseAfter(heading.parent.parent.parent,last.parent);
        return;
      }
      const card=heading.element.closest('[data-name="System functions / Card"]');
      const rail=card.querySelector('[data-name="画板 1286"]');
      if(rail){
        rail.replaceChildren();
        rail.classList.add('checklist-rail');
      }
      items.forEach(name=>{
        const n=c.at(name);if(!n)return;
        if(!applicableCheck(name,value)){c.collapseAfter(c.at(items[0]).parent,n.parent);return;}
        const result=checks.get(name);
        const original=n.parent.children.find(child=>child.name==='画板 1264'||child.name==='Tooltip/important');
        const showExample=Boolean(original&&!activeKey&&!result);
        if(showExample)examples.set(name,original.name==='Tooltip/important'?'Issue found':'Pass');
        n.parent.element.dataset.checkComplete=String(Boolean(result)||showExample);
        if(original&&!showExample){
          c.coords.get(original.id).element.hidden=true;
          n.element.style.left='12px';
        }
        if(result){
          const tag=el('img');tag.alt=result.status;
          tag.src=window.heatAsset(result.status==='Pass'?'../assets/img-4b7b467a.svg':'../assets/img-7aa168d6.svg');
          Object.assign(tag.style,{position:'absolute',left:'12px',top:'14px',width:'16px',height:'16px'});
          n.parent.element.append(tag);
          n.element.style.left='36px';
        }
        c.hit(n.parent.X,n.parent.Y,n.parent.w,n.parent.h,name,()=>{
          keepShownResults();
          groupOpen=open.slice();
          checkName=name;pendingResult=checks.get(name)?.status||'';stagedResult=checks.get(name)?.note||'';
          go(groupTemplates[index],true,{checkItem:name,checkResult:pendingResult});
        },n);
      });
    });
    bindTop(c,hubs[2]);c.add('Next',()=>go(P.electrical));
  }
  function saveCheckResult(status,note){
    const newlyConfirmed=!checks.has(checkName);
    checks.set(checkName,{status,note});
    const index=groups.findIndex(group=>group.includes(checkName));
    const group=groups[index],next=groups[index+1];
    if(!newlyConfirmed||!next||!group.slice(1).filter(name=>applicableCheck(name,value)).every(name=>checks.has(name))){
      if(window.heatRenderer.backdrop)dismissSource();else go(P.single,false);
      return;
    }
    groupOpen??=groups.map((_,i)=>i===index);
    groupOpen[index+1]=true;
    sourceTrigger=null;
    go(P.list,false);

    const {viewport,scale}=window.heatRenderer;
    const heading=ctx.at(next[0]).element;
    const firstRow=ctx.at(next.slice(1).find(name=>applicableCheck(name,value))).parent.element;
    const bounds=viewport.getBoundingClientRect();
    const top=document.querySelector('#top-layers .chrome-backing')?.getBoundingClientRect().bottom ?? bounds.top;
    const bottom=document.querySelector('#bottom-layers .chrome-backing')?.getBoundingClientRect().top ?? bounds.bottom;
    const headingTop=heading.getBoundingClientRect().top;
    if(headingTop<top||firstRow.getBoundingClientRect().bottom>bottom){
      viewport.scrollBy({top:(headingTop-top)/scale-18,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    viewport.querySelector(`button[aria-expanded][aria-label="${next[0]}"]`)?.focus({preventScroll:true});
  }
  function mouseDragScroll(surface,axis,onRelease){
    const position=axis==='x'?'clientX':'clientY';
    const offset=axis==='x'?'scrollLeft':'scrollTop';
    let drag;
    surface.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='mouse'||event.button!==0||event.target.closest('button,input,textarea,a'))return;
      event.preventDefault();
      drag={id:event.pointerId,start:event[position],offset:surface[offset]};
      surface.classList.add('dragging');
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove',event=>{
      if(drag?.id===event.pointerId)surface[offset]=drag.offset+(drag.start-event[position])/window.heatRenderer.scale;
    });
    function release(event){
      if(drag?.id!==event.pointerId)return;
      drag=null;
      surface.classList.remove('dragging');
      if(surface.hasPointerCapture(event.pointerId))surface.releasePointerCapture(event.pointerId);
      onRelease?.();
    }
    surface.addEventListener('pointerup',release);
    surface.addEventListener('pointercancel',release);
    surface.addEventListener('lostpointercapture',release);
  }
  function checkDetail(c){
    const result=c.board.checkResult;
    pendingResult=result;
    for(const name of ['Pass','Issue found']){
      const n=c.at(name),row=n.parent;
      const selected=result===name;
      row.element.querySelector('img').src=window.heatAsset(selected?'../assets/img-340a053f.svg':'../assets/img-ca2c8f5e.svg');
      n.element.style.color=selected?'var(--ink)':'var(--secondary)';
      const control=c.hit(row.X,row.Y-7,row.w+3,32,name,()=>{
        if(result===name)return;
        window.heatRenderer.render(c.id,{force:true,checkResult:name});
        document.querySelector('.design-dialog [role="radio"][aria-checked="true"]')?.focus({preventScroll:true});
      },n);
      control.setAttribute('role','radio');
      control.setAttribute('aria-checked',String(selected));
    }
    const note=c.at('异常及处理计划');
    if(note){
      const field=c.field(note,'','Issue and action plan',{required:true,initial:stagedResult,placeholder:note.text,multiline:true,h:60,transient:true});
      field.addEventListener('input',()=>{stagedResult=field.value;refreshValidation();});
    }
    bindPhotoSlots(c,[checkName]);
    gatedAction(c,'Confirm',()=>result==='Pass'||(result==='Issue found'&&Boolean(stagedResult.trim())),
      ()=>saveCheckResult(result,result==='Issue found'?stagedResult:''));
    const dialog=document.querySelector('.design-dialog');
    const closeButton=btn('×',dismissSource,'ix-popup-close');
    closeButton.setAttribute('aria-label','Close check');
    dialog.append(closeButton);
    mouseDragScroll(dialog.querySelector('.design-dialog-scroll'),'y');
  }
  const evidence=['Upload test photos','Enter a report reference','Enter test results'];
  const evidenceIcons = {
    'Upload test photos': {selected:'../assets/img-148c8922.svg', idle:'../assets/evidence-camera-idle.svg'},
    'Enter a report reference': {selected:'../assets/evidence-report-selected.svg', idle:'../assets/img-0aa85c5b.svg'},
    'Enter test results': {selected:'../assets/evidence-results-selected.svg', idle:'../assets/img-571eea9a.svg'}
  };
  function cableCarousel(c){
    const source=c.coords.get('26805:3713'), track=source.element;
    const indicators=c.coords.get('26805:3708').element;
    const cards=source.children.map(n=>c.coords.get(n.id).element);
    const labels=['Current model','Outdoor supply','Indoor heaters'];
    const step=source.children[1].x-source.children[0].x;
    const navigate=index=>track.scrollTo({left:index*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    track.classList.add('cable-slides');
    track.style.setProperty('--slide-width',source.children[0].w+'px');
    track.style.setProperty('--slide-gap',(step-source.children[0].w)+'px');
    track.tabIndex=0;
    track.setAttribute('role','region');
    track.setAttribute('aria-label','Cable reference diagrams');
    cards.forEach((card,i)=>{card.setAttribute('role','img');card.setAttribute('aria-label',labels[i]);});
    indicators.replaceChildren();
    indicators.classList.add('cable-pages');
    indicators.setAttribute('role','group');
    indicators.setAttribute('aria-label','Diagram pages');
    const buttons=labels.map((label,i)=>{
      const button=btn('',()=>navigate(i));
      button.setAttribute('aria-label',label);
      indicators.append(button);
      return button;
    });
    function update(){
      const index=Math.max(0,Math.min(cards.length-1,Math.round(track.scrollLeft/step)));
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    }
    track.addEventListener('scroll',update,{passive:true});
    track.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const index=Math.round(track.scrollLeft/step);
      navigate(event.key==='Home'?0:event.key==='End'?cards.length-1:index+(event.key==='ArrowRight'?1:-1));
    });
    mouseDragScroll(track,'x',()=>navigate(Math.round(track.scrollLeft/step)));
    track.scrollLeft=step;
    update();
  }
  function electrical(c){
    if(c.id===P.cables){
      c.add('Got it',dismissSource);
      cableCarousel(c);
      return;
    }
    bindTop(c,P.list);
    c.choice(c.at('Single-phase',1),'phase','Supply phase',['Single phase','Three phase'],'Single-phase');
    c.field(c.at('100'),'wireSize','Supply conductor cross-section',{numeric:true,w:190});
    c.field(c.at('40'),'breaker','Circuit breaker rating',{numeric:true,w:190});
    c.choice(c.at('Type B'),'rcd','RCD type',['Type A','Type B','Other / per manual'],'Type B');
    if(value.model && value.model!==outdoorModels[0]){
      c.update(c.at(outdoorModels[0]),value.model);
      c.update(c.coords.get('26805:2800'),'No reference values are available for this model.');
      for(const id of ['26805:2961','26805:2971','26805:2976','26805:2981'])c.update(c.coords.get(id),'—');
      c.coords.get('26805:2954').element.hidden=true;
    }else{
      tip(c,'26805:2954','Cable recommendations',()=>go(P.cables));
    }
    const list=c.coords.get('26805:3080');
    list.element.setAttribute('role','radiogroup');
    list.element.setAttribute('aria-label','Electrical test evidence');
    const activeChoice=value.evidence;
    for (const [i,label] of evidence.entries()) {
      const row=c.coords.get(list.children[i].id);
      const selected=activeChoice===label;
      const [background,radio,copy]=row.children;
      const [heading,description]=copy.children;
      const [icon,title]=heading.children;
      c.coords.get(background.id).element.querySelector('img').src=window.heatAsset(selected?'../assets/img-8bf0525b.svg':'../assets/img-e102e4bc.svg');
      c.coords.get(radio.id).element.querySelector('img').src=window.heatAsset(selected?'../assets/img-363d3c79.svg':'../assets/img-a1737176.svg');
      c.coords.get(icon.id).element.querySelector('img').src=window.heatAsset(evidenceIcons[label][selected?'selected':'idle']);
      c.coords.get(title.id).element.style.color=selected?'var(--ink)':'var(--secondary)';
      const caption=c.coords.get(description.id).element;
      caption.style.color=selected?'var(--secondary)':'var(--placeholder)';
      caption.style.top=(heading.h+(selected?6:4))+'px';
      const button=btn('',()=>{value.evidence=label;redraw();},'ix-hit');
      Object.assign(button.style,{inset:'0',width:'100%',height:'100%'});
      button.setAttribute('role','radio');button.setAttribute('aria-checked',String(selected));button.setAttribute('aria-label',label);
      row.element.append(button);
    }
    const detail=c.coords.get('26805:3275');
    if(!activeChoice){
      detail.element.hidden=true;
      c.collapseAfter('26805:3072',detail);
    }else{
      const branches=[
        ['Additional note (optional)','e.g. This report covers the supply circuit for this unit'],
        ['Report reference and location','e.g. Electrical test report EIC-2026-014, retained in the project file'],
        ['Actual test results','Enter actual tests, measured values and units, tester and assessment. Do not enter only “OK”.']
      ];
      const [label,hint]=branches[evidence.indexOf(activeChoice)];
      const title=c.at('Additional note (optional)');
      c.update(title,label+(activeChoice===evidence[0]?'':' *'));
      title.element.style.color='#141e3d';
      c.field(c.at('Please enter'),'evidence:'+activeChoice,label,{required:activeChoice!==evidence[0],placeholder:hint,multiline:true,h:65});
      if(activeChoice===evidence[1]){
        c.coords.get('26805:3296').element.hidden=true;
        c.collapseAfter('26805:3390','26805:3296');
      } else bindPhotoSlots(c,['Electrical test evidence']);
    }
    gatedAction(c,'Next',evidenceReady,()=>go(P.water));
  }
  function water(c){
    bindTop(c,P.electrical);
    c.field(c.at('100'),'volume','Estimated effective system water volume',{required:true,numeric:true,w:195});
    c.choice(c.at('Glycol'),'freeze','Freeze protection',['Glycol','Freeze valves and control protection','Control protection and insulation','Other approved strategy'],'Glycol');
    const glycol=value.freeze==='Glycol';
    c.field(c.at('Other type'),'glycolType','Glycol type',{required:glycol});c.field(c.at('20'),'concentration','Measured system concentration',{required:glycol,numeric:true,w:195});
    c.field(c.at('Please enter'),'waterQuality','Water quality / treatment basis',{required:true,placeholder:'Test report, treatment method or measured result',multiline:true});
    c.field(c.at('123456789098765'),'competence','Applicable competence / record reference');
    for(const o of ['Yes','No'])c.radio(c.at(o),'refrigerant','Was refrigerant work performed?','Yes').required=true;
    if(value.freeze!=='Glycol')c.collapseAfter('26805:3943','26805:3951');
    if(value.refrigerant!=='Yes')c.collapseAfter('26805:3981','26805:4086');
    gatedAction(c,'Completed',activeKey?siteReady:waterReady,()=>complete(2));
  }
  function photoPage(c){
    bindTop(c,hubs[3]);bindPhotoSlots(c,photos);
    c.field(c.at('Leave blank if there are no issues'),'photoNotes','Photo notes (optional)',{initial:'',placeholder:'Leave blank if there are no issues',multiline:true});
    c.add('Next',()=>complete(3));
  }
  const activeChecks=(fields=value)=>groups.flatMap(g=>g.slice(1)).filter(name=>applicableCheck(name,fields));
  function summary(c){
    if(c.id===P.follow || c.id===R.follow){
      c.add('Got it',dismissSource);
      const isRecord=c.id===R.follow;
      if(!isRecord && !activeKey && !checks.size)return;
      const fields=isRecord?viewedRecord.fields:value;
      const results=isRecord?viewedRecord.checks:checks;
      const original=c.coords.get('26808:1196');
      if(original?.element){
        const list=el('div','ix-follow-list');
        const remaining = [
          ...missingWaterFields(fields).map(([,label])=>label),
          ...activeChecks(fields).filter(name=>results.get(name)?.status!=='Pass')
        ];
        for(const name of remaining)list.append(el('p','',name));
        if(!remaining.length)list.append(el('p','','All recorded checks passed.'));
        c.place(list,16,original.Y,343,original.h,original);
        original.element.hidden=true;
      }return;
    }
    bindTop(c,hubs[4]);
    c.update(c.at('Company (optional)'),'Company');
    const replacement=[['STU1-C16R290',value.model],['SN：GSJDSABA3224',value.outSN||value.sn?('SN：'+(value.outSN||value.sn)):null],['Demo site (replace with actual address)',value.address],['2026-12-06',value.commissionDate],['Demo engineer',value.engineer],['SunVolt Energy GmbH',value.company]];
    replacement.forEach(([t,v])=>{c.update(c.at(t),v||'—');});
    const stat=c.at('8/16 checks confirmed');
    if((activeKey||checks.size) && stat){const names=activeChecks(),n=names.filter(name=>checks.has(name)).length;c.update(stat,n+'/'+names.length+' checks confirmed');}
    if(stat)c.hit(16,stat.Y-29,343,68,'View items needing follow-up',()=>go(P.follow),stat);
    c.field(c.at('Leave blank if there are no issues'),'reviewNotes','Outstanding items / issues and action',{initial:'',placeholder:'Leave blank if there are no issues',multiline:true});
    const agreement=c.nodes.find(n=>n.text?.startsWith('I confirm this record'));
    if(agreement){
      const row=agreement.parent;
      const checkbox=c.hit(row.X,row.Y,row.w,row.h,'Confirm installation record',()=>{
        value.agree=!value.agree;
        checkbox.setAttribute('aria-checked',String(value.agree));
        refreshValidation();
      },agreement);
      checkbox.classList.add('review-agreement');
      checkbox.setAttribute('role','checkbox');
      checkbox.setAttribute('aria-checked',String(Boolean(value.agree)));
      const icon=row.children.find(child=>child.name==='勾选');
      const artwork=c.coords.get(icon.id).element;
      artwork.setAttribute('aria-hidden','true');
      checkbox.append(artwork);
    }
    gatedAction(c,'Confirm & Submit',()=>Boolean(value.agree)&&(!activeKey||steps.every((_,i)=>done.has(i))),()=>{
      if(activeRecord){saveActive('submitted');resetEditor();}
      trail.length=0;
      go(P.finish,false);
    });
  }
  const demoPages=new Set([...groupTemplates,P.sn,P.siteAddress,P.filledAddress,P.equipment,P.engineer,
    P.sys,P.sysFilled,P.accessories,P.check,P.list,P.single,P.checked,
    P.info,P.passChoice,P.issueChoice,P.pass,P.issue,P.electrical,P.water,P.photos,P.review]);
  function notifyDemoState(){
    if(!ctx)return;
    const available=!modal&&demoPages.has(ctx.id);
    window.heatMobile?.setDemoAction(available ? fillDemoPage : null);
    if(parent!==window)parent.postMessage({type:'review:demo-state',page:ctx.id,available},'*');
  }
  function fillDemoPage(){
    if(!ctx||modal||!demoPages.has(ctx.id))return;
    const id=ctx.id;
    function fill(fields){
      for(const [key,sample] of Object.entries(fields)){
        if(value[key]==null||(typeof value[key]==='string'&&!value[key].trim()))value[key]=sample;
      }
    }
    function fillPhoto(key){
      if(!media.get(key)?.length)media.set(key,['../assets/source-fadb47aef7d6.jpg']);
    }
    let variant=id;
    switch(checkTemplates.has(id)?P.info:id){
      case P.sn: fill({sn:'7019Q2C30E3202'});break;
      case P.siteAddress: case P.filledAddress: {
        const today=new Date();
        const date=[today.getFullYear(),today.getMonth()+1,today.getDate()].map(n=>String(n).padStart(2,'0')).join('/');
        fill({address:'Burkhardstraße 12, 04129 Leipzig',installDate:date,commissionDate:date});
        variant=P.filledAddress;break;
      }
      case P.equipment:
        fill({model:outdoorModels[0],outSN:value.sn||'DEMO-OUTDOOR-001',indoor:'Yes'});
        if(value.indoor==='Yes')fill({inModel:indoorModels[0],inSN:'DEMO-INDOOR-001'});
        break;
      case P.engineer:
        fill({engineer:value.username,phone:'+49 151 2345 6789',company:'SunVolt Energy GmbH',email:'installer@solax.eu',training:'Yes'});
        if(value.training==='Yes')fill({trainingCode:'DEMO-TRAIN-01'});
        break;
      case P.sys: case P.sysFilled:
        fill({'chip:Heating':true,'chip:Domestic hot water':true,zones:'2 zones',tank:'Yes',emitter1:'Underfloor'});
        if(parseInt(value.zones)>=2)fill({emitter2:'Radiators'});
        if(parseInt(value.zones)===3)fill({emitter3:'Fan coils'});
        if(value.tank==='Yes')fill({tankVolume:'100'});
        if(value['chip:Domestic hot water'])fill({cylinder:'Yes'});
        variant=P.sysFilled;break;
      case P.accessories:
        fill({'chip:External circulation pump':true,'chip:Room thermostat':true,
          'chip:External heat source':true,'chip:Smart Grid signal':true});
        fillPhoto('Hydraulic overview');break;
      case P.check: case P.list: case P.single: case P.checked:
        for(const name of activeChecks()){
          if(!checks.has(name))checks.set(name,{status:'Pass',note:''});
          fillPhoto(name);
        }
        groupOpen=groups.map(()=>true);
        variant=P.list;break;
      case P.info: case P.passChoice: case P.issueChoice: case P.pass: case P.issue:
        pendingResult||='Pass';
        fillPhoto(checkName);
        if(pendingResult==='Issue found'&&!stagedResult)stagedResult='Demo: recheck this item before handover.';
        window.heatRenderer.render(id,{force:true,checkResult:pendingResult});
        toast('Demo data filled for this page');return;
      case P.electrical:
        fill({phase:'Single phase',wireSize:'6',breaker:'40',rcd:'Type B',evidence:evidence[0]});
        if(value.evidence===evidence[0]){
          fillPhoto('Electrical test evidence');fill({['evidence:'+evidence[0]]:'Demo installation test photo.'});
        }else if(value.evidence===evidence[1])fill({['evidence:'+evidence[1]]:'Demo report EIC-014, retained in the project file.'});
        else fill({['evidence:'+evidence[2]]:'Demo reading: 0.18 Ω, measured by Admin_howie. Assessment recorded in the test report.'});
        break;
      case P.water:
        fill({volume:'100',freeze:'Glycol',waterQuality:'Demo water treatment report WT-014.',refrigerant:'No'});
        if(value.freeze==='Glycol')fill({glycolType:'Propylene glycol',concentration:'20'});
        if(value.refrigerant==='Yes')fill({competence:'DEMO-CERT-014'});
        break;
      case P.photos: photos.forEach(fillPhoto);fill({photoNotes:'Demo installation photos.'});break;
      case P.review: fill({reviewNotes:'Demo record ready for review.'});break;
    }
    if(variant===id)redraw();else go(variant,false);
    toast('Demo data filled for this page');
  }
  window.addEventListener('message',event=>{
    if(event.source!==parent||parent===window||(location.protocol!=='file:'&&event.origin!==location.origin))return;
    if(event.data?.type==='review:demo-fill'&&event.data.page===ctx?.id)fillDemoPage();
  });
  function mount(board,root){
    if(!root||!board)return;
    const scene=document.getElementById(sourceDialogs.has(board.id)?'modal-layers':'scene');
    if(ctx?.id===board.id&&ctx.firstNode===scene.firstChild)return;
    if(ctx?.id!==board.id)document.querySelector('.ix-toast')?.remove();
    if(board.checkResult!==undefined&&ctx?.id!==board.id&&expectedId!==board.id){
      checkName=board.checkItem;stagedResult=checks.get(checkName)?.note||'';
    }
    close();if(expectedId!==board.id&&board.id!==lastId){trail.length=0;groupOpen=null;}
    if(!activeKey && expectedId!==board.id && board.id!==lastId && board.id in hubStage){
      done.clear();for(let i=0;i<hubStage[board.id];i++)done.add(i);
    }
    expectedId=null;lastId=board.id;ctx=build(board,root);ctx.firstNode=scene.firstChild;
    const c=ctx;
    if(c.id===P.sn && activeRecord){saveActive();resetEditor();}
    if(activeRecord && !enteringFromBack && !(c.id in hubStage) && !sourceDialogs.has(c.id) && !board.recordPage && c.id!==P.finish)
      activeRecord.resume=c.id;
    enteringFromBack=false;
    if(board.recordPage)recordView(c);
    else if(c.id===P.sn)snScreen(c);
    else if(c.id in hubStage)overview(c);
    else if([P.siteAddress,P.filledAddress,P.equipment,P.engineer,P.outTip,P.inTip].includes(c.id))device(c);
    else if([P.sys,P.sysFilled,P.accessories].includes(c.id))system(c);
    else if([P.check,P.list,P.single,P.checked].includes(c.id))siteMenu(c);
    else if(board.checkResult!==undefined)checkDetail(c);
    else if([P.electrical,P.cables].includes(c.id))electrical(c);
    else if(c.id===P.water)water(c);
    else if(c.id===P.photos)photoPage(c);
    else if(c.id===P.review||c.id===P.follow||c.id===R.follow)summary(c);
    else if(c.id===P.finish)c.add('back',()=>{trail.length=0;go(P.sn,false);});
    c.adapt();
    refreshValidation();
    if(window.heatMobile){
      window.heatMobile.mounted(c, {
        isHome:c.id===P.sn, isFinish:c.id===P.finish,
        isProgress:(window.heatRenderer.backdrop?.id || board.underlayId || c.id) in hubStage,
        dismiss:()=>modal?close():dismissSource(), finishBack:()=>go(P.sn,false)
      });
    }
    notifyDemoState();
    const dialog=document.querySelector('.design-dialog');
    if(dialog){
      document.querySelector('.design-dialog-scrim').onclick=dismissSource;
      if(sourceDialogs.has(c.id))dialog.setAttribute('aria-label', {
        [P.outTip]:'Outdoor unit SN tips', [P.inTip]:'Indoor unit SN tips', [P.cables]:'Cable recommendations',
        [P.follow]:'View items needing follow-up', [R.follow]:'View items needing follow-up'
      }[c.id] || (board.recordPage ? dialog.getAttribute('aria-label') : window.checklistContent[board.checkItem].title));
      dialog.focus({preventScroll:true});
    }
  }
  document.addEventListener('heat:rendered',e=>mount(e.detail.board,e.detail.root));
  records.ready.then(()=>{if(ctx?.id===P.sn || ctx?.id===R.history)redraw();});
  window.heatInteractions={mount};
  window.addEventListener('resize',()=>{if(modal)modal.style.zoom=window.heatRenderer.scale;});
  document.addEventListener('keydown',e=>{
    const dialog=modal||document.querySelector('.design-dialog');
    if(e.key==='Escape'&&dialog){e.preventDefault();if(modal)close();else dismissSource();}
    else if(e.key==='Tab'&&dialog){
    const controls=[...dialog.querySelectorAll('button,input,textarea,[tabindex="0"]')].filter(n=>n.tabIndex>=0&&!n.hidden&&!n.disabled&&n.getClientRects().length);
    const demoButton=document.getElementById('mobile-demo-fill');
    if(demoButton&&!demoButton.hidden)controls.push(demoButton);
    if(!controls.length)return;const first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&(document.activeElement===first||!controls.includes(document.activeElement))){e.preventDefault();last.focus();}
    if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }});
  if(window.heatRenderer?.board)mount(window.heatRenderer.board,window.heatRenderer.root);
})();
