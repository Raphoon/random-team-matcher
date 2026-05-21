import { useState, useRef } from 'react'
import { parseFile } from '../utils/fileParser'

function fisherYates(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function SetupScreen({ onStart }) {
  const [text, setText] = useState('')
  const [groupMode, setGroupMode] = useState('count')
  const [groupCount, setGroupCount] = useState('')
  const [groupSize, setGroupSize] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const participants = text
    .split(/[\r\n,]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0)

  const parsedCount = parseInt(groupCount) || 0
  const parsedSize = parseInt(groupSize) || 0

  const computedGroupCount =
    groupMode === 'count'
      ? parsedCount
      : parsedSize > 0 ? Math.ceil(participants.length / parsedSize) : 0

  const computedGroupSize =
    groupMode === 'size'
      ? parsedSize
      : parsedCount > 0 ? Math.ceil(participants.length / parsedCount) : 0

  const baseSize = computedGroupCount > 0
    ? Math.floor(participants.length / computedGroupCount)
    : 0
  const remainder = computedGroupCount > 0
    ? participants.length % computedGroupCount
    : 0

  const distributionText = computedGroupCount > 0 && participants.length > 0
    ? remainder > 0
      ? `${remainder}개 조 ${baseSize + 1}명 · ${computedGroupCount - remainder}개 조 ${baseSize}명`
      : `${computedGroupCount}개 조 × ${baseSize}명`
    : null

  const isValid =
    participants.length >= 2 &&
    computedGroupCount >= 2 &&
    computedGroupCount <= participants.length

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const names = await parseFile(file)
      if (names.length === 0) throw new Error('파일에서 이름을 찾지 못했습니다.')
      setText(names.join('\n'))
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleShuffle = () => {
    if (participants.length < 2) return
    const sep = text.includes('\n') ? '\n' : ', '
    setText(fisherYates(participants).join(sep))
    setError('')
  }

  const handleStart = () => {
    setError('')
    if (participants.length < 2) return setError('참가자를 2명 이상 입력해주세요.')
    if (computedGroupCount < 2) return setError('조 수는 2 이상이어야 합니다.')
    if (computedGroupCount > participants.length)
      return setError('조 수가 참가자 수보다 많을 수 없습니다.')
    onStart(participants, computedGroupCount)
  }

  return (
    <div className="setup-screen">
      <header className="setup-header">
        <h1>🍻 <span>회식 조 짜기</span></h1>
      </header>

      <section className="section">
        <div className="section-header">
          <h2>참가자 명단</h2>
          <div className="section-header-right">
            <span className="count-badge">{participants.length}명</span>
            <button
              className="btn btn-secondary btn-shuffle"
              onClick={handleShuffle}
              disabled={participants.length < 2}
            >
              🔀 순서 섞기
            </button>
          </div>
        </div>
        <textarea
          className="name-input"
          placeholder="줄 바꿈 또는 쉼표로 구분해서 입력하세요."
          value={text}
          onChange={e => { setText(e.target.value); setError('') }}
          rows={8}
        />
        <div className="file-upload-row">
          <button
            className="btn btn-secondary"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? '처리 중...' : '📁 파일 업로드'}
          </button>
          <span className="file-hint">.csv, .xlsx, .xls 지원 · 첫 번째 열이 이름으로 파싱됩니다</span>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>
      </section>

      <section className="section">
        <h2>조 설정</h2>
        <div className="group-mode-tabs">
          <button
            className={`tab ${groupMode === 'count' ? 'active' : ''}`}
            onClick={() => { setGroupMode('count'); setError('') }}
          >
            조 수로 설정
          </button>
          <button
            className={`tab ${groupMode === 'size' ? 'active' : ''}`}
            onClick={() => { setGroupMode('size'); setError('') }}
          >
            조당 인원으로 설정
          </button>
        </div>

        <div className="group-setting-row">
          {groupMode === 'count' ? (
            <>
              <div className="setting-item">
                <label>조 수</label>
                <input
                  type="number"
                  className="number-input"
                  min="2"
                  max={participants.length || undefined}
                  value={groupCount}
                  onChange={e => { setGroupCount(e.target.value); setError('') }}
                />
              </div>
              <div className="setting-item">
                <label>조당 인원 (자동)</label>
                <div className="computed-box">
                  {computedGroupSize > 0 ? (
                    <span className="computed-value">약 {computedGroupSize}명</span>
                  ) : (
                    <span className="computed-label">—</span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="setting-item">
                <label>조당 인원</label>
                <input
                  type="number"
                  className="number-input"
                  min="1"
                  value={groupSize}
                  onChange={e => { setGroupSize(e.target.value); setError('') }}
                />
              </div>
              <div className="setting-item">
                <label>조 수 (자동)</label>
                <div className="computed-box">
                  {computedGroupCount > 0 ? (
                    <span className="computed-value">{computedGroupCount}조</span>
                  ) : (
                    <span className="computed-label">—</span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {distributionText && (
          <div className="distribution-info">{distributionText}</div>
        )}
      </section>

      {error && <p className="error-msg">{error}</p>}

      <button className="btn btn-primary btn-start" onClick={handleStart} disabled={!isValid}>
        조 편성 시작
      </button>
    </div>
  )
}
