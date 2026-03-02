#!/usr/bin/env node
/**
 * Render print-ready card images for The Counterfactual Deck
 *
 * Output: assets/cards-print/ (1050x1750px, square corners, bleed)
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
const OUTPUT_DIR = path.join(PROJECT_DIR, 'assets', 'cards-print');

// Print dimensions at 300 DPI with bleed
const CARD_WIDTH = 1050;
const CARD_HEIGHT = 1750;
const scale = CARD_WIDTH / 900;

// Category color styles for MFT deck
const categoryStyles = {
  life_domains: {
    bg: 'linear-gradient(to bottom, #1e3a5f, #0f1f33)',
    color: '#93c5fd',
    lightColor: '#dbeafe',
    name: 'Territory'
  },
  four_horsemen: {
    bg: 'linear-gradient(to bottom, #4a1515, #1f0a0a)',
    color: '#fca5a5',
    lightColor: '#fecaca',
    name: 'Danger Zone'
  },
  antipatterns: {
    bg: 'linear-gradient(to bottom, #4a2c1a, #1f130a)',
    color: '#fdba74',
    lightColor: '#fed7aa',
    name: 'Watch Out'
  },
  positive_patterns: {
    bg: 'linear-gradient(to bottom, #1a4a2e, #0a1f15)',
    color: '#86efac',
    lightColor: '#bbf7d0',
    name: 'Try This'
  },
  fundamental_needs: {
    bg: 'linear-gradient(to bottom, #3d1a4a, #1a0a1f)',
    color: '#d8b4fe',
    lightColor: '#e9d5ff',
    name: 'Core Need'
  },
  mode_cards: {
    bg: 'linear-gradient(to bottom, #4a3d1a, #1f1a0a)',
    color: '#fde047',
    lightColor: '#fef08a',
    name: 'Ways to Play'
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
        color: card.color,
        description: card.description,
        question: card.question,
        questions: card.questions,
        quote: card.quote,
        quote_source: card.quote_source,
        signs: card.signs,
        antidote: card.antidote,
        example: card.example,
        examples: card.examples,
        remedy: card.remedy,
        format: card.format,
        practice: card.practice,
        protocol: card.protocol,
        insight: card.insight,
        when_threatened: card.when_threatened,
        what_helps: card.what_helps,
        prompts: card.prompts,
        instructions: card.instructions,
      });
    }
  }

  return cards;
}

function generateCardHTML(card, imageDataUrl) {
  const style = categoryStyles[card.category] || {
    bg: 'linear-gradient(to bottom, #2a2a2a, #151515)',
    color: '#888888',
    lightColor: '#cccccc',
    name: card.category
  };
  const hasImage = !!imageDataUrl;
  const cardColor = style.color;
  const lightColor = style.lightColor || cardColor;

  // Build content HTML based on card type
  let contentHTML = '';

  if (card.category === 'four_horsemen') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.signs ? `
        <div class="signs">
          <div class="signs-label">Warning Signs:</div>
          ${card.signs.slice(0, 3).map(s => `<div class="sign-item">- ${s}</div>`).join('')}
        </div>
      ` : ''}
      ${card.antidote ? `<div class="antidote">Antidote: ${card.antidote}</div>` : ''}
    `;
  } else if (card.category === 'antipatterns') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.example ? `<div class="example">"${card.example}"</div>` : ''}
      ${card.remedy ? `<div class="remedy">${card.remedy}</div>` : ''}
    `;
  } else if (card.category === 'positive_patterns') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.format ? `<div class="format">${card.format}</div>` : ''}
      ${card.example ? `<div class="example">"${card.example}"</div>` : ''}
      ${card.examples ? `
        <div class="examples">
          ${card.examples.slice(0, 3).map(e => `<div class="example-item">${e}</div>`).join('')}
        </div>
      ` : ''}
      ${card.questions ? `
        <div class="questions">
          ${card.questions.slice(0, 3).map(q => `<div class="question-item">"${q}"</div>`).join('')}
        </div>
      ` : ''}
      ${card.practice ? `<div class="practice">${card.practice}</div>` : ''}
      ${card.protocol ? `
        <div class="protocol">
          ${card.protocol.slice(0, 4).map((p, i) => `<div class="protocol-item">${i + 1}. ${p}</div>`).join('')}
        </div>
      ` : ''}
      ${card.signs ? `
        <div class="signs">
          ${card.signs.slice(0, 4).map(s => `<div class="sign-item">• ${s}</div>`).join('')}
        </div>
      ` : ''}
      ${card.insight ? `<div class="insight">${card.insight}</div>` : ''}
    `;
  } else if (card.category === 'fundamental_needs') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.when_threatened ? `<div class="threatened">${card.when_threatened}</div>` : ''}
      ${card.what_helps ? `<div class="helps">${card.what_helps}</div>` : ''}
    `;
  } else if (card.category === 'life_domains') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.question ? `<div class="question">${card.question}</div>` : ''}
      ${card.prompts ? `
        <div class="prompts">
          <div class="prompts-label">Try saying:</div>
          ${card.prompts.slice(0, 2).map(p => `<div class="prompt-item">"${p}"</div>`).join('')}
        </div>
      ` : ''}
    `;
  } else if (card.category === 'mode_cards') {
    contentHTML = `
      <div class="description">${card.description}</div>
      ${card.instructions ? `
        <div class="how-to-play">
          <div class="how-to-label">How to Play</div>
          ${card.instructions.slice(0, 5).map((p, i) => `<div class="step-item"><span class="step-num">${i + 1}</span>${p}</div>`).join('')}
        </div>
      ` : ''}
      ${card.prompts ? `
        <div class="try-saying">
          ${card.prompts.slice(0, 2).map(p => `<div class="try-item">${p}</div>`).join('')}
        </div>
      ` : ''}
      ${card.insight ? `<div class="insight">${card.insight}</div>` : ''}
    `;
  } else {
    contentHTML = `<div class="description">${card.description || ''}</div>`;
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Source+Sans+Pro:wght@300;400;600&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: ${CARD_WIDTH}px;
      height: ${CARD_HEIGHT}px;
      overflow: hidden;
      font-family: 'Source Sans Pro', sans-serif;
    }
    .card {
      width: 100%;
      height: 100%;
      background: #0a0a0a;
      display: flex;
      flex-direction: column;
      /* NO border-radius for print */
      overflow: hidden;
    }
    .artwork {
      height: ${card.category === 'mode_cards' ? Math.round(600 * scale) : CARD_WIDTH}px;
      overflow: hidden;
      background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%);
      position: relative;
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
      position: relative;
    }
    .placeholder-icon {
      font-size: ${Math.round(200 * scale)}px;
      color: ${cardColor};
      opacity: 0.15;
    }
    .color-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: ${Math.round(8 * scale)}px;
      background: ${cardColor};
    }
    .text-panel {
      padding: ${Math.round(28 * scale)}px ${Math.round(54 * scale)}px ${Math.round(16 * scale)}px;
      background: ${style.bg};
      border-top: ${Math.round(4 * scale)}px solid ${cardColor};
    }
    .category {
      font-size: ${Math.round(20 * scale)}px;
      font-weight: 600;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      margin-bottom: ${Math.round(8 * scale)}px;
      color: ${cardColor};
    }
    .title {
      font-family: 'Playfair Display', serif;
      font-size: ${Math.round(48 * scale)}px;
      font-weight: 600;
      color: #fff;
      line-height: 1.1;
    }
    .subtitle {
      font-size: ${Math.round(26 * scale)}px;
      font-style: italic;
      color: rgba(255,255,255,0.6);
      margin-top: ${Math.round(8 * scale)}px;
      font-weight: 300;
    }
    .content {
      padding: ${Math.round(20 * scale)}px ${Math.round(54 * scale)}px ${Math.round(54 * scale)}px;
      background: ${style.bg};
      flex: 1;
      overflow: hidden;
    }
    .description {
      font-size: ${Math.round(28 * scale)}px;
      line-height: 1.35;
      color: rgba(255,255,255,0.9);
      margin-bottom: ${Math.round(14 * scale)}px;
    }
    .signs {
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin-top: ${Math.round(10 * scale)}px;
    }
    .signs-label {
      font-size: ${Math.round(18 * scale)}px;
      font-weight: 600;
      color: rgba(255,255,255,0.6);
      margin-bottom: ${Math.round(6 * scale)}px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .sign-item {
      font-size: ${Math.round(20 * scale)}px;
      color: rgba(255,255,255,0.85);
      line-height: 1.3;
    }
    .antidote {
      margin-top: ${Math.round(10 * scale)}px;
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
      font-size: ${Math.round(22 * scale)}px;
      color: ${lightColor};
    }
    .example {
      font-size: ${Math.round(24 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .remedy {
      font-size: ${Math.round(24 * scale)}px;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
    }
    .format {
      font-size: ${Math.round(24 * scale)}px;
      font-family: 'Source Sans Pro', sans-serif;
      color: ${lightColor};
      padding: ${Math.round(12 * scale)}px ${Math.round(16 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
      font-weight: 600;
    }
    .question {
      font-size: ${Math.round(25 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
      margin-top: ${Math.round(10 * scale)}px;
    }
    .threatened {
      font-size: ${Math.round(24 * scale)}px;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .helps {
      font-size: ${Math.round(24 * scale)}px;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
    }
    .examples {
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .example-item {
      font-size: ${Math.round(23 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      margin-bottom: ${Math.round(5 * scale)}px;
    }
    .questions {
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .question-item {
      font-size: ${Math.round(23 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      margin-bottom: ${Math.round(5 * scale)}px;
    }
    .practice {
      font-size: ${Math.round(24 * scale)}px;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .protocol {
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin: ${Math.round(10 * scale)}px 0;
    }
    .protocol-item {
      font-size: ${Math.round(22 * scale)}px;
      color: ${lightColor};
      margin-bottom: ${Math.round(4 * scale)}px;
    }
    .insight {
      font-size: ${Math.round(23 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-left: ${Math.round(3 * scale)}px solid ${cardColor};
      margin-top: ${Math.round(10 * scale)}px;
    }
    .prompts {
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      margin-top: ${Math.round(10 * scale)}px;
    }
    .prompts-label {
      font-size: ${Math.round(18 * scale)}px;
      font-weight: 600;
      color: ${cardColor};
      margin-bottom: ${Math.round(6 * scale)}px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .prompt-item {
      font-size: ${Math.round(23 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      margin-bottom: ${Math.round(5 * scale)}px;
      line-height: 1.3;
    }
    /* Mode card specific styles */
    .mode-card .description {
      font-size: ${Math.round(30 * scale)}px;
      margin-bottom: ${Math.round(12 * scale)}px;
    }
    .how-to-play {
      background: rgba(255,255,255,0.08);
      border-radius: ${Math.round(10 * scale)}px;
      padding: ${Math.round(14 * scale)}px ${Math.round(18 * scale)}px;
      margin-bottom: ${Math.round(12 * scale)}px;
    }
    .how-to-label {
      font-size: ${Math.round(18 * scale)}px;
      font-weight: 700;
      color: ${cardColor};
      text-transform: uppercase;
      letter-spacing: 0.15em;
      margin-bottom: ${Math.round(10 * scale)}px;
    }
    .step-item {
      font-size: ${Math.round(24 * scale)}px;
      color: rgba(255,255,255,0.9);
      line-height: 1.35;
      margin-bottom: ${Math.round(8 * scale)}px;
      display: flex;
      align-items: flex-start;
      gap: ${Math.round(10 * scale)}px;
    }
    .step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: ${Math.round(26 * scale)}px;
      height: ${Math.round(26 * scale)}px;
      background: ${cardColor};
      color: #000;
      font-size: ${Math.round(16 * scale)}px;
      font-weight: 700;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: ${Math.round(2 * scale)}px;
    }
    .try-saying {
      background: rgba(255,255,255,0.06);
      border-radius: ${Math.round(8 * scale)}px;
      padding: ${Math.round(10 * scale)}px ${Math.round(14 * scale)}px;
      margin-bottom: ${Math.round(10 * scale)}px;
    }
    .try-item {
      font-size: ${Math.round(22 * scale)}px;
      font-style: italic;
      color: ${lightColor};
      line-height: 1.3;
    }
    .mode-card .insight {
      font-size: ${Math.round(24 * scale)}px;
    }
  </style>
</head>
<body>
  <div class="card${card.category === 'mode_cards' ? ' mode-card' : ''}">
    <div class="artwork">
      ${hasImage
        ? `<img src="${imageDataUrl}" alt="${card.name}">`
        : `<div class="artwork-placeholder">
             <div class="placeholder-icon">${getCategoryIcon(card.category)}</div>
           </div>`
      }
      <div class="color-bar"></div>
    </div>
    <div class="text-panel">
      <div class="category">${style.name}</div>
      <div class="title">${card.name}</div>
      ${card.subtitle ? `<div class="subtitle">${card.subtitle}</div>` : ''}
    </div>
    <div class="content">
      ${contentHTML}
    </div>
  </div>
</body>
</html>`;
}

function getCategoryIcon(category) {
  const icons = {
    life_domains: '&#9673;',
    four_horsemen: '&#9876;',
    antipatterns: '&#9888;',
    positive_patterns: '&#10004;',
    fundamental_needs: '&#9829;',
    mode_cards: '&#9733;'
  };
  return icons[category] || '&#9679;';
}

// Category back colors
const categoryBackColors = {
  life_domains: { bg: '#1e3a5f', accent: '#93c5fd' },
  four_horsemen: { bg: '#4a1515', accent: '#fca5a5' },
  antipatterns: { bg: '#4a2c1a', accent: '#fdba74' },
  positive_patterns: { bg: '#1a4a2e', accent: '#86efac' },
  fundamental_needs: { bg: '#3d1a4a', accent: '#d8b4fe' },
  mode_cards: { bg: '#4a3d1a', accent: '#fde047' }
};

function generateCardBackHTML(category = null) {
  const colors = category ? categoryBackColors[category] : { bg: '#1a2a3a', accent: '#86efac' };
  const bgColor = colors.bg;
  const accentColor = colors.accent;
  const categoryName = category ? categoryStyles[category]?.name || '' : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Source+Sans+Pro:wght@300;400;600&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: ${CARD_WIDTH}px;
      height: ${CARD_HEIGHT}px;
      font-family: 'Playfair Display', serif;
      overflow: hidden;
    }
    .card-back {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: linear-gradient(160deg, ${adjustColor(bgColor, 15)} 0%, ${bgColor} 40%, ${adjustColor(bgColor, -25)} 100%);
      position: relative;
    }
    .outer-frame {
      position: absolute;
      top: ${Math.round(30 * scale)}px;
      left: ${Math.round(30 * scale)}px;
      right: ${Math.round(30 * scale)}px;
      bottom: ${Math.round(30 * scale)}px;
      border: ${Math.round(2 * scale)}px solid ${accentColor}40;
      border-radius: ${Math.round(20 * scale)}px;
    }
    .inner-frame {
      position: absolute;
      top: ${Math.round(50 * scale)}px;
      left: ${Math.round(50 * scale)}px;
      right: ${Math.round(50 * scale)}px;
      bottom: ${Math.round(50 * scale)}px;
      border: ${Math.round(1 * scale)}px solid ${accentColor}25;
      border-radius: ${Math.round(12 * scale)}px;
    }
    .corner-accent {
      position: absolute;
      width: ${Math.round(60 * scale)}px;
      height: ${Math.round(60 * scale)}px;
      border-color: ${accentColor};
      border-style: solid;
      border-width: 0;
    }
    .corner-tl { top: ${Math.round(70 * scale)}px; left: ${Math.round(70 * scale)}px; border-top-width: ${Math.round(3 * scale)}px; border-left-width: ${Math.round(3 * scale)}px; border-top-left-radius: ${Math.round(8 * scale)}px; }
    .corner-tr { top: ${Math.round(70 * scale)}px; right: ${Math.round(70 * scale)}px; border-top-width: ${Math.round(3 * scale)}px; border-right-width: ${Math.round(3 * scale)}px; border-top-right-radius: ${Math.round(8 * scale)}px; }
    .corner-bl { bottom: ${Math.round(70 * scale)}px; left: ${Math.round(70 * scale)}px; border-bottom-width: ${Math.round(3 * scale)}px; border-left-width: ${Math.round(3 * scale)}px; border-bottom-left-radius: ${Math.round(8 * scale)}px; }
    .corner-br { bottom: ${Math.round(70 * scale)}px; right: ${Math.round(70 * scale)}px; border-bottom-width: ${Math.round(3 * scale)}px; border-right-width: ${Math.round(3 * scale)}px; border-bottom-right-radius: ${Math.round(8 * scale)}px; }
    .content {
      position: relative;
      z-index: 1;
      text-align: center;
      padding: ${Math.round(40 * scale)}px;
    }
    .logo-mark {
      width: ${Math.round(80 * scale)}px;
      height: ${Math.round(80 * scale)}px;
      margin: 0 auto ${Math.round(40 * scale)}px;
      border: ${Math.round(3 * scale)}px solid ${accentColor};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${accentColor}15;
    }
    .logo-inner {
      width: ${Math.round(50 * scale)}px;
      height: ${Math.round(50 * scale)}px;
      border: ${Math.round(2 * scale)}px solid ${accentColor};
      border-radius: 50%;
      background: ${accentColor}25;
    }
    .title {
      font-size: ${Math.round(68 * scale)}px;
      font-weight: 600;
      color: #fff;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      line-height: 1.1;
      text-shadow: 0 ${Math.round(2 * scale)}px ${Math.round(20 * scale)}px rgba(0,0,0,0.3);
    }
    .subtitle {
      font-size: ${Math.round(68 * scale)}px;
      font-weight: 400;
      color: ${accentColor};
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-style: italic;
      margin-top: ${Math.round(5 * scale)}px;
      text-shadow: 0 ${Math.round(2 * scale)}px ${Math.round(15 * scale)}px rgba(0,0,0,0.2);
    }
    .divider {
      display: flex;
      align-items: center;
      justify-content: center;
      margin: ${Math.round(45 * scale)}px auto;
      gap: ${Math.round(20 * scale)}px;
    }
    .divider-line {
      width: ${Math.round(80 * scale)}px;
      height: ${Math.round(1 * scale)}px;
      background: linear-gradient(90deg, transparent, ${accentColor}80, transparent);
    }
    .divider-dot {
      width: ${Math.round(8 * scale)}px;
      height: ${Math.round(8 * scale)}px;
      background: ${accentColor};
      border-radius: 50%;
    }
    .category-label {
      font-family: 'Source Sans Pro', sans-serif;
      font-size: ${Math.round(22 * scale)}px;
      font-weight: 600;
      color: ${accentColor};
      letter-spacing: 0.25em;
      text-transform: uppercase;
      margin-bottom: ${Math.round(15 * scale)}px;
    }
    .tagline {
      font-size: ${Math.round(22 * scale)}px;
      color: rgba(255,255,255,0.5);
      font-style: italic;
      letter-spacing: 0.04em;
    }
  </style>
</head>
<body>
  <div class="card-back">
    <div class="outer-frame"></div>
    <div class="inner-frame"></div>
    <div class="corner-accent corner-tl"></div>
    <div class="corner-accent corner-tr"></div>
    <div class="corner-accent corner-bl"></div>
    <div class="corner-accent corner-br"></div>
    <div class="content">
      <div class="logo-mark"><div class="logo-inner"></div></div>
      <div class="title">Reframing</div>
      <div class="subtitle">Relationships</div>
      <div class="divider">
        <div class="divider-line"></div>
        <div class="divider-dot"></div>
        <div class="divider-line"></div>
      </div>
      ${categoryName ? `<div class="category-label">${categoryName}</div>` : ''}
      <div class="tagline">A card game for couples</div>
    </div>
  </div>
</body>
</html>`;
}

// Helper to darken a hex color
function adjustColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount));
  const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount));
  return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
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
  console.log('The Counterfactual Deck - Print-Ready Renderer');
  console.log('='.repeat(50));
  console.log(`Output size: ${CARD_WIDTH}x${CARD_HEIGHT} pixels`);
  console.log(`At 300 DPI: ${Math.round(CARD_WIDTH / 300 * 25.4)}mm x ${Math.round(CARD_HEIGHT / 300 * 25.4)}mm`);
  console.log(`No rounded corners (printer will die-cut)\n`);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const cards = buildCardList();
  console.log(`Rendering ${cards.length} cards for print...\n`);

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

  // Render category-specific card backs
  console.log('\nRendering category card backs...');
  const categories = ['life_domains', 'four_horsemen', 'antipatterns', 'positive_patterns', 'fundamental_needs', 'mode_cards'];
  for (const cat of categories) {
    const backHtml = generateCardBackHTML(cat);
    const backPath = path.join(OUTPUT_DIR, `back-${cat.replace('_', '-')}.png`);
    await renderCard(browser, backHtml, backPath);
    console.log(`back-${cat.replace('_', '-')}.png`);
  }

  await browser.close();

  console.log('\n' + '='.repeat(50));
  console.log('PRINT SPECIFICATIONS:');
  console.log(`- File size: ${CARD_WIDTH}x${CARD_HEIGHT} pixels`);
  console.log(`- Resolution: 300 DPI`);
  console.log(`- Format: PNG (RGB)`);
  console.log(`- Corners: Square (printer will die-cut)`);
  console.log('\n' + '='.repeat(50));
  console.log(`Done! Rendered ${cards.length + 1} print-ready cards to:`);
  console.log(OUTPUT_DIR);
}

main().catch(console.error);
