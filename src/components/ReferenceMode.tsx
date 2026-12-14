import React, { useEffect, useMemo, useState } from 'react';
import { QuizQuestion, SubjectId } from '../types/quiz';
import { QUESTION_TYPE_LABELS } from '../utils/quizHelpers';
import { HotspotBoard } from './HotspotBoard';
import { QuestionPrompt } from './QuestionPrompt';

interface ReferenceModeProps {
  subjectId: SubjectId;
  questions: QuizQuestion[];
  explanations: Record<number, string>;
}

export const ReferenceMode: React.FC<ReferenceModeProps> = ({
  subjectId,
  questions,
  explanations,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showExplanations, setShowExplanations] = useState(true);

  useEffect(() => {
    setSearchQuery('');
  }, [subjectId]);

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return questions;

    return questions.filter((q) => {
      if (String(q.id) === query) return true;
      if (q.prompt.toLowerCase().includes(query)) return true;
      if (q.topic.toLowerCase().includes(query)) return true;
      if (q.note?.toLowerCase().includes(query)) return true;
      if (explanations[q.id]?.toLowerCase().includes(query)) return true;
      if (q.options?.some((opt) => opt.toLowerCase().includes(query))) return true;
      return false;
    });
  }, [explanations, questions, searchQuery]);

  return (
    <section className="sheet" aria-label="Справочник вопросов и ответов">
      <div className="search-bar-row">
        <input
          type="search"
          className="search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Поиск по номеру, тексту вопроса или варианту ответа..."
          aria-label="Поиск по вопросам"
        />

        <label className="switch-label">
          <input
            type="checkbox"
            checked={showExplanations}
            onChange={(e) => setShowExplanations(e.target.checked)}
          />
          Показать пояснения
        </label>
      </div>

      <p className="meta-line" style={{ marginBottom: '12px' }}>
        Показано вопросов: <span className="meta-strong">{filteredQuestions.length}</span>
      </p>

      {filteredQuestions.length === 0 ? (
        <div className="empty-state">
          <h2>Ничего не найдено</h2>
          <p>Измените поисковый запрос или выберите другой раздел курса.</p>
        </div>
      ) : (
        <div className="ref-list">
          {filteredQuestions.map((q) => {
            const correctSet = new Set(q.correctIndices ?? []);
            return (
              <article key={q.id} className="ref-item">
                <p className="ref-meta">
                  <span className="meta-strong">№{q.id}</span>
                  {q.duplicateOf ? ` (дубликат №${q.duplicateOf})` : ''} · {q.topic} ·{' '}
                  {QUESTION_TYPE_LABELS[q.type]}
                </p>

                <QuestionPrompt prompt={q.prompt} headingTag="h3" className="ref-prompt" />

                {q.type === 'hotspot' ? (
                  <HotspotBoard
                    target={q.hotspotTarget}
                    selectedPoint={null}
                    revealed={true}
                    readOnly={true}
                  />
                ) : (
                  <ul className="ref-options">
                    {q.options?.map((opt, idx) => {
                      const isCorrect = correctSet.has(idx);
                      return (
                        <li
                          key={idx}
                          className={`ref-option${isCorrect ? ' is-correct' : ''}`}
                        >
                          {isCorrect ? '✓ ' : ''}
                          {opt}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {showExplanations && explanations[q.id] && (
                  <div className="explanation-block">
                    <p className="explanation-title">Пояснение</p>
                    <p className="explanation-text">{explanations[q.id]}</p>
                  </div>
                )}

                {q.note && (
                  <div className="note-box">
                    <strong>Примечание:</strong> {q.note}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
