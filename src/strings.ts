/** Every user-visible string of the app lives here. */
export const strings = {
  appName: 'Plano',
  toolbarLabel: 'Tools',
  zoomControlsLabel: 'Zoom controls',
  statusBarLabel: 'Status',
  tools: {
    select: { label: 'Select', shortcut: 'V' },
    rect: { label: 'Rectangle', shortcut: 'R' },
    polygon: { label: 'Polygon', shortcut: 'P' },
    circle: { label: 'Circle', shortcut: 'C' },
    wall: { label: 'Wall', shortcut: 'W' },
    text: { label: 'Text', shortcut: 'T' },
    hand: { label: 'Hand', shortcut: 'H' },
  },
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetView: 'Reset view',
  help: 'Help',
  canvasLabel: 'Floor plan canvas',
  textInputLabel: 'Label text',
  hints: {
    select: 'Click a shape to select it · drag to move · Delete to remove',
    rect: 'Drag to draw a rectangle',
    polygonStart: 'Click to place the first point',
    polygonDrawing:
      'Click to add points · click the first point or press Enter to close · Backspace undoes the last point · Esc cancels',
    circle: 'Drag from the centre to set the radius',
    wallStart: 'Click to place the first point',
    wallDrawing:
      'Click to add points · press Enter or double-click to finish · Backspace undoes the last point · Esc cancels',
    text: 'Click where the label goes, type, then press Enter',
    selectPoints: 'Drag a point to reshape · click + to add a point · select a point and press Delete to remove it',
    hand: 'Drag to pan',
  },
  status: {
    pointer: 'Pointer',
    zoom: 'Zoom',
    size: 'Size',
    area: 'Area',
    perimeter: 'Perimeter',
    points: 'Points',
    length: 'Length',
    radius: 'Radius',
    diameter: 'Diameter',
    circumference: 'Circumference',
    segments: 'Segments',
    text: 'Text',
    noPointer: '—',
  },
  units: { meters: 'm', squareMeters: 'm²' },
  tutorial: {
    skip: 'Skip',
    back: 'Back',
    next: 'Next',
    done: 'Get started',
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
    steps: [
      {
        title: 'Welcome to Plano',
        lines: [
          'Plano is a floor-plan sketchpad in your browser: draw rooms to scale on a metric grid and read their sizes and areas as you go.',
        ],
      },
      {
        title: 'Draw shapes',
        lines: [
          'Rectangle (R): press, drag and release.',
          'Polygon (P): click point by point, then click the first point or press Enter to close it.',
          'Circle (C): press at the centre and drag out to set the radius.',
          'Wall (W): click points, then press Enter or double-click to finish.',
          'Text (T): click where the label goes, type, then press Enter.',
        ],
      },
      {
        title: 'Move around',
        lines: [
          'Scroll the mouse wheel to zoom at the pointer.',
          'Hold Space and drag, or pick the Hand tool (H), to pan.',
        ],
      },
      {
        title: 'Edit and measure',
        lines: [
          'Drag a shape to move it. Drag its handles to resize it or move a vertex.',
          'Press Delete to remove the selected shape.',
          'Sizes and areas appear in the status bar. Press ? any time to see this guide again.',
        ],
      },
    ],
  },
} as const
