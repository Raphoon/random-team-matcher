import { useState } from 'react'
import SetupScreen from './components/SetupScreen'
import AnimationScreen from './components/AnimationScreen'
import ResultsScreen from './components/ResultsScreen'
import { assignGroups } from './utils/grouping'

export default function App() {
  const [screen, setScreen] = useState('setup')
  const [participants, setParticipants] = useState([])
  const [groupCount, setGroupCount] = useState(0)
  const [groups, setGroups] = useState([])
  const [groupNames, setGroupNames] = useState([])

  const startMatching = (newParticipants, newGroupCount) => {
    const result = assignGroups(newParticipants, newGroupCount)
    setParticipants(newParticipants)
    setGroupCount(newGroupCount)
    setGroups(result)
    setGroupNames(result.map((_, i) => `${i + 1}조`))
    setScreen('animation')
  }

  const reshuffle = () => {
    const result = assignGroups(participants, groupCount)
    setGroups(result)
    setScreen('animation')
  }

  return (
    <div className="app">
      {screen === 'setup' && (
        <SetupScreen onStart={startMatching} />
      )}
      {screen === 'animation' && (
        <AnimationScreen
          key={groups.join()}
          groups={groups}
          groupNames={groupNames}
          onComplete={() => setScreen('results')}
        />
      )}
      {screen === 'results' && (
        <ResultsScreen
          groups={groups}
          groupNames={groupNames}
          onReshuffle={reshuffle}
          onReset={() => setScreen('setup')}
        />
      )}
    </div>
  )
}
