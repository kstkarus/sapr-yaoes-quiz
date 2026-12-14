export type SubjectId = 'sapr' | 'yaoes';

export type QuestionType = 'single' | 'multiple' | 'hotspot';

export type HotspotTarget =
  | 'oscillator_50mhz'
  | 'fpga_chip'
  | 'usb_prog_port'
  | 'scope_run_stop'
  | 'scope_ext_trig'
  | 'scope_horiz_scale'
  | 'scope_vert_position'
  | 'scope_ch1_vert_scale'
  | 'scope_ch2_vert_scale';

export interface QuizQuestion {
  id: number;
  topic: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctIndices?: number[];
  hotspotTarget?: HotspotTarget;
  duplicateOf?: number;
  note?: string;
}

export interface SubjectConfig {
  id: SubjectId;
  shortTitle: string;
  fullTitle: string;
  questions: QuizQuestion[];
  topics: string[];
  explanations: Record<number, string>;
  mistakesStorageKey: string;
}
