(function(){
  var mqMobile=window.matchMedia('(max-width:719px)');
  var mqReduce=window.matchMedia('(prefers-reduced-motion:reduce)');
  var viewers=[];
  function init(root){
    var book=root.querySelector('[data-book]'), leaves=[].slice.call(root.querySelectorAll('[data-leaf]'));
    var single=root.querySelector('[data-single]'), simg=root.querySelector('[data-single-img]');
    var prev=root.querySelector('[data-prev]'), next=root.querySelector('[data-next]'), count=root.querySelector('[data-count]');
    var n=leaves.length, state=0, idx=0, seq=[];
    leaves.forEach(function(l){
      [l.querySelector('.bv-front img'),l.querySelector('.bv-back img')].forEach(function(im){
        seq.push({s:im.getAttribute('src'),a:im.getAttribute('alt')||'Blank page'});
      });
    });
    function render(){
      if(mqMobile.matches){
        single.hidden=false;
        simg.src=seq[idx].s; simg.alt=seq[idx].a; if(!busy) under.removeAttribute('src');
        count.textContent='Page '+(idx+1)+' of '+seq.length;
        prev.disabled=idx===0; next.disabled=idx===seq.length-1;
        if(idx===seq.length-1) single.setAttribute('data-last',''); else single.removeAttribute('data-last');
      } else {
        single.hidden=true;
        leaves.forEach(function(l,i){l.classList.toggle('is-flipped',i<state)});
        book.setAttribute('data-pos',state===0?'start':(state===n?'end':'mid'));
        count.textContent=state===0?'Front cover':(state===n?'Back cover':'Inside pages');
        prev.disabled=state===0; next.disabled=state===n;
      }
    }
    /* ---- phone: one page at a time, turned like a real page ---- */
    var under=document.createElement('img'); under.className='bv-s-under'; under.alt=''; under.setAttribute('aria-hidden','true'); under.decoding='async';
    var shade=document.createElement('div'); shade.className='bv-s-shade';
    single.insertBefore(under,simg); single.appendChild(shade);
    var busy=false, MAXROT=112;
    function setTurn(p){ /* p 0..1 : how far the top page is lifted */
      simg.style.transform='rotateY('+(-MAXROT*p)+'deg)';
      shade.style.opacity=String(0.38*(1-p));
      simg.style.boxShadow='0 '+(14+10*p)+'px '+(30+20*p)+'px rgba(42,26,16,'+(0.22+0.12*p)+')';
    }
    function clearTurn(){ simg.style.transition=''; simg.style.transform=''; simg.style.boxShadow=''; shade.style.opacity=''; shade.style.transition=''; single.classList.remove('is-turning'); }
    function setImg(el,i){ el.src=seq[i].s; if(el===simg) el.alt=seq[i].a; }
    function animateTurn(dir,fromP,done){ /* dir +1 forward, -1 back; page ends lifted(1) for forward, flat(0) for back */
      var t=mqReduce.matches?0:620, ease='cubic-bezier(.45,.05,.25,1)';
      var toP=dir>0?1:0;
      if(!t){ setTurn(toP); done(); return; }
      simg.style.transition='transform '+t+'ms '+ease+', box-shadow '+t+'ms '+ease;
      shade.style.transition='opacity '+t+'ms '+ease;
      requestAnimationFrame(function(){ setTurn(toP); });
      setTimeout(done,t+30);
    }
    /* start a turn; returns false if not possible */
    function beginTurn(dir){
      var target=idx+dir; if(target<0||target>=seq.length) return false;
      single.classList.add('is-turning');
      if(dir>0){ setImg(under,target); setImg(simg,idx); setTurn(0); }
      else { setImg(under,idx); setImg(simg,target); setTurn(1); }
      return true;
    }
    function finishTurn(dir,commit){
      /* commit: page actually turned */
      if(commit){ idx+=dir; }
      setImg(simg,idx); clearTurn(); render(); busy=false;
    }
    function go(d){
      if(mqMobile.matches){
        if(busy) return; if(!beginTurn(d)) return; busy=true;
        simg.style.transition='none'; void simg.offsetWidth;
        animateTurn(d,0,function(){ finishTurn(d,true); });
      } else { state=Math.max(0,Math.min(n,state+d)); render(); }
    }
    prev.addEventListener('click',function(){go(-1)}); next.addEventListener('click',function(){go(1)});
    leaves.forEach(function(l){
      var sx=null,w=1,moved=false,flipped=false;
      l.addEventListener('pointerdown',function(e){ if(e.button>0)return; sx=e.clientX; moved=false; flipped=l.classList.contains('is-flipped'); w=l.getBoundingClientRect().width||1; l.setPointerCapture(e.pointerId); });
      l.addEventListener('pointermove',function(e){
        if(sx===null)return; var dx=e.clientX-sx; if(Math.abs(dx)>6&&!moved){moved=true; l.classList.add('dragging'); l.style.zIndex=10;}
        if(!moved)return;
        var prog=flipped?Math.max(0,Math.min(1,dx/w)):Math.max(0,Math.min(1,-dx/w));
        l.style.transform='rotateY('+(flipped?-180+180*prog:-180*prog)+'deg)';
      });
      l.addEventListener('pointerup',function(e){
        if(sx===null)return; var dx=e.clientX-sx; sx=null;
        l.classList.remove('dragging'); l.style.transform=''; l.style.zIndex='';
        if(!moved){ go(flipped?-1:1); return; }
        var prog=Math.abs(dx)/w, toward=flipped?dx>0:dx<0;
        if(toward&&prog>0.25) go(flipped?-1:1); else render();
      });
      l.addEventListener('pointercancel',function(){sx=null;l.classList.remove('dragging');l.style.transform='';l.style.zIndex='';render();});
    });
    root.addEventListener('keydown',function(e){ if(e.key==='ArrowRight'){go(1);e.preventDefault()} if(e.key==='ArrowLeft'){go(-1);e.preventDefault()} });
    (function(){
      var sx=null, sy=0, w=1, dir=0, moved=false, pid=null;
      single.addEventListener('pointerdown',function(e){
        if(busy||(e.pointerType==='mouse'&&e.button>0)) return;
        sx=e.clientX; sy=e.clientY; moved=false; dir=0; pid=e.pointerId; w=single.getBoundingClientRect().width||1;
      });
      single.addEventListener('pointermove',function(e){
        if(sx===null||e.pointerId!==pid) return;
        var dx=e.clientX-sx, dy=e.clientY-sy;
        if(!moved){
          if(Math.abs(dx)<8) return;
          if(Math.abs(dy)>Math.abs(dx)){ sx=null; return; }   /* vertical scroll */
          dir=dx<0?1:-1; if(!beginTurn(dir)){ sx=null; return; }
          moved=true; simg.style.transition='none'; shade.style.transition='none'; try{single.setPointerCapture(pid)}catch(_){}
        }
        var p=Math.max(0,Math.min(1,Math.abs(dx)/(w*0.9)));
        setTurn(dir>0?p:1-p);
      });
      function end(e,cancel){
        if(sx===null||(e&&e.pointerId!==pid)) { sx=null; return; }
        var dx=e?e.clientX-sx:0; sx=null;
        if(!moved){ if(!cancel&&e){ var r=single.getBoundingClientRect(); go(e.clientX<r.left+r.width/2?-1:1); } return; }
        var p=Math.max(0,Math.min(1,Math.abs(dx)/(w*0.9))), commit=!cancel&&p>0.28;
        busy=true;
        var from=dir>0?p:1-p, target=dir>0?(commit?1:0):(commit?0:1);
        var t=mqReduce.matches?0:Math.round(420*(commit?1-p:p)+160);
        simg.style.transition='transform '+t+'ms cubic-bezier(.3,.1,.2,1), box-shadow '+t+'ms ease';
        shade.style.transition='opacity '+t+'ms ease';
        requestAnimationFrame(function(){ setTurn(target); });
        setTimeout(function(){ finishTurn(dir,commit); },t+30);
      }
      single.addEventListener('pointerup',function(e){ end(e,false); });
      single.addEventListener('pointercancel',function(e){ end(e,true); });
    })();
    viewers.push(render); render();
  }
  [].forEach.call(document.querySelectorAll('[data-bv]'),init);
  (mqMobile.addEventListener?mqMobile.addEventListener('change',function(){viewers.forEach(function(r){r()})}):mqMobile.addListener(function(){viewers.forEach(function(r){r()})}));
  /* tabs: Book One / Book Two */
  var tabs=[].slice.call(document.querySelectorAll('[data-bv-tab]'));
  function show(tab){
    tabs.forEach(function(t){
      var on=t===tab; t.setAttribute('aria-selected',on?'true':'false'); t.tabIndex=on?0:-1;
      document.getElementById(t.getAttribute('aria-controls')).hidden=!on;
    });
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){show(t)});
    t.addEventListener('keydown',function(e){
      var j=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:-1; if(j<0||j>=tabs.length)return;
      e.preventDefault(); tabs[j].focus(); show(tabs[j]);
    });
  });
})();
