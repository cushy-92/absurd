    const navGlassColors={home:'#d6fa58',finance:'#d9d0ff',schedule:'#d6fa58',dreams:'#c7e6ff',goals:'#f3c3d4',deadlines:'#ffd5bb'};
    let glassDrag=null,glassSuppressUntil=0;
    function glassPosition(nav,button,x=null,stretch=1){
      const capsule=nav.querySelector('.nav-glass-capsule');if(!capsule)return;capsule.hidden=!button;if(!button)return;
      const bounds=nav.getBoundingClientRect(),rect=button.getBoundingClientRect();
      const width=rect.width;if(!width)return;
      const buttons=[...nav.querySelectorAll('button[data-page]')],first=buttons[0].getBoundingClientRect(),last=buttons.at(-1).getBoundingClientRect();
      const center=x===null?rect.left+width/2:Math.max(first.left+width/2,Math.min(last.right-width/2,x));
      capsule.style.width=width+'px';capsule.style.transform='translate3d('+(center-bounds.left-nav.clientLeft-width/2)+'px,0,0)';
      capsule.style.setProperty('--glass-color',navGlassColors[button.dataset.page]||'#d6fa58');
      capsule.style.setProperty('--lens-stretch',String(stretch));
      for(const b of buttons){
        const box=b.getBoundingClientRect(),distance=Math.abs(center-box.left-box.width/2);
        const intensity=x===null?0:Math.max(0,1-distance/(width*.9));
        b.style.setProperty('--lens-scale',String(1+intensity*.18));
        b.style.setProperty('--lens-lift',(-intensity*2)+'px');
        b.classList.toggle('lens-hover',x!==null&&b===button);
      }
    }
    function initNav(){
      const nav=$('#mobileNav'),source=[...document.querySelectorAll('#sideNav [data-page]')];
      if(!nav.querySelector('.nav-glass-capsule')){
        nav.innerHTML='<span class="nav-glass-capsule" aria-hidden="true"></span>'+source.map(b=>`<button data-page="${b.dataset.page}"><span class="nav-icon">${icons[b.dataset.page]}</span><span class="nav-caption">${b.textContent.trim()}</span></button>`).join('');
      }
      const active=page==='grades'?'deadlines':page;
      nav.querySelectorAll('button[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===active);if(b.dataset.page===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
      if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'));
    }
    function bindGlassNav(){
      const nav=$('#mobileNav');
      const nearest=x=>[...nav.querySelectorAll('button[data-page]')].reduce((best,b)=>{const r=b.getBoundingClientRect(),dist=Math.abs(x-r.left-r.width/2);return !best||dist<best.dist?{b,dist}:best},null)?.b;
      nav.addEventListener('pointerdown',e=>{
        if(e.pointerType!=='touch'&&e.pointerType!=='pen'||!e.isPrimary||!e.target.closest('button[data-page]'))return;
        glassDrag={id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastTime:performance.now(),moved:false};
        nav.classList.add('glass-pressed');
        glassPosition(nav,nearest(e.clientX),e.clientX);
      });
      nav.addEventListener('pointermove',e=>{
        const d=glassDrag;if(!d||e.pointerId!==d.id)return;
        if(!d.moved&&Math.abs(e.clientX-d.startX)<6)return;
        if(!d.moved){d.moved=true;nav.setPointerCapture(e.pointerId);nav.classList.add('glass-dragging')}
        const b=nearest(e.clientX);if(b){const now=performance.now(),speed=Math.abs(e.clientX-d.lastX)/Math.max(8,now-d.lastTime);d.lastX=e.clientX;d.lastTime=now;d.target=b;glassPosition(nav,b,e.clientX,1+Math.min(.24,speed*.10))}
      });
      const finish=(e,cancel)=>{const d=glassDrag;if(!d||e.pointerId!==d.id)return;glassDrag=null;nav.classList.remove('glass-dragging','glass-pressed');
        if(d.moved){glassSuppressUntil=performance.now()+500;if(!cancel&&d.target){navigate(d.target.dataset.page);return}}
        glassPosition(nav,nav.querySelector('button.active'));
      };
      nav.addEventListener('pointerup',e=>finish(e,false));nav.addEventListener('pointercancel',e=>finish(e,true));nav.addEventListener('lostpointercapture',e=>{if(e.target===nav)finish(e,true)});
      nav.addEventListener('click',e=>{if(performance.now()<glassSuppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
      window.addEventListener('resize',()=>{if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'))});
      if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(!glassDrag)glassPosition(nav,nav.querySelector('button.active'))}).observe(nav);
    }
    bindGlassNav();
