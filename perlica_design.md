# PERLICA Color Palette & UI Design Tokens

The official visual guide for the PERLICA web app, an AI finance agent for MSMEs.

**Theme: Pixel Market.** A clean, light fintech interface in blue, with pixel art where the brand can speak: a small market stall beside rising bars. Financial data stays crisp and plain.

**The one rule:** pixels decorate, they never carry data.

---

## 1. Core and brand colors

Sampled from the reference screenshot: bright sky blues on white, with near-black ink.

| Role | Name | Hex | Use |
| :--- | :--- | :--- | :--- |
| Brand | Pixel Blue | `#0099FF` | Logo, pixel art, chart accent, active indicator |
| Brand mid | Pixel Sky | `#57C1FF` | Middle art layer, loader |
| Brand light | Pixel Mist | `#BCE6FF` | Distant art layer, dithering, soft borders |
| Soft surface | Haze | `#F2FAFF` | Selected rows, active badges, empty states |
| Canvas and surface | White | `#FFFFFF` | Page background and cards |
| Action | Ink | `#0B0D10` | Primary buttons, with white text |
| Action hover | Ink Soft | `#292A2D` | Button hover |
| Link | Deep Sky | `#006BB8` | Links and blue text |
| Border | Line | `#ECEDEE` | Card edges and dividers |

## 2. Using the bright blue

`#0099FF` on white has a contrast of only 3:1. Use it for shapes and icons, not small text. For blue text use `#006BB8` (5.5:1). On a bright blue fill, use ink text (6.5:1).

## 3. Text colors

| Role | Hex | Use |
| :--- | :--- | :--- |
| Primary | `#0B0D10` | Titles, money, key labels |
| Secondary | `#616A76` | Descriptions, timestamps, placeholders |

## 4. Semantic colors

Always pair color with an icon or a word, so status never depends on color alone.

| Meaning | Text and icon | Background | Border | Use |
| :--- | :--- | :--- | :--- | :--- |
| Growth, income, executed | `#047857` `emerald-700` | `emerald-50` | `emerald-200` | Upward trend, valid rows, completed actions |
| Downturn, expense, error | `#BE123C` `rose-700` | `rose-50` | `rose-200` | Downward trend, costs, anomalies, rejections |
| Waiting, ambiguous | `#B45309` `amber-700` | `amber-50` | `amber-200` | `WAITING_APPROVAL`, rows needing confirmation |
| AI processing | `#006BB8` | `#F2FAFF` | `#BCE6FF` | Agent running, self-healing, analysis |

## 5. Glass-Box trace panel

| Element | Hex | Use |
| :--- | :--- | :--- |
| Background | `#0B1120` | Panel background |
| Border | `#1E293B` | Panel edge |
| Text | `#E2E8F0` | General logs |
| Agent and tool | `#38BDF8` | `[Data Engineer]`, tool calls |
| Success | `#34D399` | Validation passed, data healed |
| Waiting | `#FBBF24` | Paused for human approval |
| Error | `#FB7185` | Failed step |

## 6. Charts (Recharts)

| Series | Hex | Line |
| :--- | :--- | :--- |
| Income | `#0099FF` | Solid |
| Expense | `#E11D48` | Solid |
| Net profit | `#0F766E` | Solid, thicker |
| What-if | `#6366F1` | Dashed, `strokeDasharray="5 5"` |

Keep charts smooth and standard. No pixel styling on data.

## 7. Typography

| Role | Font | Why |
| :--- | :--- | :--- |
| Headlines and interface | Plus Jakarta Sans | Clear and modern, with Indonesian roots |
| Money and tables | Plus Jakarta Sans, `tabular-nums` | Digits line up in columns |
| Trace panel and IDs | IBM Plex Mono | Easy to tell similar characters apart |
| Logo only | Pixelify Sans | Ties the wordmark to the pixel art |

Weights: 400 for body, 600 for labels and buttons, 700 for headlines and key amounts. Body text is 16px, tables 14px. Right-align amounts.

```ts
// app/layout.tsx
import { Plus_Jakarta_Sans, IBM_Plex_Mono, Pixelify_Sans } from "next/font/google";

export const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
export const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });
export const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
```

Add all three `.variable` classes to the `<html>` element.

## 8. Where the pixel theme goes

| Screen or element | Pixel level |
| :--- | :--- |
| Landing and login | Full: market skyline, pixel headline |
| Empty states | One small stall illustration and one clear action |
| Loading and agent running | Stepping pixel blocks |
| Primary buttons and KPI cards | Optional notched pixel border |
| Tables, ledger, approval inbox, charts | None |

## 9. CSS (`globals.css`)

