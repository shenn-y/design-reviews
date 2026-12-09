(() => {
  'use strict';
  const R = {
    history:'26811:1804', qr:'26811:2056', detail:'26808:415', device:'26810:1113',
    system:'26810:1760', site:'26810:5510', group:'26810:6785', photos:'26811:393', review:'record-review', follow:'record-follow'
  };
  const names = {
    history:'History', qr:'Where is the QR code?', detail:'Detail', device:'Device & Personnel',
    system:'System Setup', site:'On-site checks', group:'Installation site', photos:'Photo Evidence', review:'Review & Submit'
  };
  const modules = ['device','system','site','photos','review'];
  const fixturePhoto = '../assets/record-evidence-4x.png';
  const sampleSN = '7019Q2C30E3202';
  function sampleRecord(key) {
    const fields = {
      sn:sampleSN, outSN:sampleSN, model:'STU1-C16R290', address:'Replace with the actual installation address',
      installDate:'2026/10/01', commissionDate:'2026/11/01', indoor:'Yes', inModel:'STN1-C02', inSN:'DEMO-INDOOR-001',
      username:'Admin_howie', engineer:'Admin_howie', phone:'+49 151 2345 6789', company:'SunVolt Energy GmbH', email:'installer@solax.eu',
      reviewNotes:'External Circulation Pump、Room Thermostat、External Heat Source、Smart Grid SignalExternal Circulation Pump、Room Thermostat、External Heat Source、Smart Grid Signal',
      training:'Yes', trainingCode:'**********', zones:'2 zones', emitter1:'Underfloor', emitter2:'Radiators',
      tank:'Yes', tankVolume:'100', cylinder:'Yes', phase:'Single-phase', wireSize:'100', breaker:'40', rcd:'Type B',
      evidence:'Upload test photos', 'evidence:Upload test photos':"This machine’s power supply circuit test report",
      volume:'100', freeze:'Glycol', glycolType:'Other type', concentration:'20', refrigerant:'Yes', competence:'123456789098765'
    };
    for (const name of ['Heating','Domestic hot water','External circulation pump','Room thermostat','External heat source','Smart Grid signal']) fields['chip:'+name] = true;
    const checks = new Map([
      ['Outdoor unit clearances',{status:'Issue found',note:fields['evidence:Upload test photos']}],
      ['Indoor service clearance',{status:'Pass'}],['Refrigerant safety zone',{status:'Pass'}],
      ...['Breaker, RCD & cables','Earthing test','Wiring & external loads','System flush','Pump & flow','Flow protection test','Pressure-reducing valve','Pipe frost protection','Water quality & treatment'].map(name=>[name,{status:'Pass'}]),
      ['Filter check',{status:'Issue found',note:'Debris was found in the filter. A follow-up inspection is scheduled.'}],
      ['Leak check',{status:'Issue found',note:'A pipe joint is leaking. Repair and retest are pending.'}],
      ['Air purge',{status:'Issue found',note:'Air remains in the circuit. A repeat purge is scheduled.'}]
    ]);
    const photoKeys = ['Installation site','Water circuit overview','Electrical protection','On-site readings','Additional close-ups','Electrical test evidence','Hydraulic overview',...checks.keys()];
    const images = new Map(photoKeys.map(name=>[name,[fixturePhoto]]));
    images.get('Water circuit overview').push(fixturePhoto);
    return {key, sn:sampleSN, name:'Heat Pump-A02', plant:'Schonefeld Power Plant', fields, images, checks};
  }
  // Four visually identical canvases illustrate the detailed check for each group.
  const checkTemplates = new Map([
    ['26810:6402','Outdoor unit clearances'], ['26811:1305','Breaker, RCD & cables'],
    ['26811:1470','System flush'], ['26811:1635','Pipe frost protection']
  ]);
  const demoHistory = Array.from({length:5},(_,i)=>{
    const record=sampleRecord('history-'+i);
    record.sn='7019Q2C30E'+(3201-i);
    record.fields.sn=record.fields.outSN=record.sn;
    return record;
  });
  const boards = window.boards;
  const board = id => boards.find(b=>b.id===id);
  const completeBoard = board(R.detail);
  // Pixso reused the former completed-state frame for the new Detail screen.
  completeBoard.id = 'installation-complete';
  const base = board('26804:515');
  for (const id of checkTemplates.keys()) boards.push({...board('26805:121'),id});
  function page(id, title, kind) {
    const header = structuredClone(base.children.find(n=>n.name==='top'));
    const titleNode = header.children[0].children[0].children.find(n=>n.t==='TEXT');
    Object.assign(titleNode,{x:42,w:291,text:title,name:title,align:'center'});
    const home = {...base.children.find(n=>n.name==='底部栏'),y:778};
    const backgrounds = kind==='history' ? [] : kind==='detail' ?
      completeBoard.children.filter(n=>n.name==='bg'||n.name.startsWith('白色点阵')).map(n=>({...n,pin:'background'})) :
      [base.children.find(n=>n.name==='bg')];
    return {id,name:title,w:375,h:812,fill:'#f6f8fa',recordPage:kind,children:[...backgrounds,header,home]};
  }
  for (const key of ['history','detail',...modules]) boards.push(page(R[key],names[key],key));
  boards.push({...board('26808:182'),id:R.follow,underlayId:R.review});
  for (const [key,underlayId] of [['qr','26792:145804'],['group',R.site]]) {
    boards.push({id:R[key],name:names[key],w:375,h:812,fill:'#f6f8fa',recordPage:key,underlayId,children:[
      {id:key+'-scrim',name:'矩形 298',x:0,y:0,w:375,h:812,fill:'rgba(0,0,0,.6)'},
      {id:key+'-sheet',name:'画板 1120',x:0,y:211,w:375,h:601,radius:[16,16,0,0],fill:'#f6f8fa',children:[]}
    ]});
  }
  const node = (tag,cls,text) => {
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  function button(cls, label, fn) {
    const b=node('button',cls);b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;
    return b;
  }
  const arrow = () => node('span','record-chevron');
  function showPhotos(host, images, label, preview) {
    if (!images?.length) return;
    const gallery=node('div','record-pictures');
    images.forEach((src,i)=>{
      const b=button('record-thumb',label+' photo '+(i+1),()=>preview(label,src));
      const image=node('img');
      if(window.heatMobile){image.loading='lazy';image.decoding='async';}
      image.src=window.heatAsset(src);image.alt='';b.append(image);gallery.append(b);
    });
    host.append(gallery);
  }
  function section(host,title) {
    const group=node('section','record-section');
    group.append(node('h2','record-section-title',title));host.append(group);return group;
  }
  function info(label,open){
    return button('record-help','About '+label,e=>open(e.currentTarget));
  }
  function row(host,label,value,{images,preview,help}={}) {
    const card=node('div','record-row'),heading=node('div','record-label',label);
    if(help)heading.append(info(label,help));
    card.append(heading);
    if(value!=null)card.append(node('div','record-value',value||'—'));
    showPhotos(card,images,label,preview);
    host.append(card);
  }
  const units = (v,unit) => v==null||v==='' ? '' : v+' '+unit;
  const selected = (f, names) => names.filter(name=>f['chip:'+name]).join(', ');
  function render(c,api) {
    const kind=c.board.recordPage, f=api.record.fields, pics=api.record.images;
    if (kind==='qr'||kind==='group') return renderSheet(kind,api);
    const scene=document.getElementById('scene');
    scene.style.height='auto';scene.style.minHeight='100%';
    const content=node('div','record-page record-'+kind);
    scene.append(content);
    api.bindBack(c,kind==='history'?api.sn:kind==='detail'?R.history:R.detail);
    if(kind==='history'){window.heatMobile?.recordHeader();return historyPage(content,api);}
    if(kind==='detail'){
      const notes=['Record the unit being commissioned and the person responsible.','Confirm the system’s intended use, terminal unit types, and key settings.','Confirm the system’s intended use, terminal unit types, and key settings.','Photograph key parts of the installation for the record.','Review and submit the commissioning record to generate a receipt.'];
      modules.forEach((key,i)=>{
        const block=node('div','record-step'),title=key==='site'?'On-site Checks':names[key];
        block.append(node('div','record-step-label',['01 /Device','02 /System','03 /Site','04 /Photos','05 /Submit'][i]));
        const b=button('record-step-card',title,()=>api.go(R[key]));
        b.append(node('strong','',title),arrow(),node('p','',notes[i]));block.append(b);content.append(block);
      });
      return;
    }
    let group;
    const part=title=>{group=section(content,title);};
    const field=(label,val,extra)=>row(group,label,val===undefined?'':val,extra);
    const photoRow=(label,key=label,text=null)=>field(label,text,{images:pics.get(key),preview:api.preview});
    const help=message=>trigger=>api.bubble(trigger,message);
    if(kind==='device'){
      part('Installation Site');
      field('Installation address',f.address);field('Installation date',f.installDate);field('Commissioning date',f.commissionDate);
      part('Identify the equipment');field('Outdoor unit model',f.model);field('Outdoor unit SN',f.outSN||api.record.sn,{help:()=>api.nameplate(false)});field('Indoor unit included?',f.indoor);
      if(f.indoor==='Yes'){field('Indoor unit model',f.inModel);field('Indoor unit SN',f.inSN,{help:()=>api.nameplate(true)});}
      part('Commissioning Engineer');
      for(const [label,key] of [['SolaXCloud Username','username'],['Commissioning Engineer','engineer'],['Contact phone','phone'],['Company','company'],['Email','email'],['Completed SolaX training?','training']])field(label,f[key]);
      if(f.training==='Yes')field('Training authorisation code',f.trainingCode?'**********':'');
    }else if(kind==='system'){
      part('System Functions');field('What does this system provide?',selected(f,['Heating','Cooling','Domestic hot water']));
      field('Heating / cooling zones',f.zones,{help:help('Number of independently controlled heating or cooling zones.')});
      for(let i=1;i<=(parseInt(f.zones,10)||0);i++)field('Zone '+i+' emitter',f['emitter'+i]);
      field('Buffer tank',f.tank);
      if(f.tank==='Yes')field('Buffer tank volume',units(f.tankVolume,'L'));
      if(f['chip:Domestic hot water'])field('Is an external DHW cylinder installed?',f.cylinder);
      part('Other accessories and controls');
      field('Select what is fitted',selected(f,['External circulation pump','External 3-way valve','Room thermostat','Mixing valve','Tank heater','External heat source','Smart Grid signal','Internet gateway']));
      field('Hydraulic overview',null,{images:pics.get('Hydraulic overview'),preview:api.preview,help:help('Photo of the hydraulic installation recorded for this unit.')});
    }else if(kind==='site'){
      part('On-site checklist');
      group.firstChild.append(info('On-site checklist',help('Open a category to review the recorded results, notes and photos.')));
      for (const [name] of api.groups){
        const b=button('record-group-link',name,()=>api.openGroup(name));b.append(document.createTextNode(name),arrow());group.append(b);
      }
      part('Electrical record');
      field('Supply phase',f.phase);field('Supply conductor cross-section',units(f.wireSize,'mm²'));field('Circuit breaker rating',units(f.breaker,'A'));field('RCD type',f.rcd);
      const evidenceText=f['evidence:'+f.evidence]||f.evidence||'';
      if(f.evidence && f.evidence!=='Enter a report reference')photoRow('Electrical test evidence','Electrical test evidence',evidenceText);
      else field('Electrical test evidence',evidenceText);
      part('Water circuit & refrigerant work');
      field('Estimated effective system water volume',units(f.volume,'L'));field('Freeze protection',f.freeze);
      if(f.freeze==='Glycol'){field('Glycol type',f.glycolType);field('Measured system concentration',units(f.concentration,'%'));}
      if(f.waterQuality)field('Water quality / treatment basis',f.waterQuality);
      field('Was refrigerant work performed?',f.refrigerant);if(f.refrigerant==='Yes')field('Applicable competence / record reference',f.competence);
    }else if(kind==='photos'){
      part('Site photos');api.photos.forEach(name=>photoRow(name));
      field('Photo notes',f.photoNotes||'—');
    }else if(kind==='review'){
      const applicable=api.groups.flatMap(g=>g.slice(1)).filter(n=>n!=='Indoor service clearance'||f.indoor!=='No');
      const count=applicable.filter(n=>api.record.checks.has(n)).length;
      const checks=button('record-review-checks','View checks and evidence',()=>api.go(R.follow));
      const heading=node('span','record-review-heading','Checks & evidence');
      const stat=node('span','record-review-count');
      stat.append(node('span','',count),document.createTextNode('/'+applicable.length+' checks confirmed'));
      checks.append(heading,stat);
      const note=node('article','record-row');
      note.append(node('div','record-label','Outstanding items / issues and action'),node('div','record-value',f.reviewNotes||'—'));
      content.append(checks,note);
    }
  }
  function listCard(record,action,open){
    const b=button('record-list-card',action+' · '+record.sn,open);
    const head=node('div','record-card-head');
    head.append(node('strong','',record.sn),node('span','record-pill',action),node('span','record-device-name',record.name));
    b.append(head);
    for(const [label,v] of [['Plant:',record.plant],['Device Model:',record.fields.model]]){
      const line=node('div','record-meta');line.append(node('span','',label),document.createTextNode(' '+(v||'—')));b.append(line);
    }
    return b;
  }
  function historyPage(host,api) {
    const form=node('label','record-search'),icon=node('img');icon.src=window.heatAsset('../assets/history-search.svg');icon.alt='';
    const input=node('input');input.type='search';input.inputMode='none';input.autocomplete='off';input.placeholder='Search Device name/SN';input.setAttribute('aria-label',input.placeholder);input.value=api.query;
    form.append(icon,input);const list=node('div','record-list');host.append(form,list);
    function filter(){
      api.setQuery(input.value);
      const q=input.value.trim().toLowerCase();list.replaceChildren();
      for (const record of api.history.filter(r=>[r.sn,r.name].some(v=>v?.toLowerCase().includes(q)))) {
        list.append(listCard(record,'Detail',()=>api.openRecord(record)));
      }
      if(!list.childElementCount){const status=node('p','record-empty','No matching records');status.role='status';list.append(status);}
    }
    input.oninput=filter;input.onkeydown=e=>{if(e.key==='Enter')input.blur();};filter();
  }
  function renderSheet(kind,api) {
    const dialog=document.querySelector('.design-dialog');
    const title=kind==='qr'?names.qr:api.group;
    dialog.classList.add('record-sheet');dialog.setAttribute('aria-label',title);
    const body=node('div','record-sheet-body'),footer=node('div','record-sheet-footer');
    dialog.append(node('h2','',title),body,footer);
    const confirm=button('record-confirm','Confirm',api.dismiss);confirm.textContent='Confirm';footer.append(confirm,node('span','record-home'));
    if(kind==='qr'){
      for(const [name,model,file] of [['Monoblock','Eg. Alture','../assets/nameplate-outdoor-4x.png'],['Split System','Eg. Solax Thermal R290','../assets/nameplate-indoor-4x.png']]){
        const card=node('article','qr-model'),title=node('h3','',name+' '),img=node('img');
        title.append(node('span','','('+model+')'));img.src=window.heatAsset(file);img.alt=name+' serial-number nameplate';
        card.append(title,img,node('p','','Look for “SN” or “Serial No.” on the rear nameplate. Its location may vary by model.'));body.append(card);
      }
    }else{
      const group=api.groups.find(g=>g[0]===api.group);
      for(const name of group.slice(1)){
        if(name==='Indoor service clearance'&&api.record.fields.indoor==='No')continue;
        const entry=api.record.checks.get(name);
        const card=node('article','record-result'),head=node('div','record-result-head');
        const status=entry?.status==='Pass'?'Pass':entry?.status==='Issue found'?'Fail':'Pending';
        head.append(node('h3','',name),node('span','record-badge badge-'+status.toLowerCase(),status));card.append(head);
        if(status==='Fail')card.append(node('p','',entry.note?.trim() || 'No issue details recorded.'));
        const photos=api.record.images.get(name);
        if(photos?.length)showPhotos(card,photos,name,api.preview);
        else if(status!=='Pending')card.append(node('span','record-empty-evidence','No photo attached'));
        body.append(card);
      }
    }
  }
  window.recordViews={routes:R,render,listCard,demoHistory,sampleRecord,checkTemplates};
})();
