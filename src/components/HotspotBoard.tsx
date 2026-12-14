import React from 'react';
import { HotspotTarget } from '../types/quiz';
import { BoardPoint } from '../utils/quizHelpers';
import { SpartanBoard } from './SpartanBoard';
import { TektronixScope } from './TektronixScope';

interface HotspotBoardProps {
  target?: HotspotTarget;
  selectedPoint: BoardPoint | null;
  onSelectPoint?: (point: BoardPoint) => void;
  revealed: boolean;
  readOnly?: boolean;
}

export const HotspotBoard: React.FC<HotspotBoardProps> = (props) => {
  if (props.target?.startsWith('scope_')) {
    return <TektronixScope {...props} />;
  }
  return <SpartanBoard {...props} />;
};
