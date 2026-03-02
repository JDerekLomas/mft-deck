#!/usr/bin/env node
/**
 * Render web-ready card images for The Counterfactual Deck
 *
 * FORMAT: Matches alchemy-deck exactly
 * COLORS: Inspired by designtherapy.vercel.app
 *
 * Output: assets/cards-final/ (900x1500px, rounded corners)
 */

import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_DIR = path.join(__dirname, '..');
const CARDS_DATA = require('./cards.json');
const ARTWORK_DIR = path.join(PROJECT_DIR, 'assets', 'artwork');
const OUTPUT_DIR = path.join(PROJECT_DIR, 'assets', 'cards-final');

// Card dimensions (same as alchemy)
const CARD_WIDTH = 900;
const CARD_HEIGHT = 1500;

// Category styles - designtherapy colors with dark backgrounds
const categoryStyles = {
  life_domains: {
    bg: 'linear-gradient(to bottom, #1a3d4a, #0f2830)',
    color: '#81D4FA',  // Light blue
    name: 'Territory'
  },
  four_horsemen: {
    bg: 'linear-gradient(to bottom, #4a1a2c, #2d0f1a)',
    color: '#F48FB1',  // Pink
    name: 'Danger Zone'
  },
  antipatterns: {
    bg: 'linear-gradient(to bottom, #4a3d1a, #2d250f)',
    color: '#FFCC80',  // Orange
    name: 'Watch Out'
  },
  positive_patterns: {
    bg: 'linear-gradient(to bottom, #1a4a2e, #0f2d1a)',
    color: '#A5D6A7',  // Green
    name: 'Try This'
  },
  fundamental_needs: {
    bg: 'linear-gradient(to bottom, #3d1a4a, #250f2d)',
    color: '#CE93D8',  // Purple
    name: 'Core Need'
  },
  mode_cards: {
    bg: 'linear-gradient(to bottom, #4a4a1a, #2d2d0f)',
    color: '#FFEB3B',  // Yellow
    name: 'How To Play'
  }
};

// Build card list from JSON
function buildCardList() {
  const cards = [];

  for (const [category, cardList] of Object.entries(CARDS_DATA)) {
    if (category === 'meta' || category === 'spreads') continue;

    for (const card of cardList) {
      cards.push({
        id: card.id,
        category: category,
        name: card.name || card.label,
        subtitle: card.subtitle,
        description: card.description,
        question: card.question,
        quote: card.quote,
        quote_source: card.quote_source,
        // Horsemen specific
        signs: card.signs,
        antidote: card.antidote,
        // Antipattern specific
        example: card.example,
        remedy: card.remedy,
        // Positive pattern specific
        format: card.format,
        practice: card.practice,
        examples: card.examples,
        // Needs specific
        when_threatened: card.when_threatened,
        what_helps: card.what_helps,
        in_conflict: card.in_conflict,
        // Life domains specific
        prompts: card.prompts,
        // Mode cards specific
        instructions: card.instructions,
        questions: card.questions,
      });
    }
  }

  return cards;
}

