import { useEffect } from 'react'
import { ClearDialog } from './components/ClearDialog'
import { Canvas } from './components/Canvas'
import { Hint } from './components/Hint'
import { Notice } from './components/Notice'
import { PlanControls } from './components/PlanControls'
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
      <PlanControls />
      <ZoomControls />
      <Hint />
      <Notice />
      <StatusBar />
      <TextEditor />
      <Tutorial />
      <ClearDialog />
    </div>
  )
}
