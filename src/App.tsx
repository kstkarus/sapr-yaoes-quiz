import { useCallback, useEffect, useMemo, useState } from 'react';
import { SubjectId } from './types/quiz';
import { SUBJECT_LIST, SUBJECTS } from './data/subjects';
import { PracticeMode } from './components/PracticeMode';
import { ExamMode } from './components/ExamMode';
import { ReferenceMode } from './components/ReferenceMode';
import { loadMistakes, saveMistakes, shuffleArray } from './utils/quizHelpers';

type StudyMode = 'practice' | 'exam' | 'reference';

export function App() {
  const [subjectId, setSubjectId] = useState<SubjectId>('sapr');
  const [mode, setMode] = useState<StudyMode>('practice');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [hideDuplicates, setHideDuplicates] = useState<boolean>(true);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(false);

  const currentSubject = SUBJECTS[subjectId];

  const [mistakeIds, setMistakeIds] = useState<number[]>(() =>
    loadMistakes(SUBJECTS.sapr.mistakesStorageKey),
  );
  // Keep a stable snapshot of mistake IDs when entering mistakes-only mode
  // so answering a question right does not remove it mid-view.
  const [mistakeSessionIds, setMistakeSessionIds] = useState<number[]>([]);

  useEffect(() => {
    saveMistakes(currentSubject.mistakesStorageKey, mistakeIds);
  }, [currentSubject.mistakesStorageKey, mistakeIds]);

  const handleSelectSubject = (nextId: SubjectId) => {
    if (nextId === subjectId) return;
    setSubjectId(nextId);
    setSelectedTopic('all');
    setMistakesOnly(false);
    setMistakeSessionIds([]);
    setMistakeIds(loadMistakes(SUBJECTS[nextId].mistakesStorageKey));
  };

  const toggleMistakesMode = () => {
    setMistakesOnly((prev) => {
      const next = !prev;
      if (next) {
        setMistakeSessionIds(mistakeIds);
        setMode('practice');
      }
      return next;
    });
  };

  const handleRecordResult = useCallback((questionId: number, isCorrect: boolean) => {
    setMistakeIds((prev) => {
      if (isCorrect) {
        return prev.filter((id) => id !== questionId);
      }
      return prev.includes(questionId) ? prev : [...prev, questionId];
    });
  }, []);

  const handleRecordExamMistakes = useCallback((wrongIds: number[]) => {
    if (wrongIds.length === 0) return;
    setMistakeIds((prev) => Array.from(new Set([...prev, ...wrongIds])));
  }, []);

  const handleClearMistakes = useCallback(() => {
    setMistakeIds([]);
    setMistakeSessionIds([]);
    setMistakesOnly(false);
  }, []);

  const duplicateCount = useMemo(
    () => currentSubject.questions.filter((q) => q.duplicateOf !== undefined).length,
    [currentSubject.questions],
  );

  const baseFilteredQuestions = useMemo(() => {
    const activeMistakeSet = mistakesOnly ? new Set(mistakeSessionIds) : null;

    return currentSubject.questions.filter((q) => {
      if (activeMistakeSet && !activeMistakeSet.has(q.id)) return false;
      if (hideDuplicates && q.duplicateOf !== undefined) return false;
      if (selectedTopic !== 'all' && q.topic !== selectedTopic) return false;
      return true;
    });
  }, [currentSubject.questions, hideDuplicates, mistakeSessionIds, mistakesOnly, selectedTopic]);

  const practiceQuestions = useMemo(() => {
    return shuffleQuestions ? shuffleArray(baseFilteredQuestions) : baseFilteredQuestions;
  }, [baseFilteredQuestions, shuffleQuestions]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <div className="header-left">
            <h1 className="brand-title">Тренажёр</h1>

            <div className="subject-switcher" role="group" aria-label="Выбор предмета">
              {SUBJECT_LIST.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  className={`segmented-btn${subjectId === subject.id ? ' is-active' : ''}`}
                  onClick={() => handleSelectSubject(subject.id)}
                  aria-pressed={subjectId === subject.id}
                >
                  {subject.shortTitle} ({subject.questions.length})
                </button>
              ))}
            </div>
          </div>

          <nav className="segmented" aria-label="Режимы обучения">
            <button
              type="button"
              className={`segmented-btn${mode === 'practice' ? ' is-active' : ''}`}
              onClick={() => setMode('practice')}
            >
              Тренировка
            </button>
            <button
              type="button"
              className={`segmented-btn${mode === 'exam' ? ' is-active' : ''}`}
              onClick={() => {
                setMistakesOnly(false);
                setMode('exam');
              }}
            >
              Экзамен
            </button>
            <button
              type="button"
              className={`segmented-btn${mode === 'reference' ? ' is-active' : ''}`}
              onClick={() => {
                setMistakesOnly(false);
                setMode('reference');
              }}
            >
              Справочник
            </button>
          </nav>
        </div>
      </header>

      <main className="workspace">
        {mode !== 'exam' && (
          <div className="toolbar" aria-label="Фильтры и настройки">
            <div className="toolbar-group">
              <label className="field-inline">
                <span>Тема</span>
                <select
                  className="select-control"
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                >
                  <option value="all">Все темы</option>
                  {currentSubject.topics.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </label>

              {duplicateCount > 0 && (
                <label className="switch-label">
                  <input
                    type="checkbox"
                    checked={hideDuplicates}
                    onChange={(e) => setHideDuplicates(e.target.checked)}
                  />
                  Без дублей ({duplicateCount})
                </label>
              )}
            </div>

            <div className="toolbar-group">
              {mode === 'practice' && (
                <>
                  <label className="switch-label">
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                    />
                    Перемешать вопросы
                  </label>

                  <label className="switch-label">
                    <input
                      type="checkbox"
                      checked={shuffleOptions}
                      onChange={(e) => setShuffleOptions(e.target.checked)}
                    />
                    Перемешать ответы
                  </label>
                </>
              )}

              <button
                type="button"
                className={`mistakes-toggle${mistakesOnly ? ' is-active' : ''}`}
                onClick={toggleMistakesMode}
                disabled={mistakeIds.length === 0 && !mistakesOnly}
              >
                Работа над ошибками ({mistakeIds.length})
              </button>
            </div>
          </div>
        )}

        <div style={{ display: mode === 'practice' ? undefined : 'none' }}>
          <PracticeMode
            key={subjectId}
            isActive={mode === 'practice'}
            questions={practiceQuestions}
            explanations={currentSubject.explanations}
            shuffleOptions={shuffleOptions}
            mistakesOnly={mistakesOnly}
            onRecordResult={handleRecordResult}
            onExitMistakesMode={() => setMistakesOnly(false)}
            onClearMistakes={handleClearMistakes}
          />
        </div>

        {mode === 'exam' && (
          <ExamMode
            key={subjectId}
            subjectId={subjectId}
            allQuestions={currentSubject.questions}
            topics={currentSubject.topics}
            explanations={currentSubject.explanations}
            onRecordExamMistakes={handleRecordExamMistakes}
          />
        )}

        {mode === 'reference' && (
          <ReferenceMode
            key={subjectId}
            subjectId={subjectId}
            questions={baseFilteredQuestions}
            explanations={currentSubject.explanations}
          />
        )}
      </main>
    </div>
  );
}

export default App;
