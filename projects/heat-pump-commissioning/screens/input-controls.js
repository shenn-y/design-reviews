(() => {
  // Each column scrolls independently. Dates stay in the sheet until Confirm.
  window.dateWheels = (panel, current) => {
    const today = new Date();
    const parts = current ? current.split('/').map(Number) : [today.getFullYear(),today.getMonth()+1,today.getDate()];
    const head=document.createElement('div'), wheels=document.createElement('div');
    head.className='ix-date-head'; wheels.className='ix-wheels';
    const band=document.createElement('div');band.className='ix-wheel-band';wheels.append(band);
    const columns=[];
    const minimum=[Math.min(1900,parts[0]),1,1], maxYear=Math.max(today.getFullYear()+100,parts[0]);
    const upper=i=>[maxYear,12,new Date(parts[0],parts[1],0).getDate()][i];
    const label=(i,n)=>i===0?String(n):String(n).padStart(2,'0');
    function select(i,n,align) {
      n=Math.max(minimum[i],Math.min(upper(i),n));
      const column=columns[i],changed=parts[i]!==n;
      parts[i]=n;
      column.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');
      const option=column.children[n-minimum[i]];
      option.setAttribute('aria-selected','true');
      column.setAttribute('aria-activedescendant',option.id);
      if(align)column.scrollTop=(n-minimum[i])*50;
      if(changed && i<2 && columns[2].childElementCount!==upper(2))populate(2);
    }
    function populate(i) {
      const column=columns[i];column.replaceChildren();
      for(let n=minimum[i];n<=upper(i);n++){
        const option=document.createElement('button');
        option.type='button';option.tabIndex=-1;option.role='option';option.id='wheel-'+i+'-'+n;
        option.textContent=label(i,n);option.setAttribute('aria-selected','false');
        option.onclick=()=>select(i,n,true);
        column.append(option);
      }
      select(i,parts[i],true);
    }
    for(const [i,name] of ['Year','Month','Day'].entries()){
      const title=document.createElement('span');title.textContent=name;head.append(title);
      const column=document.createElement('div');column.className='ix-wheel';column.tabIndex=0;
      column.role='listbox';column.setAttribute('aria-label',name);
      column.onscroll=()=>{if(column.isConnected)select(i,minimum[i]+Math.round(column.scrollTop/50),false);};
      column.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        e.preventDefault();select(i,e.key==='Home'?minimum[i]:e.key==='End'?upper(i):parts[i]+(e.key==='ArrowDown'?1:-1),true);
      };
      columns.push(column);wheels.append(column);
    }
    panel.append(head,wheels);
    columns.forEach((_,i)=>populate(i));
    return ()=>parts.map((n,i)=>label(i,n)).join('/');
  };

  function revealFocusedField() {
    const field=document.activeElement;
    if (!field?.matches('.ix-input:enabled') || field.readOnly) return;
    const scroller=field.closest('.design-dialog-scroll,.ix-sheet-body,#viewport');
    if (!scroller) return;
    const area=scroller.getBoundingClientRect(), rect=field.getBoundingClientRect();
    const view=window.visualViewport, scale=window.heatRenderer.scale;
    const bottom=Math.min(area.bottom,view ? view.offsetTop+view.height : area.bottom)-10*scale;
    if (rect.bottom>bottom) scroller.scrollTop+=(rect.bottom-bottom)/scale;
    else if (rect.top<area.top+10*scale) scroller.scrollTop-=(area.top+10*scale-rect.top)/scale;
  }
  document.addEventListener('focusin',event=>{
    if (event.target.matches('.ix-input')) requestAnimationFrame(revealFocusedField);
  });
  window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(revealFocusedField));
})();
