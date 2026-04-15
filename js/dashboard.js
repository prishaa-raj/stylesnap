document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (!user) return;

  const hour = new Date().getHours();
  const greet = hour<5?'Good night':hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
  document.getElementById('greeting').textContent = greet + ',';
  document.getElementById('welcomeName').textContent = user.name || 'Style Star';
  document.getElementById('welcomeDate').textContent = new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'});

  const clothes = JSON.parse(localStorage.getItem(getUserKey('clothes'))) || [];
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];

  // Stats with count animation
  const stats = {
    totalClothes: clothes.length,
    casualCount:  clothes.filter(c=>c.occasion==='Casual').length,
    formalCount:  clothes.filter(c=>c.occasion==='Formal').length,
    ethnicCount:  clothes.filter(c=>FULL_CATS.includes(c.category)||c.occasion==='Ethnic').length,
    outfitCount:  history.length
  };
  Object.entries(stats).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!val) { el.textContent = '0'; return; }
    let n = 0; const step = Math.ceil(val/20);
    const t = setInterval(()=>{ n=Math.min(n+step,val); el.textContent=n; if(n>=val) clearInterval(t); }, 40);
  });

  renderSuggestion(clothes, history);
  renderTracker(history);
  renderMostWorn(clothes);
  renderColorChart(clothes);
});

function renderSuggestion(clothes, history) {
  const tops    = clothes.filter(c => TOP_CATS.includes(c.category));
  const bottoms = clothes.filter(c => BOTTOM_CATS.includes(c.category));
  const fulls   = clothes.filter(c => FULL_CATS.includes(c.category));
  if (!tops.length && !fulls.length) return;

  const cutoff = new Date(); cutoff.setDate(cutoff.getDate()-7);
  const recentIds = new Set();
  history.forEach(h=>{
    if(new Date(h.date)>=cutoff){
      if(h.top?.id)    recentIds.add(h.top.id);
      if(h.bottom?.id) recentIds.add(h.bottom.id);
      if(h.full?.id)   recentIds.add(h.full.id);
    }
  });

  const freshTops    = tops.filter(c=>!recentIds.has(c.id));
  const freshBottoms = bottoms.filter(c=>!recentIds.has(c.id));

  let sugHTML = '';
  if ((freshTops.length || tops.length) && (freshBottoms.length || bottoms.length)) {
    const top    = (freshTops.length?freshTops:tops)[Math.floor(Math.random()*(freshTops.length||tops.length))];
    const bottom = (freshBottoms.length?freshBottoms:bottoms)[Math.floor(Math.random()*(freshBottoms.length||bottoms.length))];
    sugHTML = `
      <div class="sug-imgs">
        <img src="${top.image}" alt="${top.category}" title="${top.color} ${top.category}">
        <img src="${bottom.image}" alt="${bottom.category}" title="${bottom.color} ${bottom.category}">
      </div>
      <div>
        <div class="sug-badge">✦ StyleSnap Recommends</div>
        <h3 style="font-family:var(--font-head);font-size:18px;color:var(--dark)">${top.color} ${top.category} + ${bottom.color} ${bottom.category}</h3>
        <p style="font-size:13px;color:var(--text-dim);margin-top:4px">${freshTops.includes(top)?'Fresh pick — not worn recently':'Curated for today'}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
          <a href="mixmatch.html" class="btn btn-primary btn-sm">Generate More →</a>
          <a href="wardrobe.html" class="btn btn-ghost btn-sm">View Wardrobe</a>
        </div>
      </div>`;
  } else if (fulls.length) {
    const full = fulls[Math.floor(Math.random()*fulls.length)];
    sugHTML = `
      <div class="sug-imgs"><img src="${full.image}" alt="${full.category}"></div>
      <div>
        <div class="sug-badge">✦ Complete Outfit</div>
        <h3 style="font-family:var(--font-head);font-size:18px;color:var(--dark)">${full.color} ${full.category}</h3>
        <p style="font-size:13px;color:var(--text-dim);margin-top:4px">A stunning standalone look</p>
        <a href="mixmatch.html" class="btn btn-primary btn-sm" style="margin-top:14px">Explore More →</a>
      </div>`;
  }
  if (sugHTML) document.getElementById('todaySuggestion').innerHTML = sugHTML;
}