function generateCardHTML(card, imageDataUrl) {
  const style = categoryStyles[card.category] || {
    bg: 'linear-gradient(to bottom, #2a2a2a, #151515)',
    color: '#888888',
    name: card.category
  };
  const hasImage = !!imageDataUrl;

  // Build structured content based on card type
  let promptHTML = '';
  let quoteText = '';

  if (card.category === 'four_horsemen') {
    // DANGER ZONE: Pattern + Warning Signs + Antidote callout
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.signs && card.signs.length > 0) {
      promptHTML += `<p class="signs"><span class="label">Watch for:</span> ${card.signs.slice(0, 3).join(' • ')}</p>`;
    }
    if (card.antidote) {
      promptHTML += `<div class="antidote"><span class="antidote-label">↳ Antidote:</span> ${card.antidote}</div>`;
    }
    if (card.quote) {
      quoteText = `"${card.quote}" —${card.quote_source || ''}`;
    }

  } else if (card.category === 'antipatterns') {
    // WATCH OUT: Pattern + Example + Try Instead
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.example) {
      promptHTML += `<p class="example">"${card.example}"</p>`;
    }
    if (card.remedy) {
      promptHTML += `<div class="remedy"><span class="remedy-label">↳ Try instead:</span> ${card.remedy}</div>`;
    }

  } else if (card.category === 'positive_patterns') {
    // TRY THIS: Technique + Script + When to use
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.format) {
      promptHTML += `<p class="format">"${card.format}"</p>`;
    }
    if (card.practice) {
      promptHTML += `<p class="practice"><span class="label">Practice:</span> ${card.practice}</p>`;
    }
    if (card.examples && card.examples.length > 0) {
      promptHTML += `<p class="examples"><span class="label">Examples:</span> ${card.examples.slice(0, 2).join(' • ')}</p>`;
    }
    if (card.quote) {
      quoteText = `"${card.quote}" —${card.quote_source || ''}`;
    }

  } else if (card.category === 'fundamental_needs') {
    // CORE NEED: Need + When threatened + How to help
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.when_threatened) {
      promptHTML += `<p class="threatened"><span class="label">When threatened:</span> ${card.when_threatened}</p>`;
    }
    if (card.in_conflict) {
      promptHTML += `<p class="conflict"><span class="label">In conflict:</span> ${card.in_conflict}</p>`;
    }
    if (card.what_helps) {
      promptHTML += `<div class="helps"><span class="helps-label">↳ Ask:</span> ${card.what_helps.replace('Ask: ', '')}</div>`;
    }

  } else if (card.category === 'life_domains') {
    // TERRITORY: Domain + Key Question + Exploration prompts
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.question) {
      promptHTML += `<p class="question">${card.question}</p>`;
    }
    if (card.prompts && card.prompts.length > 0) {
      promptHTML += `<div class="prompts"><span class="prompts-label">Explore:</span>`;
      card.prompts.forEach(p => {
        promptHTML += `<p class="prompt-item">${p}</p>`;
      });
      promptHTML += `</div>`;
    }

  } else if (card.category === 'mode_cards') {
    // HOW TO PLAY: Instructions for facilitation
    promptHTML = `<p class="desc">${card.description}</p>`;
    if (card.instructions) {
      promptHTML += `<div class="instructions">`;
      card.instructions.forEach((inst, i) => {
        promptHTML += `<p class="inst-item">${i + 1}. ${inst}</p>`;
      });
      promptHTML += `</div>`;
    }
    if (card.questions) {
      promptHTML += `<div class="questions"><span class="label">Ask:</span>`;
      card.questions.slice(0, 2).forEach(q => {
        promptHTML += `<p class="q-item">${q}</p>`;
      });
      promptHTML += `</div>`;
    }

  } else {
    promptHTML = `<p class="desc">${card.description || ''}</p>`;
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: ${CARD_WIDTH}px;
      height: ${CARD_HEIGHT}px;
      overflow: hidden;
      font-family: 'Cormorant Garamond', serif;
    }
    .card {
      width: 100%;
      height: 100%;
      background: #0d0a08;
      display: flex;
      flex-direction: column;
      border-radius: 40px;
      overflow: hidden;
    }
    .artwork {
      height: 60%;
      overflow: hidden;
      background: linear-gradient(135deg, #2a2420 0%, #1a1612 100%);
    }
    .artwork img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
    }
    .artwork-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${style.bg};
    }
    .placeholder-icon {
      font-size: 180px;
      color: ${style.color};
      opacity: 0.15;
    }
    .text-panel {
      padding: 28px 80px 16px;
      background: ${style.bg};
      border-top: 6px solid ${style.color}40;
    }
    .category {
      font-family: 'Cinzel', serif;
      font-size: 22px;
      font-weight: 600;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      margin-bottom: 8px;
      color: ${style.color};
    }
    .title {
      font-family: 'Cinzel', serif;
      font-size: 52px;
      font-weight: 600;
      color: #fff;
      line-height: 1.1;
      letter-spacing: 0.02em;
    }
    .subtitle {
      font-family: 'Cormorant Garamond', serif;
      font-size: 34px;
      font-style: italic;
      color: rgba(255,255,255,0.65);
      margin-top: 6px;
      letter-spacing: 0.02em;
    }
    .prompt-area {
      padding: 20px 60px;
      font-size: 26px;
      line-height: 1.4;
      color: rgba(255,255,255,0.92);
      flex: 1;
      background: ${style.bg};
      font-family: 'Cormorant Garamond', serif;
      font-weight: 500;
    }
    .prompt-area .desc {
      margin-bottom: 14px;
    }
    .prompt-area .label {
      color: ${style.color};
      font-weight: 600;
    }
    .prompt-area .signs {
      font-size: 24px;
      color: rgba(255,255,255,0.8);
      margin-bottom: 14px;
    }
    .prompt-area .example {
      font-style: italic;
      color: rgba(255,255,255,0.75);
      font-size: 24px;
      margin-bottom: 14px;
    }
    .prompt-area .format {
      font-style: italic;
      color: ${style.color};
      font-size: 26px;
      margin-bottom: 14px;
    }
    .prompt-area .question {
      font-style: italic;
      color: ${style.color};
      margin-bottom: 14px;
    }
    .prompt-area .practice,
    .prompt-area .examples {
      font-size: 24px;
      color: rgba(255,255,255,0.8);
      margin-bottom: 10px;
    }
    .prompt-area .threatened,
    .prompt-area .conflict {
      font-size: 24px;
      color: rgba(255,255,255,0.8);
      margin-bottom: 10px;
    }
    .prompt-area .prompts {
      margin-top: 10px;
    }
    .prompt-area .prompts-label {
      display: block;
      color: ${style.color};
      font-weight: 600;
      margin-bottom: 8px;
      font-size: 22px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .prompt-area .prompt-item {
      font-size: 23px;
      font-style: italic;
      color: rgba(255,255,255,0.8);
      margin-bottom: 6px;
      padding-left: 16px;
      border-left: 3px solid ${style.color}60;
    }
    .prompt-area .antidote,
    .prompt-area .remedy,
    .prompt-area .helps {
      margin-top: 12px;
      padding: 12px 16px;
      background: rgba(255,255,255,0.08);
      border-left: 4px solid ${style.color};
      border-radius: 0 8px 8px 0;
      font-size: 24px;
    }
    .prompt-area .antidote-label,
    .prompt-area .remedy-label,
    .prompt-area .helps-label {
      color: ${style.color};
      font-weight: 600;
    }
    .prompt-area .instructions {
      margin-top: 10px;
    }
    .prompt-area .inst-item,
    .prompt-area .q-item {
      font-size: 23px;
      color: rgba(255,255,255,0.85);
      margin-bottom: 6px;
    }
    .quote {
      font-family: 'Cormorant Garamond', serif;
      font-style: italic;
      color: ${style.color};
      font-size: 20px;
      padding: 12px 60px 40px;
      background: ${style.bg};
      border-top: 2px solid ${style.color}30;
      line-height: 1.3;
      letter-spacing: 0.01em;
      opacity: 0.85;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="artwork">
      ${hasImage
        ? `<img src="${imageDataUrl}" alt="${card.name}">`
        : `<div class="artwork-placeholder">
             <div class="placeholder-icon">${getCategoryIcon(card.category)}</div>
           </div>`
      }
    </div>
    <div class="text-panel">
      <div class="category">${style.name}</div>
      <div class="title">${card.name}</div>
      ${card.subtitle ? `<div class="subtitle">${card.subtitle}</div>` : ''}
    </div>
    <div class="prompt-area">${promptHTML}</div>
    ${quoteText ? `<div class="quote">${quoteText}</div>` : ''}
  </div>
</body>
</html>`;
}

function getCategoryIcon(category) {
  const icons = {
    life_domains: '◉',
    four_horsemen: '⚔',
    antipatterns: '⚠',
    positive_patterns: '✓',
    fundamental_needs: '♥',
    mode_cards: '★'
  };
  return icons[category] || '◆';
}

async function renderCard(browser, html, outputPath) {
  const page = await browser.newPage();
  await page.setViewport({ width: CARD_WIDTH, height: CARD_HEIGHT });
  await page.setContent(html, { waitUntil: 'load', timeout: 60000 });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: outputPath, type: 'png' });
  await page.close();
}

async function main() {
  console.log('The Counterfactual Deck - Card Renderer');
  console.log('Format: Alchemy deck style');
  console.log('='.repeat(50));
  console.log(`Output size: ${CARD_WIDTH}x${CARD_HEIGHT} pixels\n`);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const cards = buildCardList();
  console.log(`Rendering ${cards.length} cards...\n`);

  const browser = await puppeteer.launch({ headless: true });

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const artPath = path.join(ARTWORK_DIR, `${card.id}.png`);
    const outputPath = path.join(OUTPUT_DIR, `${card.id}.png`);

    let imageDataUrl = null;
    if (fs.existsSync(artPath)) {
      const imageBuffer = fs.readFileSync(artPath);
      const base64 = imageBuffer.toString('base64');
      imageDataUrl = `data:image/png;base64,${base64}`;
    }

    const html = generateCardHTML(card, imageDataUrl);
    await renderCard(browser, html, outputPath);

    const status = imageDataUrl ? '' : '(no artwork)';
    console.log(`[${i + 1}/${cards.length}] ${card.category}/${card.name} ${status}`);
  }

  await browser.close();

  console.log('\n' + '='.repeat(50));
  console.log(`Done! Rendered ${cards.length} cards to:`);
  console.log(OUTPUT_DIR);
}

main().catch(console.error);
