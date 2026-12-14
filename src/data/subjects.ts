import { SubjectConfig, SubjectId } from '../types/quiz';
import { QUESTIONS, TOPICS } from './questions';
import { EXPLANATIONS } from './explanations';
import { YAOES_QUESTIONS, YAOES_TOPICS } from './yaoesQuestions';
import { YAOES_EXPLANATIONS } from './explanations/yaoes';

export const SUBJECTS: Record<SubjectId, SubjectConfig> = {
  sapr: {
    id: 'sapr',
    shortTitle: 'САПР ПЛИС',
    fullTitle: 'САПР ПЛИС (Xilinx ISE и Spartan-3A)',
    questions: QUESTIONS,
    topics: TOPICS,
    explanations: EXPLANATIONS,
    mistakesStorageKey: 'sapr_quiz_mistakes_v1',
  },
  yaoes: {
    id: 'yaoes',
    shortTitle: 'ЯОЭС',
    fullTitle: 'Языки описания электронных схем (VHDL и Tektronix TDS 2012C)',
    questions: YAOES_QUESTIONS,
    topics: YAOES_TOPICS,
    explanations: YAOES_EXPLANATIONS,
    mistakesStorageKey: 'yaoes_quiz_mistakes_v1',
  },
};

export const SUBJECT_LIST: SubjectConfig[] = [SUBJECTS.sapr, SUBJECTS.yaoes];