function renderTracker(history) {
  const el = document.getElementById('tracker');
  if (!el) return;
  el.innerHTML = '';
  for (let i=6; i>=0; i--) {
    const day = new Date(); day.setDate(day.getDate()-i);
    const ds  = day.toISOString().split('T')[0];
    const worn = history.filter(h=>h.date===ds);
    const isToday = i===0;

    const box = document.createElement('div');
    box.className = 'tracker-day'+(worn.length?' has-outfit':'')+(isToday?' today':'');

    const label = document.createElement('div');
    label.className = 'dlabel';
    label.innerHTML = `<span>${day.toLocaleDateString('en',{weekday:'short'})}</span><span class="tracker-num">${day.getDate()}</span>`;
    box.appendChild(label);

    if (worn.length) {
      const thumbs = document.createElement('div');
      thumbs.className = 'outfit-thumbs';
      worn.slice(0,2).forEach(o=>{
        const pair = document.createElement('div'); pair.className='thumb-pair';
        const imgs = [o.top, o.bottom, o.full].filter(Boolean).filter(x=>x && x.image);
        imgs.slice(0,2).forEach(piece=>{
          const img=document.createElement('img'); img.src=piece.image; img.title=piece.color||''; pair.appendChild(img);
        });
        if(pair.children.length) thumbs.appendChild(pair);
      });
      box.appendChild(thumbs);
      // Count badge
      if(worn.length > 1) {
        const badge = document.createElement('div');
        badge.style.cssText='font-size:9px;font-weight:700;color:var(--blush-d);margin-top:4px;';
        badge.textContent = worn.length + ' looks';
        box.appendChild(badge);
      }
    } else {
      const ring = document.createElement('div'); ring.className='empty-ring'; box.appendChild(ring);
      if(isToday) {
        const tip = document.createElement('div');
        tip.style.cssText='font-size:9px;color:var(--blush-d);font-weight:700;margin-top:4px;';
        tip.textContent='Today';
        box.appendChild(tip);
      }
    }
    el.appendChild(box);
  }
}

function renderMostWorn(clothes) {
  const el = document.getElementById('mostWorn');
  if (!el) return;
  const top5 = [...clothes].sort((a,b)=>(b.timesWorn||0)-(a.timesWorn||0)).slice(0,5);
  if (!top5.length || !top5[0].timesWorn) {
    el.innerHTML=`<div style="padding:32px 20px;text-align:center;"><div style="width:52px;height:52px;border-radius:50%;background:var(--warm);border:1.5px solid var(--border);display:flex;align-items:center;justify-content:center;margin:0 auto 12px;"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div><p style="font-family:var(--font-head);font-size:15px;font-style:italic;color:var(--text);margin-bottom:4px;">No worn outfits yet</p><p style="font-size:13px;color:var(--text-dim);">Head to your wardrobe or Mix & Match to log your first look</p></div>`; return;
  }
  el.innerHTML='';
  top5.forEach((c,i)=>{
    const dot=COLOR_MAP[c.color]||'#ccc';
    const row=document.createElement('div');
    row.style.cssText='display:flex;align-items:center;gap:12px;padding:10px 14px;background:#fff;border:1.5px solid var(--border);border-radius:12px;';
    row.innerHTML=`
      <div style="font-family:var(--font-head);font-size:16px;color:var(--muted);width:20px;text-align:center">${i+1}</div>
      <img src="${c.image}" style="width:40px;height:52px;object-fit:cover;border-radius:7px;border:1.5px solid var(--border)" alt="${c.category}">
      <div style="flex:1">
        <div style="font-size:13px;font-weight:700;color:var(--dark)">${c.category}</div>
        <div style="display:flex;align-items:center;gap:4px;margin-top:2px"><span style="width:8px;height:8px;border-radius:50%;background:${dot};display:inline-block;border:1px solid rgba(0,0,0,.1)"></span><span style="font-size:12px;color:var(--text-dim)">${c.color}</span></div>
      </div>
      <div style="text-align:right"><div style="font-family:var(--font-head);font-size:20px;color:var(--dark)">${c.timesWorn||0}</div><div style="font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--muted)">worn</div></div>`;
    el.appendChild(row);
  });
}

function renderColorChart(clothes) {
  const canvas = document.getElementById('colorChart');
  if (!canvas) return;
  if (!clothes.length) { canvas.parentElement.innerHTML=`<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-dim);font-style:italic;font-size:14px">Add clothes to see your colour palette</div>`; return; }
  const map={};
  clothes.forEach(c=>{ map[c.color]=(map[c.color]||0)+1; });
  new Chart(canvas,{
    type:'doughnut',
    data:{
      labels:Object.keys(map),
      datasets:[{data:Object.values(map),backgroundColor:Object.keys(map).map(c=>COLOR_MAP[c]||'#ccc'),borderColor:'#faf8f5',borderWidth:3,hoverBorderWidth:0}]
    },
    options:{responsive:true,maintainAspectRatio:false,cutout:'65%',plugins:{legend:{position:'right',labels:{color:'#9e8f82',font:{family:'Nunito',size:11},boxWidth:10,padding:10}}}}
  });
}
