// Builds the portfolio-templates gallery for mehdiworkshop.github.io:
//  source of truth = ../To-Do/2026-12-16_Free-Portfolio/.studio/models/<m>/index.html  (CLEAN masters)
//  1) templates/<m>/index.html  = CLEAN master + injected in-preview "Copier le prompt" widget
//  2) templates/thumbs/<m>.jpg  = viewport thumbnail of the CLEAN master (no widget)
//  3) gallery-data.js           = window.MODELS = { "<m>": "<prompt header + CLEAN code>" } (home-page copy)
//  4) gallery-cards.html        = the <article> cards injected into index.html
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const SRC = path.join(ROOT, '..', 'To-Do', '2026-12-16_Free-Portfolio', '.studio', 'models');
const TPL = path.join(ROOT, 'templates');
const THUMBS = path.join(TPL, 'thumbs');
const TMP = '/tmp/claude-1000/s/483857400634/scratchpad/thumbshot';
fs.mkdirSync(THUMBS, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

// order = strongest/most varied first (first hovers in the reel land on good ones)
const MODELS = [
  ['m16-navy','Navy + teal','Bleu nuit sobre, accent menthe — inspiré des portfolios de devs reconnus.'],
  ['m17-bigtype','Typo géante','Ton nom en très grand, noir & jaune, ultra contrasté.'],
  ['m21-cream','Crème serif','Chaleureux, élégant, grande typo serif.'],
  ['m05-editorial','Éditorial','Magazine : colonnes, serif, mise en page soignée.'],
  ['m24-mesh','Mesh clair','Moderne, dégradé pastel doux, cartes propres.'],
  ['m01-minimal','Minimal','Blanc, épuré, grande typo — à la Swiss.'],
  ['m08-luxury','Dark élégant','Noir profond + accents or, serif chic.'],
  ['m03-bento','Bento','Grille de boîtes modulaires colorées.'],
  ['m12-saas','SaaS','Bleu pro, landing page propre et moderne.'],
  ['m02-terminal','Terminal','Mono vert sur noir, style ligne de commande.'],
  ['m06-glass','Glass','Verre dépoli, dégradé, effet translucide.'],
  ['m20-grid','Grille projets','Grandes tuiles visuelles pour tes projets.'],
  ['m07-sidebar','Sidebar','Barre latérale sombre + navigation fixe.'],
  ['m13-timeline','Timeline','Frise verticale sombre, parcours chronologique.'],
  ['m11-index','Mono index','Tout en mono, liste épurée type index.'],
  ['m18-notion','Notion','Page document, cover + emojis, style Notion.'],
  ['m19-cv','CV papier','Une page type CV/résumé, serif, prêt à imprimer.'],
  ['m22-ghprofile','Profil GitHub','Comme un README de profil GitHub, en mono.'],
  ['m09-playful','Playful','Coloré, fun, arrondi, plein de vie.'],
  ['m10-neumorphism','Neumorphism','Gris doux, reliefs soft, boutons en relief.'],
  ['m04-brutalist','Brutaliste','Jaune/noir, bordures dures, brut et direct.'],
  ['m14-retro','Rétro 90s','Fenêtre old-school, marquee, pixels.'],
  ['m15-neon','Dark néon','Grille sombre + glow violet/cyan.'],
  ['m23-biolink','Bio-link','Linktree : avatar + boutons empilés, mobile-first.'],
];

const PROMPT_HEADER = `Tu es un développeur web senior. Tu vas créer mon portfolio personnel à partir d'un modèle HTML, sans que j'aie à écrire une seule ligne de code.

ÉTAPE 1 — INTERVIEW
- Pose-moi UNE seule question à la fois, puis attends ma réponse avant la suivante.
- Récolte : mon nom (prénom affiché), mon titre (ex: étudiant en informatique), une phrase de bio, mes projets (titre + 1 phrase + technologies utilisées), mes compétences/outils, ma formation, et mes liens (email, GitHub, LinkedIn, CV).
- Si une réponse est vague, creuse : chiffres, résultats concrets, technologies.
- N'invente JAMAIS un projet, une expérience, un chiffre ou un diplôme. Utilise uniquement mes réponses ; si une info manque, laisse-la de côté ou demande-la-moi.

ÉTAPE 2 — PERSONNALISATION
- Reprends le modèle HTML fourni ci-dessous et remplace TOUT le contenu de démonstration par mes vraies informations.
- Garde le style, la mise en page et les polices du modèle : ne casse pas le design.
- Tout doit rester dans UN seul fichier index.html (le CSS reste inclus dans le fichier).

ÉTAPE 3 — LE FICHIER
- Donne-moi le fichier index.html final, complet, prêt à télécharger.
- Puis rappelle-moi en une ligne : créer un dépôt GitHub nommé « monpseudo.github.io », y déposer ce fichier index.html, et mon site sera en ligne sur https://monpseudo.github.io.

Voici le modèle à personnaliser :
--- DÉBUT DU MODÈLE (index.html) ---
`;
const PROMPT_FOOTER = `\n--- FIN DU MODÈLE ---\n\nCommence maintenant par ta première question.`;

// In-preview floating "Copier le prompt" widget. `prompt` is embedded as a JSON string,
// with </ escaped so an embedded </script>/</html> can't break out of this <script>.
function widget(prompt) {
  const js = JSON.stringify(prompt).replace(/<\//g, '<\\/');
  return `
<style id="__cpw-style">
#__cpw-btn{position:fixed;right:16px;bottom:16px;z-index:2147483647;
  font:600 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;
  background:#0F5A43;color:#fff;border:none;border-radius:999px;padding:13px 20px;cursor:pointer;
  box-shadow:0 10px 28px rgba(0,0,0,.28);display:inline-flex;align-items:center;gap:8px;
  -webkit-tap-highlight-color:transparent;transition:transform .12s ease,background .2s ease}
#__cpw-btn:hover{transform:translateY(-1px)}
#__cpw-btn:active{transform:scale(.97)}
#__cpw-btn.__ok{background:#117a57}
@media print{#__cpw-btn{display:none}}
</style>
<button id="__cpw-btn" type="button" aria-label="Copier le prompt de ce modèle">📋 Copier le prompt</button>
<script>(function(){
  var P=${js};
  var b=document.getElementById('__cpw-btn');if(!b)return;
  var orig=b.textContent;
  function flash(t){b.textContent=t;b.classList.add('__ok');setTimeout(function(){b.textContent=orig;b.classList.remove('__ok');},1700);}
  function legacy(){try{var ta=document.createElement('textarea');ta.value=P;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='0';ta.style.left='0';ta.style.opacity='0';document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,P.length);var ok=document.execCommand('copy');document.body.removeChild(ta);flash(ok?'\\u2713 Copi\\u00e9 !':'Copie refus\\u00e9e');}catch(e){flash('Copie refus\\u00e9e');}}
  b.addEventListener('click',function(){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(P).then(function(){flash('\\u2713 Copi\\u00e9 !');},legacy);}
    else{legacy();}
  });
})();</script>
`;
}

(async () => {
  const data = {};
  const cards = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1 });

  for (const [m, title, desc] of MODELS) {
    const srcFile = path.join(SRC, m, 'index.html');
    const clean = fs.readFileSync(srcFile, 'utf8');
    const prompt = PROMPT_HEADER + clean + PROMPT_FOOTER;
    data[m] = prompt; // home-page copy uses CLEAN code (no widget)

    // served preview = clean master + widget injected before </body>
    const served = clean.includes('</body>')
      ? clean.replace('</body>', widget(prompt) + '</body>')
      : clean + widget(prompt);
    const outDir = path.join(TPL, m);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), served);

    // thumbnail from the CLEAN master (widget not shown)
    await page.goto('file://' + srcFile, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450); // let webfonts settle
    const png = path.join(TMP, m + '.png');
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 1280, height: 800 } });
    const jpg = path.join(THUMBS, m + '.jpg');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=760:-1', '-q:v', '4', jpg]);
    const kb = (fs.statSync(jpg).size / 1024).toFixed(0);
    console.log(`${m} ok — thumb ${kb} KB, served ${(served.length/1024).toFixed(0)} KB`);

    cards.push(
`      <article class="pcard tcard reveal" data-model="${m}">
        <a class="thumb" href="templates/${m}/index.html" target="_blank" rel="noopener" aria-label="Aperçu du modèle ${title}">
          <img src="templates/thumbs/${m}.jpg" alt="Aperçu du modèle ${title}" loading="lazy">
        </a>
        <h3>${title}</h3>
        <p class="pdesc">${desc}</p>
        <div class="pactions">
          <a class="btn ghost" href="templates/${m}/index.html" target="_blank" rel="noopener">Aperçu ↗</a>
          <button class="btn" onclick="copyModel(this)">Copier le prompt</button>
        </div>
      </article>`);
  }
  await browser.close();

  fs.writeFileSync(path.join(ROOT, 'gallery-data.js'),
    '/* auto-generated by build_gallery.cjs — do not edit by hand */\n' +
    'window.MODELS = ' + JSON.stringify(data) + ';\n');
  fs.writeFileSync(path.join(ROOT, 'gallery-cards.html'), cards.join('\n') + '\n');
  const total = (fs.statSync(path.join(ROOT, 'gallery-data.js')).size / 1024).toFixed(0);
  console.log(`\ngallery-data.js = ${total} KB ; cards = ${MODELS.length}`);
})();
