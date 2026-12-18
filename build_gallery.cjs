// Builds the portfolio-templates gallery for mehdiworkshop.github.io:
//  1) viewport (not full-page) thumbnails -> templates/thumbs/<m>.jpg  (downscaled via ffmpeg)
//  2) gallery-data.js  (window.MODELS = { "<m>": "<prompt header + code>" })  -> synchronous copy
//  3) gallery-cards.html  (the <article> cards to inject into index.html)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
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

(async () => {
  const data = {};
  const cards = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1 });

  for (const [m, title, desc] of MODELS) {
    const file = path.join(TPL, m, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    data[m] = PROMPT_HEADER + html + PROMPT_FOOTER;

    await page.goto('file://' + file, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450); // let webfonts settle
    const png = path.join(TMP, m + '.png');
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 1280, height: 800 } });
    const jpg = path.join(THUMBS, m + '.jpg');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=760:-1', '-q:v', '4', jpg]);
    const kb = (fs.statSync(jpg).size / 1024).toFixed(0);
    console.log(`thumb ${m} ok (${kb} KB)`);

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
