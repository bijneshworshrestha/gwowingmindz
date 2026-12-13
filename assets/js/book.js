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
        simg.src=seq[idx].s; simg.alt=seq[idx].a;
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
    function go(d){
      if(mqMobile.matches){
        var t=Math.max(0,Math.min(seq.length-1,idx+d)); if(t===idx)return;
        var cl=d>0?'is-out':'is-out-prev'; simg.classList.add(cl);
        setTimeout(function(){idx=t;render();simg.classList.remove(cl)},mqReduce.matches?0:220);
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
    single.addEventListener('click',function(e){ if(single._sw&&Date.now()-single._sw<400)return; var r=single.getBoundingClientRect(); go(e.clientX<r.left+r.width/2?-1:1); });
    root.addEventListener('keydown',function(e){ if(e.key==='ArrowRight'){go(1);e.preventDefault()} if(e.key==='ArrowLeft'){go(-1);e.preventDefault()} });
    var x0=null; single.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
    single.addEventListener('touchend',function(e){ if(x0===null)return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>40){ single._sw=Date.now(); go(dx<0?1:-1);} });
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
