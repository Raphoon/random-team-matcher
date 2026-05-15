function fisherYates(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function assignGroups(participants, groupCount) {
  const shuffled = fisherYates(participants)
  const baseSize = Math.floor(shuffled.length / groupCount)
  const remainder = shuffled.length % groupCount

  const groups = []
  let idx = 0
  for (let i = 0; i < groupCount; i++) {
    const size = baseSize + (i === groupCount - 1 ? remainder : 0)
    groups.push(shuffled.slice(idx, idx + size))
    idx += size
  }
  return groups
}
