import { useEffect } from 'react'
import { Canvas } from './components/Canvas'
import { Hint } from './components/Hint'
import { StatusBar } from './components/StatusBar'
import { TextEditor } from './components/TextEditor'
import { Toolbar } from './components/Toolbar'
import { Tutorial } from './components/Tutorial'
import { ZoomControls } from './components/ZoomControls'
import { browserStorage, hasSeenOnboarding } from './storage'
import { usePlanStore } from './store'

export function App() {
  useEffect(() => {
    if (!hasSeenOnboarding(browserStorage())) usePlanStore.getState().openHelp()
  }, [])

  return (
    <div className="app">
      <Canvas />
      <Toolbar />
      <ZoomControls />
      <Hint />
      <StatusBar />
      <TextEditor />
      <Tutorial />
    </div>
  )
}
