import { useState } from 'react'
import { downloadCSV, downloadPNG } from '../utils/download'

export default function ResultsScreen({ groups, groupNames, onReshuffle, onReset }) {
  const [pngLoading, setPngLoading] = useState(false)
  const totalCount = groups.reduce((sum, g) => sum + g.length, 0)

  const handlePNG = async () => {
    setPngLoading(true)
    try {
      await downloadPNG('results-capture')
    } finally {
      setPngLoading(false)
    }
  }

  return (
    <div className="results-screen">
      <div className="results-header">
        <h1>조 편성 결과</h1>
        <div className="results-stats">총 {totalCount}명 · {groups.length}개 조</div>
      </div>

      <div className="results-grid" id="results-capture">
        {groups.map((group, i) => (
          <div key={i} className="group-card" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="group-card-title">{groupNames[i]}</div>
            <div className="group-card-count">{group.length}명</div>
            <ul className="group-member-list">
              {group.map((name, j) => (
                <li key={j}>{name}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="results-actions">
        <button className="btn btn-secondary" onClick={() => downloadCSV(groups, groupNames)}>
          CSV 다운로드
        </button>
        <button className="btn btn-secondary" onClick={handlePNG} disabled={pngLoading}>
          {pngLoading ? '생성 중...' : '이미지 저장'}
        </button>
        <button className="btn btn-warning" onClick={onReshuffle}>
          다시 뽑기
        </button>
        <button className="btn btn-ghost" onClick={onReset}>
          처음으로
        </button>
      </div>
    </div>
  )
}
