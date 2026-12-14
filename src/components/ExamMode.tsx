import React, { useEffect, useMemo, useState } from 'react';
import { QuizQuestion, SubjectId } from '../types/quiz';
import {
  BoardPoint,
  buildOptionOrder,
  formatDuration,
  isHotspotHit,
  isOptionAnswerCorrect,
  QUESTION_TYPE_LABELS,
  shuffleArray,
} from '../utils/quizHelpers';
import { HotspotBoard } from './HotspotBoard';
import { QuestionPrompt } from './QuestionPrompt';

interface ExamModeProps {
  subjectId: SubjectId;
  allQuestions: QuizQuestion[];
  topics: string[];
  explanations: Record<number, string>;
  onRecordExamMistakes: (wrongQuestionIds: number[]) => void;
}

type ExamPhase = 'setup' | 'running' | 'results';
type QuestionLimit = 20 | 30 | 40 | 'all';

interface ExamQuestionItem {
  question: QuizQuestion;
  optionOrder: number[];
}

interface ExamAnswer {
  selectedOriginal: number[];
  point: BoardPoint | null;
}

export const ExamMode: React.FC<ExamModeProps> = ({
  subjectId,
  allQuestions,
  topics,
  explanations,
  onRecordExamMistakes,
}) => {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [questionLimit, setQuestionLimit] = useState<QuestionLimit>(30);
  const [examTopic, setExamTopic] = useState<string>('all');
  const [excludeDuplicates, setExcludeDuplicates] = useState<boolean>(true);
  const [shuffleOpts, setShuffleOpts] = useState<boolean>(true);

  const [examItems, setExamItems] = useState<ExamQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<number, ExamAnswer>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');

  useEffect(() => {
    setPhase('setup');
    setExamTopic('all');
    setExamItems([]);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setReviewFilter('all');
  }, [subjectId]);

  const duplicateCount = useMemo(
    () => allQuestions.filter((q) => q.duplicateOf !== undefined).length,
    [allQuestions],
  );

  const eligiblePool = useMemo(() => {
    return allQuestions.filter((q) => {
      if (duplicateCount > 0 && excludeDuplicates && q.duplicateOf !== undefined) return false;
      if (examTopic !== 'all' && q.topic !== examTopic) return false;
      return true;
    });
  }, [allQuestions, duplicateCount, examTopic, excludeDuplicates]);

  const plannedCount =
    questionLimit === 'all' ? eligiblePool.length : Math.min(questionLimit, eligiblePool.length);

  // Live timer during running exam
  useEffect(() => {
    if (phase !== 'running') return undefined;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const startExam = () => {
    const picked = shuffleArray(eligiblePool).slice(0, plannedCount);
    const prepared: ExamQuestionItem[] = picked.map((question) => ({
      question,
      optionOrder: buildOptionOrder(question.options?.length ?? 0, shuffleOpts),
    }));
    setExamItems(prepared);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setReviewFilter('all');
    setPhase('running');
  };

  const finishExam = () => {
    const wrongIds: number[] = [];
    for (const item of examItems) {
      const ans = answers[item.question.id];
      const ok =
        item.question.type === 'hotspot'
          ? Boolean(item.question.hotspotTarget && isHotspotHit(item.question.hotspotTarget, ans?.point))
          : isOptionAnswerCorrect(item.question, ans?.selectedOriginal ?? []);
      if (!ok) wrongIds.push(item.question.id);
    }
    if (wrongIds.length > 0) {
      onRecordExamMistakes(wrongIds);
    }
    setPhase('results');
  };

  const currentItem = examItems[currentIdx];

  const handleToggleOption = (question: QuizQuestion, originalIdx: number) => {
    setAnswers((prev) => {
      const current = prev[question.id] ?? { selectedOriginal: [], point: null };
      const nextSelected =
        question.type === 'single'
          ? [originalIdx]
          : current.selectedOriginal.includes(originalIdx)
            ? current.selectedOriginal.filter((idx) => idx !== originalIdx)
            : [...current.selectedOriginal, originalIdx];
      return {
        ...prev,
        [question.id]: { ...current, selectedOriginal: nextSelected },
      };
    });
  };

  const handleBoardPoint = (questionId: number, point: BoardPoint) => {
    setAnswers((prev) => {
      const current = prev[questionId] ?? { selectedOriginal: [], point: null };
      return {
        ...prev,
        [questionId]: { ...current, point },
      };
    });
  };

  // Keyboard shortcuts during running exam
  useEffect(() => {
    if (phase !== 'running' || !currentItem) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (/^[0-9]$/.test(event.key) && currentItem.question.type !== 'hotspot') {
        const displayIdx = event.key === '0' ? 9 : Number(event.key) - 1;
        const originalIdx = currentItem.optionOrder[displayIdx];
        if (originalIdx !== undefined) {
          event.preventDefault();
          handleToggleOption(currentItem.question, originalIdx);
        }
        return;
      }

      if (event.key === 'Enter' && currentIdx < examItems.length - 1) {
        if (target?.closest('button, a') && !target.closest('.option-row')) {
          return;
        }
        event.preventDefault();
        setCurrentIdx((idx) => idx + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIdx, currentItem, examItems.length, phase]);

  const answeredCount = useMemo(() => {
    let count = 0;
    for (const item of examItems) {
      const ans = answers[item.question.id];
      if (!ans) continue;
      if (item.question.type === 'hotspot' ? ans.point !== null : ans.selectedOriginal.length > 0) {
        count += 1;
      }
    }
    return count;
  }, [answers, examItems]);

  const results = useMemo(() => {
    if (phase !== 'results') return null;

    let totalCorrect = 0;
    const topicMap = new Map<string, { topic: string; correct: number; total: number }>();

    const itemsWithResult = examItems.map((item, idx) => {
      const ans = answers[item.question.id];
      const isCorrect =
        item.question.type === 'hotspot'
          ? Boolean(item.question.hotspotTarget && isHotspotHit(item.question.hotspotTarget, ans?.point))
          : isOptionAnswerCorrect(item.question, ans?.selectedOriginal ?? []);

      if (isCorrect) totalCorrect += 1;

      const entry = topicMap.get(item.question.topic) ?? {
        topic: item.question.topic,
        correct: 0,
        total: 0,
      };
      entry.total += 1;
      if (isCorrect) entry.correct += 1;
      topicMap.set(item.question.topic, entry);

      return { examIndex: idx + 1, item, ans, isCorrect };
    });

    const pct = examItems.length > 0 ? Math.round((totalCorrect / examItems.length) * 100) : 0;
    return {
      totalCorrect,
      total: examItems.length,
      pct,
      topicBreakdown: Array.from(topicMap.values()),
      itemsWithResult,
    };
  }, [answers, examItems, phase]);

  if (phase === 'setup') {
    return (
      <section className="sheet" aria-label="Настройка экзамена">
        <h2 className="question-prompt">Пробный экзамен</h2>
        <p className="meta-line">
          Вопросы выбираются случайно, ответы проверяются после завершения теста. Ошибки сохраняются
          для повторения.
        </p>

        <div className="exam-setup-grid">
          <div className="setup-section">
            <span className="setup-label">Количество вопросов</span>
            <div className="segmented-inline" role="group" aria-label="Количество вопросов">
              {([20, 30, 40, 'all'] as QuestionLimit[]).map((limit) => (
                <button
                  key={String(limit)}
                  type="button"
                  className={`segmented-btn${questionLimit === limit ? ' is-active' : ''}`}
                  onClick={() => setQuestionLimit(limit)}
                >
                  {limit === 'all' ? 'Все' : `${limit}`}
                </button>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <label htmlFor="exam-topic-select" className="setup-label">
              Раздел курса
            </label>
            <select
              id="exam-topic-select"
              className="select-control"
              value={examTopic}
              onChange={(e) => setExamTopic(e.target.value)}
            >
              <option value="all">Все темы</option>
              {topics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="toolbar-group" style={{ marginBottom: '24px' }}>
          {duplicateCount > 0 && (
            <label className="switch-label">
              <input
                type="checkbox"
                checked={excludeDuplicates}
                onChange={(e) => setExcludeDuplicates(e.target.checked)}
              />
              Исключить дубликаты вопросов
            </label>
          )}

          <label className="switch-label">
            <input
              type="checkbox"
              checked={shuffleOpts}
              onChange={(e) => setShuffleOpts(e.target.checked)}
            />
            Перемешивать варианты ответов
          </label>
        </div>

        <div className="sheet-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={startExam}
            disabled={plannedCount === 0}
          >
            Начать экзамен ({plannedCount})
          </button>
          <span className="meta-line">Доступно в выборке: {eligiblePool.length}</span>
        </div>
      </section>
    );
  }

  if (phase === 'running' && currentItem) {
    const q = currentItem.question;
    const currentAns = answers[q.id] ?? { selectedOriginal: [], point: null };
    const selectedSet = new Set(currentAns.selectedOriginal);

    return (
      <section className="sheet" aria-label="Прохождение экзамена">
        <div className="sheet-header">
          <p className="meta-line">
            <span className="meta-strong">
              Вопрос {currentIdx + 1} из {examItems.length}
            </span>{' '}
            · {q.topic} · {QUESTION_TYPE_LABELS[q.type]}
          </p>
          <p className="meta-line">
            Отвечено: <span className="meta-strong">{answeredCount}</span> / {examItems.length} ·
            Время: <span className="meta-strong">{formatDuration(elapsedSeconds)}</span>
          </p>
        </div>

        <QuestionPrompt prompt={q.prompt} />

        {q.type === 'multiple' && (
          <p className="question-hint">Выберите все подходящие варианты ответа.</p>
        )}

        {q.type === 'hotspot' ? (
          <HotspotBoard
            target={q.hotspotTarget}
            selectedPoint={currentAns.point}
            onSelectPoint={(pt) => handleBoardPoint(q.id, pt)}
            revealed={false}
          />
        ) : (
          <div className="options-list">
            {currentItem.optionOrder.map((originalIdx, displayIdx) => {
              const isSelected = selectedSet.has(originalIdx);
              return (
                <button
                  key={originalIdx}
                  type="button"
                  className={`option-row${isSelected ? ' is-selected' : ''}`}
                  onClick={() => handleToggleOption(q, originalIdx)}
                  aria-pressed={isSelected}
                >
                  <span
                    className={`option-indicator ${
                      q.type === 'single' ? 'is-radio' : 'is-checkbox'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected ? '✓' : ''}
                  </span>
                  <span className="option-key">{displayIdx + 1}.</span>
                  <span className="option-text">{q.options?.[originalIdx] ?? ''}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="sheet-actions">
          <div className="action-group">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
            >
              Назад
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCurrentIdx((i) => Math.min(examItems.length - 1, i + 1))}
              disabled={currentIdx >= examItems.length - 1}
            >
              Следующий
            </button>
            <button type="button" className="btn-primary" onClick={finishExam}>
              Завершить экзамен
            </button>
          </div>

          <span className="kbd-hint">Клавиши 1–9, 0: ответ, Enter: далее</span>
        </div>

        <div className="palette-wrap">
          <div className="palette-grid">
            {examItems.map((item, idx) => {
              const ans = answers[item.question.id];
              const isAnswered =
                item.question.type === 'hotspot'
                  ? Boolean(ans?.point)
                  : (ans?.selectedOriginal.length ?? 0) > 0;

              const cls = [
                'palette-cell',
                idx === currentIdx ? 'is-current' : '',
                isAnswered ? 'is-answered' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={item.question.id}
                  type="button"
                  className={cls}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Вопрос экзамена ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // Results phase
  if (!results) return null;

  const displayedReview =
    reviewFilter === 'wrong'
      ? results.itemsWithResult.filter((entry) => !entry.isCorrect)
      : results.itemsWithResult;

  return (
    <section className="sheet" aria-label="Результаты экзамена">
      <div className="exam-summary-bar">
        <div>
          <h2 className="score-headline">
            Результат: {results.totalCorrect} из {results.total} ({results.pct}%)
          </h2>
          <p className="meta-line" style={{ marginTop: '6px' }}>
            Затраченное время: {formatDuration(elapsedSeconds)}
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={() => setPhase('setup')}>
          Новый экзамен
        </button>
      </div>

      <table className="topic-table">
        <thead>
          <tr>
            <th>Тема</th>
            <th>Результат</th>
            <th>Доля</th>
          </tr>
        </thead>
        <tbody>
          {results.topicBreakdown.map((row) => {
            const topicPct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
            return (
              <tr key={row.topic}>
                <td>{row.topic}</td>
                <td>
                  {row.correct} / {row.total} ({topicPct}%)
                </td>
                <td>
                  <div className="topic-bar-track" aria-hidden="true">
                    <div className="topic-bar-fill" style={{ width: `${topicPct}%` }} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="toolbar" style={{ marginBottom: '12px' }}>
        <span className="setup-label">Разбор ответов ({displayedReview.length})</span>
        <div className="segmented-inline" role="group" aria-label="Фильтр разбора">
          <button
            type="button"
            className={`segmented-btn${reviewFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setReviewFilter('all')}
          >
            Все ({results.total})
          </button>
          <button
            type="button"
            className={`segmented-btn${reviewFilter === 'wrong' ? ' is-active' : ''}`}
            onClick={() => setReviewFilter('wrong')}
          >
            Ошибки ({results.total - results.totalCorrect})
          </button>
        </div>
      </div>

      {displayedReview.length === 0 ? (
        <div className="empty-state">
          <p>Все вопросы в этом экзамене решены без ошибок.</p>
        </div>
      ) : (
        <div className="ref-list">
          {displayedReview.map(({ examIndex, item, ans, isCorrect }) => {
            const q = item.question;
            const correctSet = new Set(q.correctIndices ?? []);
            const selectedSet = new Set(ans?.selectedOriginal ?? []);

            return (
              <article key={q.id} className="ref-item">
                <p className="ref-meta">
                  <span
                    style={{
                      fontWeight: 700,
                      color: isCorrect ? 'var(--correct)' : 'var(--wrong)',
                    }}
                  >
                    {isCorrect ? 'Верно' : 'Ошибка'}
                  </span>{' '}
                  · Вопрос {examIndex} (№{q.id}) · {q.topic}
                </p>

                <QuestionPrompt prompt={q.prompt} headingTag="h3" className="ref-prompt" />

                {q.type === 'hotspot' ? (
                  <HotspotBoard
                    target={q.hotspotTarget}
                    selectedPoint={ans?.point ?? null}
                    revealed={true}
                    readOnly={true}
                  />
                ) : (
                  <ul className="ref-options">
                    {item.optionOrder.map((origIdx) => {
                      const isRight = correctSet.has(origIdx);
                      const wasPicked = selectedSet.has(origIdx);
                      const statusLabel = isRight
                        ? wasPicked
                          ? '✓ Ваш ответ (верно)'
                          : '✓ Правильный ответ'
                        : wasPicked
                          ? '✕ Ваш выбор'
                          : '';

                      return (
                        <li
                          key={origIdx}
                          className={`ref-option${isRight ? ' is-correct' : ''}`}
                          style={
                            !isRight && wasPicked
                              ? { backgroundColor: 'var(--wrong-bg)', color: 'var(--wrong)' }
                              : undefined
                          }
                        >
                          {statusLabel ? <strong>{statusLabel}: </strong> : null}
                          {q.options?.[origIdx]}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {explanations[q.id] && (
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
