# Design system: property listing site

Goal: look and work like a property website buyers already know: find a property, see it, estimate the EMI, enquire. Replaces "quiet and factual". Source of truth: `app/globals.css`.

## Tokens
- Colour (light only): navy #0b2545 (hero, bands, headings), navy-2 #143761 (hover), gold #f2b134 (main action, offer band, accents), gold-2 #ffc247, ink #142033, muted #56627a, line #dde3ec, grey #f3f5f9. On navy, secondary text is #c5d0e2. Green #0b6b33 is for WhatsApp only. Red #b3261e for errors. Gold is never text on white.
- Type: Poppins, self-hosted, Latin and Devanagari, 400 to 700. Body 16px / 1.65. Devanagari headings use line-height 1.4.
- Shape: 8px buttons and fields (48px high), 12px cards, photos and panels. Shadow only on the finder and floating buttons.
- Width: 1180px. Sections 72px apart (48px on phones).

## Page order
Header (language switch, call; section row below 1280px), navy hero with offer and finder, filterable property cards, gold offer band, EMI calculator, videos and photos, construction steps, reasons and buyer checklist, offices, enquiry form, questions, footer. Floating WhatsApp always; floating Call at 900px and below.

## Components
- Finder and "Ask price" preselect the form type, which the form then names at its top.
- Property with a photo: large card. Without: compact card with a line drawing and "Photos on request".
- Filters are radio buttons filtered by CSS. No inline styles or handlers (strict CSP).

## Content rules
Real site photos and video only. No invented prices, reviews, statistics or RERA number; sample values stay hidden while `sampleData.isSample` is true. The EMI figure is labelled an estimate, and 9% is only the slider's starting value.
