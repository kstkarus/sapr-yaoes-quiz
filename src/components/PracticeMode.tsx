import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { QuizQuestion } from '../types/quiz';
import {
  BoardPoint,
  buildOptionOrder,
  isHotspotHit,
  isOptionAnswerCorrect,
  QUESTION_TYPE_LABELS,
} from '../utils/quizHelpers';
import { HotspotBoard } from './HotspotBoard';
import { QuestionPrompt } from './QuestionPrompt';

interface PracticeModeProps {
  isActive: boolean;
  questions: QuizQuestion[];
  explanations: Record<number, string>;
  shuffleOptions: boolean;
  mistakesOnly: boolean;
  onRecordResult: (questionId: number, isCorrect: boolean) => void;
  onExitMistakesMode: () => void;
  onClearMistakes: () => void;
}

interface QuestionAttempt {
  selectedOriginal: number[];
  point: BoardPoint | null;
  checked: boolean;
  isCorrect: boolean;
}

function createOrderMap(
  questions: QuizQuestion[],
  shouldShuffle: boolean,
): Record<number, number[]> {
  const map: Record<number, number[]> = {};
  for (const q of questions) {
    map[q.id] = buildOptionOrder(q.options?.length ?? 0, shouldShuffle);
  }
  return map;
}

export const PracticeMode: React.FC<PracticeModeProps> = ({
  isActive,
  questions,
  explanations,
  shuffleOptions,
  mistakesOnly,
  onRecordResult,
  onExitMistakesMode,
  onClearMistakes,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState<Record<number, QuestionAttempt>>({});
  const [optionOrders, setOptionOrders] = useState<Record<number, number[]>>(() =>
    createOrderMap(questions, shuffleOptions),
  );
  const [showPalette, setShowPalette] = useState(false);

  // Reset navigation and pre-compute option orders when the underlying deck changes
  const deckSignature = useMemo(() => questions.map((q) => q.id).join(','), [questions]);

  useEffect(() => {
    setCurrentIndex(0);
    setAttempts({});
    setOptionOrders(createOrderMap(questions, shuffleOptions));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckSignature]);

  // Rebuild option orders for unchecked questions when shuffleOptions toggles
  useEffect(() => {
    setOptionOrders((prev) => {
      const next: Record<number, number[]> = {};
      for (const q of questions) {
        if (attempts[q.id]?.checked && prev[q.id]) {
          next[q.id] = prev[q.id];
        } else {
          next[q.id] = buildOptionOrder(q.options?.length ?? 0, shuffleOptions);
        }
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuffleOptions]);

  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeIndex];

  const currentAttempt: QuestionAttempt | null = useMemo(() => {
    if (!currentQuestion) return null;
    return (
      attempts[currentQuestion.id] ?? {
        selectedOriginal: [],
        point: null,
        checked: false,
        isCorrect: false,
      }
    );
  }, [attempts, currentQuestion]);

  const currentOptionOrder = useMemo(() => {
    if (!currentQuestion) return [];
    const stored = optionOrders[currentQuestion.id];
    if (stored) return stored;
    return Array.from({ length: currentQuestion.options?.length ?? 0 }, (_, idx) => idx);
  }, [currentQuestion, optionOrders]);

  const handleSelectOption = useCallback(
    (originalIdx: number) => {
      if (!currentQuestion || !currentAttempt || currentAttempt.checked) return;

      setAttempts((prev) => {
        const base = prev[currentQuestion.id] ?? currentAttempt;
        let nextSelected: number[];

        if (currentQuestion.type === 'single') {
          nextSelected = [originalIdx];
        } else {
          nextSelected = base.selectedOriginal.includes(originalIdx)
            ? base.selectedOriginal.filter((idx) => idx !== originalIdx)
            : [...base.selectedOriginal, originalIdx];
        }

        return {
          ...prev,
          [currentQuestion.id]: {
            ...base,
            selectedOriginal: nextSelected,
          },
        };
      });
    },
    [currentAttempt, currentQuestion],
  );

  const handleSelectBoardPoint = useCallback(
    (point: BoardPoint) => {
      if (!currentQuestion || !currentAttempt || currentAttempt.checked) return;

      setAttempts((prev) => {
        const base = prev[currentQuestion.id] ?? currentAttempt;
        return {
          ...prev,
          [currentQuestion.id]: {
            ...base,
            point,
          },
        };
      });
    },
    [currentAttempt, currentQuestion],
  );

  const canCheck = useMemo(() => {
    if (!currentQuestion || !currentAttempt || currentAttempt.checked) return false;
    if (currentQuestion.type === 'hotspot') {
      return currentAttempt.point !== null;
    }
    return currentAttempt.selectedOriginal.length > 0;
  }, [currentAttempt, currentQuestion]);

  const handleCheck = useCallback(() => {
    if (!currentQuestion || !currentAttempt || !canCheck) return;

    const isCorrect =
      currentQuestion.type === 'hotspot'
        ? Boolean(
            currentQuestion.hotspotTarget &&
              isHotspotHit(currentQuestion.hotspotTarget, currentAttempt.point),
          )
        : isOptionAnswerCorrect(currentQuestion, currentAttempt.selectedOriginal);

    setAttempts((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...currentAttempt,
        checked: true,
        isCorrect,
      },
    }));

    onRecordResult(currentQuestion.id, isCorrect);
  }, [canCheck, currentAttempt, currentQuestion, onRecordResult]);

  const handleNext = useCallback(() => {
    if (safeIndex < questions.length - 1) {
      setCurrentIndex(safeIndex + 1);
    }
  }, [safeIndex, questions.length]);

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
    }
  }, [safeIndex]);

  // Desktop keyboard shortcuts: 1-9 and 0 (10th) to toggle options, Enter to check or advance
  useEffect(() => {
    if (!isActive) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (!currentQuestion || !currentAttempt) return;

      if (/^[0-9]$/.test(event.key) && currentQuestion.type !== 'hotspot' && !currentAttempt.checked) {
        const displayIdx = event.key === '0' ? 9 : Number(event.key) - 1;
        const originalIdx = currentOptionOrder[displayIdx];
        if (originalIdx !== undefined) {
          event.preventDefault();
          handleSelectOption(originalIdx);
        }
        return;
      }

      if (event.key === 'Enter') {
        if (target?.closest('button, a') && !target.closest('.option-row')) {
          return;
        }
        if (!currentAttempt.checked && canCheck) {
          event.preventDefault();
          handleCheck();
        } else if (currentAttempt.checked && safeIndex < questions.length - 1) {
          event.preventDefault();
          handleNext();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    canCheck,
    currentAttempt,
    currentOptionOrder,
    currentQuestion,
    handleCheck,
    handleNext,
    handleSelectOption,
    isActive,
    questions.length,
    safeIndex,
  ]);

  const sessionStats = useMemo(() => {
    let checkedCount = 0;
    let correctCount = 0;
    for (const att of Object.values(attempts)) {
      if (att.checked) {
        checkedCount += 1;
        if (att.isCorrect) correctCount += 1;
      }
    }
    return { checkedCount, correctCount };
  }, [attempts]);

  if (questions.length === 0 || !currentQuestion || !currentAttempt) {
    return (
      <section className="sheet">
        <div className="empty-state">
          <h2>{mistakesOnly ? 'Ошибок пока нет' : 'Нет подходящих вопросов'}</h2>
          <p>
            {mistakesOnly
              ? 'Здесь появятся вопросы, в которых вы допустили ошибку во время тренировки или экзамена.'
              : 'Попробуйте выбрать другую тему или отключить фильтр дубликатов.'}
          </p>
          {mistakesOnly && (
            <button type="button" className="btn-primary" onClick={onExitMistakesMode}>
              Вернуться ко всем вопросам
            </button>
          )}
        </div>
      </section>
    );
  }

  const correctSet = new Set(currentQuestion.correctIndices ?? []);
  const selectedSet = new Set(currentAttempt.selectedOriginal);

  return (
    <section className="sheet" aria-label="Режим тренировки">
      <div className="sheet-header">
        <p className="meta-line">
          <span className="meta-strong">
            Вопрос {safeIndex + 1} из {questions.length}
          </span>{' '}
          (№{currentQuestion.id}
          {currentQuestion.duplicateOf ? `, дубликат №${currentQuestion.duplicateOf}` : ''}) ·{' '}
          {currentQuestion.topic} · {QUESTION_TYPE_LABELS[currentQuestion.type]}
        </p>

        <div className="action-group">
          {sessionStats.checkedCount > 0 && (
            <span className="meta-line">
              Верно: <span className="meta-strong">{sessionStats.correctCount}</span> из{' '}
              {sessionStats.checkedCount}
            </span>
          )}
          {mistakesOnly && (
            <button type="button" className="btn-link" onClick={onClearMistakes}>
              Очистить список ошибок
            </button>
          )}
        </div>
      </div>

      <QuestionPrompt prompt={currentQuestion.prompt} />

      {currentQuestion.type === 'multiple' && (
        <p className="question-hint">Выберите все подходящие варианты ответа.</p>
      )}

      {currentQuestion.type === 'hotspot' ? (
        <HotspotBoard
          target={currentQuestion.hotspotTarget}
          selectedPoint={currentAttempt.point}
          onSelectPoint={handleSelectBoardPoint}
          revealed={currentAttempt.checked}
          readOnly={currentAttempt.checked}
        />
      ) : (
        <div
          className="options-list"
          role={currentQuestion.type === 'single' ? 'radiogroup' : 'group'}
          aria-label="Варианты ответа"
        >
          {currentOptionOrder.map((originalIdx, displayIdx) => {
            const optionText = currentQuestion.options?.[originalIdx] ?? '';
            const isSelected = selectedSet.has(originalIdx);
            const isCorrectOption = correctSet.has(originalIdx);

            let stateClass = '';
            if (!currentAttempt.checked) {
              if (isSelected) stateClass = ' is-selected';
            } else if (isSelected && isCorrectOption) {
              stateClass = ' is-correct';
            } else if (isSelected && !isCorrectOption) {
              stateClass = ' is-wrong';
            } else if (!isSelected && isCorrectOption) {
              stateClass = ' is-missed-correct';
            }

            return (
              <button
                key={originalIdx}
                type="button"
                disabled={currentAttempt.checked}
                className={`option-row${stateClass}`}
                onClick={() => handleSelectOption(originalIdx)}
                aria-pressed={isSelected}
              >
                <span
                  className={`option-indicator ${
                    currentQuestion.type === 'single' ? 'is-radio' : 'is-checkbox'
                  }`}
                  aria-hidden="true"
                >
                  {currentAttempt.checked
                    ? isCorrectOption
                      ? '✓'
                      : isSelected
                        ? '✕'
                        : ''
                    : isSelected
                      ? '✓'
                      : ''}
                </span>
                <span className="option-key">{displayIdx + 1}.</span>
                <span className="option-text">{optionText}</span>
              </button>
            );
          })}
        </div>
      )}

      {currentAttempt.checked && (
        <div
          className={`feedback-banner ${currentAttempt.isCorrect ? 'is-correct' : 'is-wrong'}`}
          role="status"
        >
          {currentAttempt.isCorrect
            ? 'Верно.'
            : currentQuestion.type === 'hotspot'
              ? 'Неверно. Целевой элемент выделен на схеме зелёной рамкой.'
              : 'Неверно. Правильные варианты отмечены зелёным цветом.'}
        </div>
      )}

      {currentAttempt.checked && explanations[currentQuestion.id] && (
        <div className="explanation-block">
          <p className="explanation-title">Пояснение</p>
          <p className="explanation-text">{explanations[currentQuestion.id]}</p>
        </div>
      )}

      {currentAttempt.checked && currentQuestion.note && (
        <div className="note-box">
          <strong>Примечание:</strong> {currentQuestion.note}
        </div>
      )}

      <div className="sheet-actions">
        <div className="action-group">
          <button
            type="button"
            className="btn-secondary"
            onClick={handlePrev}
            disabled={safeIndex === 0}
          >
            Назад
          </button>

          {!currentAttempt.checked ? (
            <button
              type="button"
              className="btn-primary"
              onClick={handleCheck}
              disabled={!canCheck}
            >
              Проверить ответ
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={handleNext}
              disabled={safeIndex >= questions.length - 1}
            >
              {safeIndex >= questions.length - 1 ? 'Конец списка' : 'Следующий вопрос'}
            </button>
          )}

          {!currentAttempt.checked && safeIndex < questions.length - 1 && (
            <button type="button" className="btn-link" onClick={handleNext}>
              Пропустить
            </button>
          )}
        </div>

        <span className="kbd-hint">
          {currentQuestion.type === 'hotspot'
            ? 'Enter: проверить или перейти дальше'
            : 'Клавиши 1–9, 0: выбор ответа, Enter: проверить или далее'}
        </span>
      </div>

      <div className="palette-wrap">
        <button
          type="button"
          className="palette-toggle"
          onClick={() => setShowPalette((prev) => !prev)}
          aria-expanded={showPalette}
        >
          {showPalette ? 'Скрыть карту вопросов' : `Карта вопросов (${questions.length})`}
        </button>

        {showPalette && (
          <div className="palette-grid">
            {questions.map((q, idx) => {
              const att = attempts[q.id];
              const cls = [
                'palette-cell',
                idx === safeIndex ? 'is-current' : '',
                att?.checked ? (att.isCorrect ? 'is-correct' : 'is-wrong') : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={q.id}
                  type="button"
                  className={cls}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Вопрос ${idx + 1}, номер ${q.id}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
