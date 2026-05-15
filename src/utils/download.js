function todayStr() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '')
}

export function downloadCSV(groups, groupNames) {
  const rows = [['조', '이름']]
  groups.forEach((group, i) => {
    group.forEach(name => rows.push([groupNames[i], name]))
  })
  const csv = '﻿' + rows.map(r => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `조_편성_결과_${todayStr()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export async function downloadPNG(elementId) {
  const { default: html2canvas } = await import('html2canvas')
  const el = document.getElementById(elementId)
  const canvas = await html2canvas(el, { backgroundColor: '#0f0f1a', scale: 2 })
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `조_편성_결과_${todayStr()}.png`
  a.click()
}
