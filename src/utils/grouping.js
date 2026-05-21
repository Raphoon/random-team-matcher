function fisherYates(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function assignGroups(participants, groupCount) {
  const baseSize = Math.floor(participants.length / groupCount)
  const remainder = participants.length % groupCount

  const groups = []
  let idx = 0
  for (let i = 0; i < groupCount; i++) {
    const size = baseSize + (i < remainder ? 1 : 0)
    groups.push(participants.slice(idx, idx + size))
    idx += size
  }
  return groups
}