```css
:root {
  --bg-canvas: #FFFFFF;
  --bg-surface: #FFFFFF;
  --border-subtle: #ECEDEE;

  --color-primary: #0B0D10;
  --color-primary-hover: #292A2D;
  --color-primary-soft: #F2FAFF;
  --color-link: #006BB8;

  --text-primary: #0B0D10;
  --text-secondary: #616A76;
  --text-muted: #616A76;

  --color-growth: #047857;
  --color-downturn: #BE123C;
  --color-warning-hitl: #B45309;

  --pixel-blue: #0099FF;
  --pixel-sky: #57C1FF;
  --pixel-mist: #BCE6FF;
  --pixel-haze: #F2FAFF;
  --pixel: 4px;

  --terminal-bg: #0B1120;
  --terminal-border: #1E293B;
  --terminal-accent: #38BDF8;
}

/* Checkerboard dithering, for backgrounds and section edges */
.pixel-dither {
  background-image: repeating-conic-gradient(var(--pixel-mist) 0 25%, transparent 0 50%);
  background-size: 8px 8px;
}

/* Notched pixel border; keeps focus outlines visible */
.pixel-frame {
  border-radius: 0;
  box-shadow:
    0 calc(-1 * var(--pixel)) 0 0 var(--color-primary),
    0 var(--pixel) 0 0 var(--color-primary),
    calc(-1 * var(--pixel)) 0 0 0 var(--color-primary),
    var(--pixel) 0 0 0 var(--color-primary);
}

/* Stepping blocks: <span class="pixel-loader" role="status" aria-label="Agent running"></span> */
.pixel-loader {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 24px;
  background: var(--pixel-blue);
  animation: pixel-step 0.9s steps(1) infinite;
}
@keyframes pixel-step {
  0%   { box-shadow: 12px 0 var(--pixel-mist), 24px 0 var(--pixel-mist); }
  33%  { box-shadow: 12px 0 var(--pixel-blue), 24px 0 var(--pixel-mist); }
  66%  { box-shadow: 12px 0 var(--pixel-blue), 24px 0 var(--pixel-blue); }
}
@media (prefers-reduced-motion: reduce) {
  .pixel-loader { animation: none; box-shadow: 12px 0 var(--pixel-sky), 24px 0 var(--pixel-mist); }
}

/* Skyline strip for hero and login */
.pixel-skyline {
  height: 240px;
  background: url("/pixel-skyline.svg") repeat-x bottom center / auto 100%;
  image-rendering: pixelated;
}
```

## 10. Skyline artwork (`public/pixel-skyline.svg`)

