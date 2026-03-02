# The Counterfactual Deck

A two-player card game for couples and families to explore potential conflicts safely through counterfactual scenarios. Based on evidence-based marriage and family therapy approaches.

## Overview

**63 cards** organized into 6 categories:

| Category | Cards | Purpose |
|----------|-------|---------|
| **Life Domains** | 10 | Areas of life where conflict commonly arises |
| **Four Horsemen** | 4 | Gottman's destructive communication patterns |
| **Antipatterns** | 12 | Common unhelpful communication habits |
| **Positive Patterns** | 12 | Healthy communication techniques |
| **Fundamental Needs** | 13 | Desmet's core psychological needs |
| **Mode Cards** | 4 | How to use the cards (Practice, Explore, Plan, Appreciate) |

## The Core Game: The Counterfactual

**Players:** 2

**Setup:** Separate cards into their category decks.

**Draw Phase:**
1. Draw 1 **Life Domain** card (the territory)
2. Draw 1 **Four Horsemen** or **Antipattern** card (the trap)
3. Draw 1 **Fundamental Need** card (what's at stake)
4. Draw 1 **Positive Pattern** card (the repair)

**The Script:**
> "Imagine we were in conflict about [DOMAIN]. If I fell into [ANTIPATTERN], it might be because my need for [NEED] felt threatened. Can you help me meet that need using [POSITIVE PATTERN]?"

**Response:** Partner uses the Positive Pattern card to respond.

**Mode Cards:** Draw a mode card to determine whether you Practice (role-play), Explore (go deep), Plan (make agreements), or Appreciate (build fondness).

## Other Spreads

### After the Storm (3 cards)
Process a recent conflict.
- What pattern showed up?
- What need felt threatened?
- What could we try next time?

### Know Me (2 cards)
Deepen understanding.
- A need that's important to me
- Where it shows up in our life

### The Horseman Check (1 card)
Quick daily check - did this pattern show up recently?

## Sources

- **Gottman Method** - Four Horsemen, antidotes, repair attempts
- **Emotionally Focused Therapy (EFT)** - Attachment, emotional bonds
- **Desmet & Fokkinga (2020)** - 13 Fundamental Psychological Needs
- **Bowen Family Systems Theory** - Differentiation, patterns

## Getting Started

```bash
cd mft-deck

# Install dependencies
npm install

# Render cards (without artwork - will show placeholders)
npm run render

# Generate AI artwork using MuleRouter (Wan2.6 model)
MULEROUTER_API_KEY=sk-mr-xxx npm run generate

# Generate specific card or category
MULEROUTER_API_KEY=sk-mr-xxx npm run generate -- --card=horseman-01
MULEROUTER_API_KEY=sk-mr-xxx npm run generate -- --category=four_horsemen

# Re-render with artwork
npm run render

# Render print-ready cards (1050x1750px, square corners)
npm run render:print
```

## File Structure

```
mft-deck/
├── src/
│   ├── cards.json              # 63 card definitions
│   ├── render-cards.js         # Web card renderer (900x1500px)
│   ├── render-print-cards.js   # Print card renderer (1050x1750px)
│   └── generate-images.js      # MuleRouter artwork generator
├── assets/
│   ├── artwork/                # AI-generated artwork (1440x1440)
│   ├── cards-final/            # Rendered web cards
│   └── cards-print/            # Print-ready cards + card back
├── package.json
└── README.md
```

## Image Generation

Uses **MuleRouter API** with **Alibaba Wan2.6** text-to-image model.

**Style:** Soft watercolor illustrations with warm earth tones, therapeutic mood, abstract human figures.

Each category has a distinct color palette:
- **Life Domains** - Blue/amber (domestic scenes)
- **Four Horsemen** - Red/black (conflict, tension)
- **Antipatterns** - Orange/gray (disconnection)
- **Positive Patterns** - Green/gold (harmony)
- **Fundamental Needs** - Purple (internal landscape)
- **Mode Cards** - Bright/hopeful (collaboration)

Prompts are designed to visualize relationship dynamics metaphorically without being literal.
