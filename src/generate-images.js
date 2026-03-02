#!/usr/bin/env node
/**
 * Generate AI artwork for The Counterfactual Deck using MuleRouter
 *
 * Uses Alibaba Wan2.6 text-to-image model via MuleRouter API
 *
 * Usage:
 *   MULEROUTER_API_KEY=sk-mr-xxx npm run generate
 *   MULEROUTER_API_KEY=sk-mr-xxx npm run generate -- --card=horseman-01
 *   MULEROUTER_API_KEY=sk-mr-xxx npm run generate -- --category=four_horsemen
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_KEY = process.env.MULEROUTER_API_KEY;
const API_BASE = 'https://api.mulerouter.ai/vendors/alibaba/v1/wan2.6-t2i/generation';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'artwork');

// Base style for all cards - warm, therapeutic, painterly
const BASE_STYLE = `Soft watercolor illustration, warm earth tones and muted pastels,
gentle brushstrokes, therapeutic and calming mood, abstract human figures or hands,
intimate domestic scenes, flowing organic shapes, no text, no words, no letters,
emotional and evocative, modern art therapy aesthetic, soft lighting, peaceful atmosphere.`;

// Category-specific style modifiers
const CATEGORY_STYLES = {
  life_domains: 'Two abstract figures in a home environment, warm amber and blue tones, sense of shared space and daily life,',
  four_horsemen: 'Dark stormy atmosphere, tension between two abstract figures, reds and blacks, sense of conflict and distance, dramatic shadows,',
  antipatterns: 'Disconnected figures, cool gray and orange tones, barriers between people, miscommunication visualized, tangled lines,',
  positive_patterns: 'Connected figures, warm greens and golds, flowing lines between people, sense of harmony and understanding, soft golden light,',
  fundamental_needs: 'Single figure with radiating energy, deep purples and warm highlights, internal landscape, sense of longing and fulfillment,',
  mode_cards: 'Two figures engaged in activity together, bright hopeful colors, sense of collaboration and growth,'
};

// Card-specific prompts
const CARD_PROMPTS = {
  // Life Domains
  'domain-01': 'Two hands exchanging coins and paper, warm amber light, domestic setting with bills and piggy bank, sense of partnership in finances',
  'domain-02': 'Two abstract figures in tender embrace, soft pink and warm tones, bedroom setting with soft fabrics, intimate connection and vulnerability',
  'domain-03': 'Two adults with small child figure between them, warm orange and yellow, toys scattered, sense of shared responsibility and love',
  'domain-04': 'Domestic scene with cleaning tools, two figures with mops and dishes, balanced composition, sense of shared labor and fairness',
  'domain-05': 'Multiple generations of abstract figures, family gathering scene, warm browns and golds, sense of belonging and boundaries',
  'domain-06': 'Briefcase and laptop meeting home and heart, two figures one stressed one supportive, blue and warm orange contrast',
  'domain-07': 'Silhouettes of two people seen from behind looking at warm glowing social gathering, friends as soft bokeh lights in distance, warm yellows and teals, sense of togetherness and community, no visible hands or faces',
  'domain-08': 'Running shoes, vegetables, sleeping figure, health and vitality symbols, greens and warm skin tones, sense of bodily care',
  'domain-09': 'Two figures looking at horizon together, map and compass symbols, hopeful blues and golds, sense of shared direction and dreams',
  'domain-10': 'Glowing phone screens between two figures, cool blue light versus warm candlelight, tension between digital and present',

  // Four Horsemen
  'horseman-01': 'Pointing finger and defensive posture, red harsh light on one figure casting shadow on other, words like daggers, criticism visualized',
  'horseman-02': 'One figure elevated looking down with sneer, eye-rolling gesture, toxic green miasma, contempt as poison dripping',
  'horseman-03': 'Figure behind shield deflecting arrows, crossed arms, walls building up, defensiveness as fortress',
  'horseman-04': 'Figure turned to stone, other figure reaching but blocked by wall, cold gray blue, emotional shutdown visualized',

  // Antipatterns
  'anti-01': 'Figure with thought bubbles showing wrong assumptions about partner, tangled lines of misunderstanding',
  'anti-02': 'Kitchen sink overflowing with past grievances, old wounds spilling out, too much at once',
  'anti-03': 'Ledger book between two figures, tallying marks, transactional feeling, scales unbalanced',
  'anti-04': 'Speech bubble with "yes" crossed out by "but", dismissal gesture, words negating each other',
  'anti-05': 'Triangle with third figure casting shadow, bringing others into couple conflict, alliance forming',
  'anti-06': 'Words "ALWAYS" and "NEVER" in storm clouds, exaggeration as weather system overwhelming figures',
  'anti-07': 'Smiling mask hiding storm underneath, indirect hostility, saying fine but showing anger',
  'anti-08': 'Tidal wave of words overwhelming smaller figure, flooding with intensity, no space to breathe',
  'anti-09': 'Large figure making small figure tiny, shrinking their concerns, minimizing gesture',
  'anti-10': 'Small issue becoming monster in shadow, catastrophizing as magnification, worst case looming',
  'anti-11': 'Scissors cutting off speech bubble mid-sentence, interruption visualized, not letting finish',
  'anti-12': 'Sword of Damocles, ultimatum hanging over relationship, threat as weapon',

  // Positive Patterns
  'pattern-01': 'Warm light spilling through softly opening door into dark room, gentle golden glow, sense of invitation and safety, doorway as threshold to conversation, no people visible just light and space',
  'pattern-02': 'Lush garden blooming between two abstract silhouettes, golden flowers and vines connecting them, appreciation visualized as growing plants, warm greens and golds, figures seen only as dark shapes, no hands or faces visible',
  'pattern-03': 'Figure holding piece of puzzle saying "my part", taking responsibility as puzzle completion',
  'pattern-04': 'Figure in calm meditation pose, waves settling, self-soothing as still water',
  'pattern-05': 'Bridge being built mid-conflict, repair attempt as golden thread reconnecting',
  'pattern-06': 'Large ear and small mouth, active listening visualized, truly hearing',
  'pattern-07': 'Glowing heart floating safely in warm golden light, soft protective aura surrounding it, validation as gentle embrace of light not hands, warm pinks and golds, ethereal and safe feeling',
  'pattern-08': 'Beautiful question marks transforming into beams of golden light, illuminating dark space, curiosity as lanterns in the darkness, magical and wondering mood, no people just symbolic light and questions',
  'pattern-09': 'Armor opening to reveal soft heart underneath, vulnerability as courage',
  'pattern-10': 'Scales balanced with both opinions weighted equally, accepting influence',
  'pattern-11': 'Pause button glowing between figures, agreed time-out, breathing room',
  'pattern-12': 'Dream clouds above figure being understood by partner, dreams within conflict',

  // Fundamental Needs
  'need-01': 'Bird leaving open cage but staying near, autonomy as freedom with connection',
  'need-02': 'Figure surrounded by beautiful objects, aesthetic nourishment, harmony in environment',
  'need-03': 'Cozy nest, soft blankets, ease and rest visualized, comfort as sanctuary',
  'need-04': 'Figure successfully completing task, mastery and skill, competence as achievement',
  'need-05': 'Figure among tribe, belonging to groups, community as circles of connection',
  'need-06': 'Vital figure with energy radiating, health and strength, fitness as life force',
  'need-07': 'Ripples spreading from figure into world, making difference, impact as influence',
  'need-08': 'Figure with compass of values, living ethically, morality as inner guide',
  'need-09': 'Figure on path toward meaningful horizon, purpose as direction and meaning',
  'need-10': 'Figure being seen and appreciated by others, recognition as being valued',
  'need-11': 'Two abstract silhouettes facing each other with glowing hearts connected by luminous golden thread, figures shown only as dark elegant shapes from shoulders up, deep connection visualized as light between them, warm reds and golds, intimate and tender, no hands visible',
  'need-12': 'Figure in safe shelter during storm outside, security as protection and stability',
  'need-13': 'Figure reaching for new experience, stimulation as novelty and challenge',

  // Mode Cards
  'mode-01': 'Two figures practicing conversation with coach, role-play visualization, rehearsal space',
  'mode-02': 'Figures diving deep underwater together, exploration of depths, going below surface',
  'mode-03': 'Figures drawing blueprint together, planning and agreement, creating structure',
  'mode-04': 'Figures exchanging hearts and flowers, appreciation ritual, building fondness'
};

async function createTask(prompt) {
  const fullPrompt = `${BASE_STYLE} ${prompt}`;

  const response = await fetch(API_BASE, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'MFTDeck/1.0.0',
    },
    body: JSON.stringify({
      prompt: fullPrompt,
      size: '1440*1440',
      n: 1,
      prompt_extend: false,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create task: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data?.task_info?.id || data?.id;
}

async function checkTask(taskId) {
  const response = await fetch(`${API_BASE}/${taskId}`, {
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'User-Agent': 'MFTDeck/1.0.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to check task: ${response.status}`);
  }

  const data = await response.json();
  const status = data?.task_info?.status || data?.status;
  const images = data?.task_info?.result?.images ||
                 data?.task_info?.images ||
                 data?.images ||
                 [];

  return { status, images };
}

async function waitForCompletion(taskId, maxAttempts = 60) {
  console.log(`  Waiting for task ${taskId}...`);

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, 5000)); // Poll every 5 seconds

    const { status, images } = await checkTask(taskId);

    if (status === 'completed' || status === 'COMPLETED' || status === 'succeeded') {
      if (images && images.length > 0) {
        return images[0];
      }
      throw new Error('Task completed but no images returned');
    }

    if (status === 'failed' || status === 'FAILED') {
      throw new Error('Task failed');
    }

    process.stdout.write('.');
  }

  throw new Error('Timeout waiting for image generation');
}

async function downloadImage(url, outputPath) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(outputPath, Buffer.from(buffer));
}

async function generateCard(cardId, prompt, categoryStyle) {
  const fullPrompt = `${categoryStyle} ${prompt}`;
  console.log(`\nGenerating: ${cardId}`);
  console.log(`  Prompt: ${fullPrompt.substring(0, 100)}...`);

  try {
    const taskId = await createTask(fullPrompt);
    console.log(`  Task ID: ${taskId}`);

    const imageUrl = await waitForCompletion(taskId);
    console.log(`\n  Image URL: ${imageUrl.substring(0, 50)}...`);

    const outputPath = path.join(OUTPUT_DIR, `${cardId}.png`);
    await downloadImage(imageUrl, outputPath);
    console.log(`  Saved: ${outputPath}`);

    return { cardId, status: 'success', path: outputPath };
  } catch (error) {
    console.error(`  Error: ${error.message}`);
    return { cardId, status: 'error', error: error.message };
  }
}

async function main() {
  if (!API_KEY) {
    console.error('Error: MULEROUTER_API_KEY environment variable is required');
    console.error('Usage: MULEROUTER_API_KEY=sk-mr-xxx npm run generate');
    process.exit(1);
  }

  // Parse command line arguments
  const args = process.argv.slice(2);
  let filterCard = null;
  let filterCategory = null;

  for (const arg of args) {
    if (arg.startsWith('--card=')) {
      filterCard = arg.replace('--card=', '');
    }
    if (arg.startsWith('--category=')) {
      filterCategory = arg.replace('--category=', '');
    }
  }

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log('The Counterfactual Deck - Image Generator');
  console.log('=========================================');
  console.log(`Using MuleRouter API (Wan2.6)`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  // Build card list
  const cards = [];
  for (const [cardId, prompt] of Object.entries(CARD_PROMPTS)) {
    // Determine category from card ID
    let category = 'unknown';
    if (cardId.startsWith('domain-')) category = 'life_domains';
    else if (cardId.startsWith('horseman-')) category = 'four_horsemen';
    else if (cardId.startsWith('anti-')) category = 'antipatterns';
    else if (cardId.startsWith('pattern-')) category = 'positive_patterns';
    else if (cardId.startsWith('need-')) category = 'fundamental_needs';
    else if (cardId.startsWith('mode-')) category = 'mode_cards';

    // Apply filters
    if (filterCard && cardId !== filterCard) continue;
    if (filterCategory && category !== filterCategory) continue;

    // Skip if already exists
    const outputPath = path.join(OUTPUT_DIR, `${cardId}.png`);
    if (fs.existsSync(outputPath)) {
      console.log(`Skipping ${cardId} (already exists)`);
      continue;
    }

    cards.push({
      id: cardId,
      prompt: prompt,
      categoryStyle: CATEGORY_STYLES[category] || ''
    });
  }

  if (cards.length === 0) {
    console.log('No cards to generate (all exist or filtered out)');
    return;
  }

  console.log(`Generating ${cards.length} cards...\n`);

  const results = [];
  for (const card of cards) {
    const result = await generateCard(card.id, card.prompt, card.categoryStyle);
    results.push(result);

    // Small delay between requests to be nice to the API
    await new Promise(r => setTimeout(r, 2000));
  }

  // Summary
  console.log('\n=========================================');
  console.log('Generation Complete!\n');

  const successful = results.filter(r => r.status === 'success');
  const failed = results.filter(r => r.status === 'error');

  console.log(`Success: ${successful.length}`);
  console.log(`Failed: ${failed.length}`);

  if (failed.length > 0) {
    console.log('\nFailed cards:');
    for (const f of failed) {
      console.log(`  - ${f.cardId}: ${f.error}`);
    }
  }

  // Save results log
  const logPath = path.join(OUTPUT_DIR, 'generation-log.json');
  fs.writeFileSync(logPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    results
  }, null, 2));
  console.log(`\nLog saved to: ${logPath}`);
}

main().catch(console.error);