One repeatable tile: market stalls, rising bars and far shophouses.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 72" shape-rendering="crispEdges"><rect x="9" y="2" width="1" height="9" fill="#BCE6FF"/><rect x="31" y="8" width="1" height="13" fill="#57C1FF"/><rect x="52" y="0" width="1" height="7" fill="#BCE6FF"/><rect x="77" y="5" width="1" height="11" fill="#BCE6FF"/><rect x="101" y="1" width="1" height="14" fill="#57C1FF"/><rect x="126" y="9" width="1" height="8" fill="#BCE6FF"/><rect x="149" y="3" width="1" height="12" fill="#BCE6FF"/><rect x="174" y="0" width="1" height="9" fill="#57C1FF"/><rect x="187" y="14" width="1" height="8" fill="#BCE6FF"/><defs><pattern id="d" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#BCE6FF"/><rect x="1" y="1" width="1" height="1" fill="#BCE6FF"/></pattern></defs><rect x="0" y="32" width="192" height="4" fill="url(#d)"/><rect x="0" y="36" width="192" height="36" fill="#BCE6FF"/><rect x="4" y="30" width="14" height="4" fill="url(#d)"/><rect x="6" y="27" width="10" height="3" fill="url(#d)"/><rect x="4" y="34" width="14" height="30" fill="url(#d)"/><rect x="38" y="26" width="12" height="4" fill="url(#d)"/><rect x="40" y="23" width="8" height="3" fill="url(#d)"/><rect x="38" y="30" width="12" height="30" fill="url(#d)"/><rect x="70" y="31" width="16" height="4" fill="url(#d)"/><rect x="72" y="28" width="12" height="3" fill="url(#d)"/><rect x="70" y="35" width="16" height="30" fill="url(#d)"/><rect x="112" y="24" width="13" height="4" fill="url(#d)"/><rect x="114" y="21" width="9" height="3" fill="url(#d)"/><rect x="112" y="28" width="13" height="30" fill="url(#d)"/><rect x="140" y="29" width="15" height="4" fill="url(#d)"/><rect x="142" y="26" width="11" height="3" fill="url(#d)"/><rect x="140" y="33" width="15" height="30" fill="url(#d)"/><rect x="172" y="27" width="12" height="4" fill="url(#d)"/><rect x="174" y="24" width="8" height="3" fill="url(#d)"/><rect x="172" y="31" width="12" height="30" fill="url(#d)"/><rect x="6" y="56" width="7" height="16" fill="#57C1FF"/><rect x="6" y="56" width="7" height="2" fill="#0099FF"/><rect x="16" y="50" width="7" height="22" fill="#57C1FF"/><rect x="16" y="50" width="7" height="2" fill="#0099FF"/><rect x="26" y="44" width="7" height="28" fill="#57C1FF"/><rect x="26" y="44" width="7" height="2" fill="#0099FF"/><rect x="158" y="50" width="7" height="22" fill="#57C1FF"/><rect x="158" y="50" width="7" height="2" fill="#0099FF"/><rect x="168" y="45" width="7" height="27" fill="#57C1FF"/><rect x="168" y="45" width="7" height="2" fill="#0099FF"/><rect x="178" y="40" width="7" height="32" fill="#57C1FF"/><rect x="178" y="40" width="7" height="2" fill="#0099FF"/><rect x="44" y="42" width="20" height="2" fill="#0099FF"/><rect x="42" y="44" width="24" height="2" fill="#0099FF"/><rect x="40" y="46" width="28" height="4" fill="#0099FF"/><rect x="40" y="50" width="2" height="2" fill="#0099FF"/><rect x="44" y="50" width="2" height="2" fill="#0099FF"/><rect x="48" y="50" width="2" height="2" fill="#0099FF"/><rect x="52" y="50" width="2" height="2" fill="#0099FF"/><rect x="56" y="50" width="2" height="2" fill="#0099FF"/><rect x="60" y="50" width="2" height="2" fill="#0099FF"/><rect x="64" y="50" width="2" height="2" fill="#0099FF"/><rect x="42" y="50" width="2" height="22" fill="#57C1FF"/><rect x="64" y="50" width="2" height="22" fill="#57C1FF"/><rect x="44" y="52" width="20" height="9" fill="#FFFFFF"/><rect x="44" y="61" width="20" height="11" fill="#57C1FF"/><rect x="47" y="57" width="4" height="4" fill="#0099FF"/><rect x="56" y="55" width="5" height="6" fill="#57C1FF"/><rect x="44" y="61" width="20" height="1" fill="#BCE6FF"/><rect x="126" y="45" width="18" height="2" fill="#0099FF"/><rect x="124" y="47" width="22" height="2" fill="#0099FF"/><rect x="122" y="49" width="26" height="4" fill="#0099FF"/><rect x="122" y="53" width="2" height="2" fill="#0099FF"/><rect x="126" y="53" width="2" height="2" fill="#0099FF"/><rect x="130" y="53" width="2" height="2" fill="#0099FF"/><rect x="134" y="53" width="2" height="2" fill="#0099FF"/><rect x="138" y="53" width="2" height="2" fill="#0099FF"/><rect x="142" y="53" width="2" height="2" fill="#0099FF"/><rect x="146" y="53" width="2" height="2" fill="#0099FF"/><rect x="124" y="53" width="2" height="19" fill="#57C1FF"/><rect x="144" y="53" width="2" height="19" fill="#57C1FF"/><rect x="126" y="55" width="18" height="9" fill="#FFFFFF"/><rect x="126" y="64" width="18" height="8" fill="#57C1FF"/><rect x="129" y="60" width="4" height="4" fill="#0099FF"/><rect x="136" y="58" width="5" height="6" fill="#57C1FF"/><rect x="126" y="64" width="18" height="1" fill="#BCE6FF"/><rect x="95" y="20" width="1" height="12" fill="#0099FF"/><rect x="96" y="20" width="6" height="4" fill="#0099FF"/><rect x="82" y="32" width="28" height="2" fill="#0099FF"/><rect x="80" y="34" width="32" height="2" fill="#0099FF"/><rect x="78" y="36" width="36" height="4" fill="#0099FF"/><rect x="78" y="40" width="2" height="2" fill="#0099FF"/><rect x="82" y="40" width="2" height="2" fill="#0099FF"/><rect x="86" y="40" width="2" height="2" fill="#0099FF"/><rect x="90" y="40" width="2" height="2" fill="#0099FF"/><rect x="94" y="40" width="2" height="2" fill="#0099FF"/><rect x="98" y="40" width="2" height="2" fill="#0099FF"/><rect x="102" y="40" width="2" height="2" fill="#0099FF"/><rect x="106" y="40" width="2" height="2" fill="#0099FF"/><rect x="110" y="40" width="2" height="2" fill="#0099FF"/><rect x="80" y="40" width="2" height="32" fill="#0099FF"/><rect x="110" y="40" width="2" height="32" fill="#0099FF"/><rect x="82" y="42" width="28" height="9" fill="#FFFFFF"/><rect x="82" y="51" width="28" height="21" fill="#0099FF"/><rect x="85" y="47" width="4" height="4" fill="#0099FF"/><rect x="102" y="45" width="5" height="6" fill="#57C1FF"/><rect x="82" y="51" width="28" height="1" fill="#BCE6FF"/><rect x="0" y="70" width="192" height="2" fill="url(#d)"/></svg>
```

## 11. UI rules

- One pixel unit is 4px. Pixel shapes align to it, with hard edges and no blur.
- Data cards use the Line border, `rounded-xl` and no heavy shadow. Pixel frames are square.
- No neon gradients, glowing shadows or emoji in business components.
- Keep a visible focus outline on every interactive element.
- On mobile, shrink the skyline to 144px so it never pushes the main action off screen.

## 12. Prompt for AI coding tools

> Build the UI using this design guide. Apply the pixel theme only where section 8 allows it. Start with the CSS variables and skyline asset, then the login page, then the dashboard. Return one reviewable diff per step.