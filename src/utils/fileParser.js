import Papa from 'papaparse'
import * as XLSX from 'xlsx'

const HEADER_PATTERN = /^(이름|name|참가자|participant|성명)$/i

function extractNames(rows) {
  const isHeader = HEADER_PATTERN.test(rows[0]?.[0]?.toString().trim() ?? '')
  return (isHeader ? rows.slice(1) : rows)
    .map(row => row[0]?.toString().trim())
    .filter(name => name && name.length > 0)
}

export function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      complete: (results) => resolve(extractNames(results.data)),
      error: reject,
      skipEmptyLines: true,
    })
  })
}

export function parseXLSX(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 })
        resolve(extractNames(rows))
      } catch (err) {
        reject(err)
      }
    }
    reader.onerror = reject
    reader.readAsArrayBuffer(file)
  })
}

export function parseFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (ext === 'csv') return parseCSV(file)
  if (ext === 'xlsx' || ext === 'xls') return parseXLSX(file)
  return Promise.reject(new Error('지원하지 않는 파일 형식입니다. (.csv, .xlsx, .xls)'))
}
