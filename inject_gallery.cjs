// Injects the gallery section, its CSS and the copyModel() JS into index.html.
const fs = require('fs'); const path = require('path');
const ROOT = __dirname;
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cards = fs.readFileSync(path.join(ROOT, 'gallery-cards.html'), 'utf8').replace(/\n$/, '');

if (html.includes('id="portfolios"')) { console.error('already injected — aborting'); process.exit(1); }

const css = `
/* PORTFOLIO TEMPLATES GALLERY */
.tgrid{grid-template-columns:repeat(auto-fit,minmax(min(100%,258px),1fr))}
.tcard{padding:0;overflow:hidden}
.tcard .thumb{display:block;position:relative;aspect-ratio:16/10;overflow:hidden;background:var(--panel);border-bottom:1.5px solid rgba(255,255,255,.45)}
.tcard .thumb img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.tcard:hover .thumb img{transform:scale(1.05)}
.tcard h3{font-size:20px;margin:16px 20px 0}
.tcard .pdesc{margin:8px 20px 0;font-size:14px}
.tcard .pactions{padding:15px 20px 18px;margin-top:auto}
@media (max-width:600px){ .tcard h3{font-size:19px} }

`;
html = html.replace('/* FOOT */', css + '/* FOOT */');

const section = `<section id="portfolios">
  <div class="wrap">
    <div class="kick reveal">// free portfolio · 0 code</div>
    <h2 class="reveal">Portfolio templates</h2>
    <p class="lead reveal">Choisis un modèle, clique sur « Copier le prompt », puis colle-le dans Claude ou ChatGPT : l'IA t'interviewe et te renvoie <b>ton</b> portfolio perso en un seul fichier, prêt à mettre en ligne gratuitement sur GitHub.</p>

    <div class="pgrid tgrid">
${cards}
    </div>
  </div>
</section>

<footer>`;
html = html.replace('<footer>', section);

html = html.replace('<script>\nfunction togglePrompt(btn){',
  '<script src="gallery-data.js"></script>\n<script>\nfunction togglePrompt(btn){');

const copyModel = `  setTimeout(()=>btn.textContent = old, 1500);
  });
}
function copyModel(btn){
  const card = btn.closest('.pcard');
  const key = card && card.getAttribute('data-model');
  const text = (window.MODELS && key && window.MODELS[key]) || '';
  if(!text){ flash(btn,'Erreur \\u2715',true); return; }
  const done = ()=>flash(btn,'Copi\\u00e9 \\u2713',false);
  const fallback = ()=>{
    try{
      const ta=document.createElement('textarea');
      ta.value=text; ta.setAttribute('readonly','');
      ta.style.position='fixed'; ta.style.top='0'; ta.style.left='0'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok=document.execCommand('copy'); document.body.removeChild(ta);
      ok ? done() : flash(btn,'Erreur \\u2715',true);
    }catch(e){ flash(btn,'Erreur \\u2715',true); }
  };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else { fallback(); }
}
function flash(btn,msg,err){
  const old=btn.dataset.lbl || btn.textContent; btn.dataset.lbl=old;
  btn.textContent=msg;
  if(err) btn.style.borderColor='#C0392B';
  setTimeout(()=>{ btn.textContent=old; btn.style.borderColor=''; },1600);
}`;
html = html.replace(`  setTimeout(()=>btn.textContent = old, 1500);
  });
}`, copyModel);

fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log('injected gallery section, css and copyModel into index.html');
console.log('index.html now', (fs.statSync(path.join(ROOT,'index.html')).size/1024).toFixed(0),'KB');
