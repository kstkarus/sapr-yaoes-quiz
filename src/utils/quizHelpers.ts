import { HotspotTarget, QuestionType, QuizQuestion } from '../types/quiz';

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single: 'Один вариант',
  multiple: 'Несколько вариантов',
  hotspot: 'Схема прибора',
};

export interface BoardPoint {
  x: number;
  y: number;
}

export interface HotspotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HotspotZone {
  rects: HotspotRect[];
  label: string;
  shortLabel: string;
}

export const HOTSPOT_ZONES: Record<HotspotTarget, HotspotZone> = {
  usb_prog_port: {
    rects: [{ x: 8, y: 130, width: 102, height: 92 }],
    label: 'USB-порт программирования',
    shortLabel: 'USB PROG',
  },
  oscillator_50mhz: {
    rects: [{ x: 268, y: 110, width: 112, height: 86 }],
    label: 'Кварцевый генератор 50 МГц',
    shortLabel: '50 МГц',
  },
  fpga_chip: {
    rects: [{ x: 392, y: 192, width: 176, height: 176 }],
    label: 'ПЛИС Xilinx Spartan-3AN',
    shortLabel: 'FPGA Spartan-3AN',
  },
  scope_run_stop: {
    rects: [{ x: 740, y: 28, width: 92, height: 60 }],
    label: 'Кнопка RUN / STOP',
    shortLabel: 'RUN / STOP',
  },
  scope_vert_position: {
    rects: [
      { x: 444, y: 118, width: 76, height: 76 },
      { x: 530, y: 118, width: 76, height: 76 },
    ],
    label: 'Регулятор вертикального смещения (POSITION)',
    shortLabel: 'VERT POSITION',
  },
  scope_ch1_vert_scale: {
    rects: [{ x: 442, y: 242, width: 80, height: 82 }],
    label: 'Вертикальная развёртка канала 1 (CH1 VOLTS/DIV)',
    shortLabel: 'CH1 VOLTS/DIV',
  },
  scope_ch2_vert_scale: {
    rects: [{ x: 528, y: 242, width: 80, height: 82 }],
    label: 'Вертикальная развёртка канала 2 (CH2 VOLTS/DIV)',
    shortLabel: 'CH2 VOLTS/DIV',
  },
  scope_horiz_scale: {
    rects: [{ x: 626, y: 240, width: 88, height: 86 }],
    label: 'Горизонтальная развёртка (SEC/DIV)',
    shortLabel: 'SEC/DIV',
  },
  scope_ext_trig: {
    rects: [{ x: 628, y: 332, width: 84, height: 72 }],
    label: 'Разъём внешней синхронизации (EXT TRIG)',
    shortLabel: 'EXT TRIG',
  },
};

export function isPointInRect(point: BoardPoint, rect: HotspotRect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

export function isHotspotHit(target: HotspotTarget, point: BoardPoint | null | undefined): boolean {
  if (!point) return false;
  const zone = HOTSPOT_ZONES[target];
  return zone.rects.some((rect) => isPointInRect(point, rect));
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildOptionOrder(optionCount: number, shouldShuffle: boolean): number[] {
  const indices = Array.from({ length: optionCount }, (_, idx) => idx);
  return shouldShuffle ? shuffleArray(indices) : indices;
}

export function isOptionAnswerCorrect(
  question: QuizQuestion,
  selectedOriginalIndices: number[],
): boolean {
  const correct = question.correctIndices ?? [];
  if (correct.length === 0) return false;
  const selectedSet = new Set(selectedOriginalIndices);
  if (selectedSet.size !== correct.length) return false;
  return correct.every((idx) => selectedSet.has(idx));
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadMistakes(storageKey: string): number[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isInteger(id));
  } catch {
    return [];
  }
}

export function saveMistakes(storageKey: string, ids: number[]): void {
  try {
    const unique = Array.from(new Set(ids)).sort((a, b) => a - b);
    window.localStorage.setItem(storageKey, JSON.stringify(unique));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
