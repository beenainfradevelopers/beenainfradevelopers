# Design system: quiet and factual

Goal: a buyer should feel the business is real and straightforward. Guided by Apple's Human Interface Guidelines. Replaces "The Tiled Floor".

- Colour (light / dark): background #ffffff / #000000, tint #f5f5f7 / #101012, text #1d1d1f / #f5f5f7, muted #606066 / #a1a1a6, brand blue #12467a / #8cc4ff (actions and links only). Green #0b6b33 is for WhatsApp only.
- Type: the system font stack with Devanagari fallbacks. Body 17px.
- Shape: pill buttons (44px minimum), 12px fields, 16 to 24px cards and photos. No shadows, patterns or entrance animation.
- Translucency: top bar and mobile action bar only.
- Content: real site photos and video lead. Never show sample, estimated or invented facts; sample prices, address and RERA stay hidden until `sampleData.isSample` is false.
