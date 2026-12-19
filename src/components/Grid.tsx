import type { Context } from 'konva/lib/Context'
import type { Shape as KonvaShape } from 'konva/lib/Shape'
import { useMemo } from 'react'
import { Layer, Shape } from 'react-konva'
import { theme } from '../theme'
import { gridLines, visibleWorldBounds, type GridLine, type Viewport } from '../viewport'


interface Props {
  viewport: Viewport
  width: number
  height: number
}

export function Grid({ viewport, width, height }: Props) {
  const bounds = useMemo(
    () => visibleWorldBounds(viewport, width, height),
    [viewport, width, height],
  )
  const lines = useMemo(() => gridLines(bounds, viewport.scale), [bounds, viewport.scale])

  const pick = (list: GridLine[], major: boolean) =>
    list.filter((l) => l.major === major).map((l) => l.position)

  const draw = (xs: number[], ys: number[]) => (ctx: Context, shape: KonvaShape) => {
    ctx.beginPath()
    for (const x of xs) {
      ctx.moveTo(x, bounds.minY)
      ctx.lineTo(x, bounds.maxY)
    }
    for (const y of ys) {
      ctx.moveTo(bounds.minX, y)
      ctx.lineTo(bounds.maxX, y)
    }
    ctx.strokeShape(shape)
  }

  return (
    <Layer listening={false}>
      <Shape
        sceneFunc={draw(pick(lines.vertical, false), pick(lines.horizontal, false))}
        stroke={theme.lavender}
        strokeWidth={1}
        strokeScaleEnabled={false}
        opacity={theme.gridMinorAlpha * lines.minorOpacity}
        listening={false}
      />
      <Shape
        sceneFunc={draw(pick(lines.vertical, true), pick(lines.horizontal, true))}
        stroke={theme.lavender}
        strokeWidth={1}
        strokeScaleEnabled={false}
        opacity={theme.gridMajorAlpha}
        listening={false}
      />
    </Layer>
  )
}
