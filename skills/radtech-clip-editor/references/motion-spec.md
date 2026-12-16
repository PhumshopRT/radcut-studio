# RadCut Tactile Editorial Motion Specification

## Color Tokens (Warm Craft Paper)
| Role | Hex / RGBA | Ink | Notes |
|---|---|---|---|
| Paper Cream Card | `#F5F0E6` | `#1E1915` | 1.5px `#D6CBB7` border, drop shadow `rgba(18, 13, 9, 0.34)` |
| Sticky Note Yellow | `#F3D772` | `#1C1712` | Projection title, section tags, keyword highlight |
| Terracotta Stamp | `#C94A38` | `#FFF9F2` | CR Target badge, reticle ring, caution callout |
| Sage Green Stamp | `#C5DFB4` | `#182914` | Positioning verification / key point callout |
| Espresso Strip | `rgba(28, 23, 19, 0.92)` | `#F7F3EA` | Subtitle bar & End Cheat Sheet overlay |
| Walnut Desk | `#2E241C` -> `#17120E` | `#F5F0E6` | Radial backdrop for Intro & End Cheat Sheet |

## Easing Functions
- `expoOut(t)`: `t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)`
- `springOut(t)`: `c1 = 1.55; c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)`
- `easeOutCubic(t)`: `1 - Math.pow(1 - t, 3)`

## Zero-Occlusion Safe Zones (Protected Positioning Area)
- **9:16 (1080x1920) — Protected Center Zone: `y: 26%..70%` (`500..1344`):**
  - Top Sticky Projection Tag: `x: 42, y: 38, h: 78` (stays inside top 7%)
  - Top-Right Reference Polaroid: `w: 410 (38%), x: 628, y: 38, h: <= 440` (bottom edge `<= 478`, strictly `< 25%`!)
  - Tech Spec Card:
    - Alone -> Top-Right `w: 496 (46%), y: 38, h: ~325` (`<= 19%`)
    - Co-occurring with Polaroid -> Bottom Ribbon `x: 44, y: 1460, w: 992, h: 112` (strictly `> 75%`, above subtitles!)
  - Key Point / Caution Stamp: `y: 1410..1530` (strictly `> 73%`, above subtitles)
  - Editorial Subtitles: `y: 1580..1805` (bottom safe margin 115px)
- **16:9 (1920x1080) — Protected Center Zone: `x: 26%..72%` (`500..1380`):**
  - Top-Left Sticky Projection Tag: `x: 40, y: 38, w: <= 480 (25%)`
  - Right-Side Reference Polaroid / Tech Spec Card: `w: 460 (24%), x: 1420` (strictly `>= 74%`!)
  - Key Point / Caution Stamp: Bottom-Left `x: 40, y: 820, w: 480 (25%)` (strictly `<= 27%`)
  - Editorial Subtitles: centered bottom `y: 900..1022`
