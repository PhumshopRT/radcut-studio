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

## Safe Zones
- **9:16 (1080x1920):**
  - Top Sticky Projection Tag: `x: 52, y: 64`
  - Top-Right Reference Polaroid: `x: 560, y: 64, w: 468` (never overlaps center hands)
  - Tech Spec Card (when active): top-right or lower-mid-left above subtitles (`y: 1120..1460`)
  - Key Point / Caution Stamp: centered strip at `y: 1470`
  - Editorial Subtitles: `y: 1580..1790` (bottom safe margin 130px)
- **16:9 (1920x1080):**
  - Top-Left Sticky Projection Tag: `x: 56, y: 48`
  - Right-Side Reference Polaroid / Tech Spec Card: `x: 1380, y: 56, w: 480`
  - Key Point / Caution Stamp: `x: 56, y: 780`
  - Editorial Subtitles: centered at `y: 890..1020`
