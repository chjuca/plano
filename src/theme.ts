/** Colors used by the Konva canvas (the DOM UI uses the CSS custom properties in styles.css). */
export const theme = {
  accent: '#ff6a3d',
  lavender: '#9daaf2',
  surface: '#1a2238',
  text: '#f2f3f8',
  wallStroke: 'rgba(157, 170, 242, 0.75)',
  wallPreview: 'rgba(255, 106, 61, 0.55)',
  shapeFill: 'rgba(157, 170, 242, 0.14)',
  shapeFillSelected: 'rgba(255, 106, 61, 0.14)',
  gridMinorAlpha: 0.16,
  gridMajorAlpha: 0.34,
  /** Print-friendly palette used by the SVG/PNG export (white background, dark strokes, light fills). */
  print: {
    background: '#ffffff',
    stroke: '#1a2238',
    fill: '#e3e7fb',
    text: '#1a2238',
  },
} as const
