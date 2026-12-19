import { useEffect, useState } from 'react'

export interface Size {
  width: number
  height: number
}

export function useWindowSize(): Size {
  const read = (): Size => ({ width: window.innerWidth, height: window.innerHeight })
  const [size, setSize] = useState<Size>(read)

  useEffect(() => {
    const onResize = () => setSize(read())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return size
}
