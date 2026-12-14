import React, { useRef } from 'react';
import { HotspotTarget } from '../types/quiz';
import { BoardPoint, HOTSPOT_ZONES, isHotspotHit } from '../utils/quizHelpers';

interface TektronixScopeProps {
  target?: HotspotTarget;
  selectedPoint: BoardPoint | null;
  onSelectPoint?: (point: BoardPoint) => void;
  revealed: boolean;
  readOnly?: boolean;
}

const SCOPE_WIDTH = 860;
const SCOPE_HEIGHT = 474;

export const TektronixScope: React.FC<TektronixScopeProps> = ({
  target,
  selectedPoint,
  onSelectPoint,
  revealed,
  readOnly = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleScopeClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly || !onSelectPoint || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((event.clientX - rect.left) / rect.width) * SCOPE_WIDTH;
    const rawY = ((event.clientY - rect.top) / rect.height) * SCOPE_HEIGHT;
    const x = Math.round(Math.max(0, Math.min(SCOPE_WIDTH, rawX)));
    const y = Math.round(Math.max(0, Math.min(SCOPE_HEIGHT, rawY)));
    onSelectPoint({ x, y });
  };

  const targetZone = target ? HOTSPOT_ZONES[target] : null;
  const hit = target ? isHotspotHit(target, selectedPoint) : false;

  // Position revealed target label inside dedicated lower bezel band so controls stay unobstructed
  const labelWidth = 398;
  const labelBoxX = 438;
  const labelBoxY = 436;

  return (
    <div className="board-block">
      <div className="board-frame scope-frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SCOPE_WIDTH} ${SCOPE_HEIGHT}`}
          className={`board-svg scope-svg${readOnly ? ' is-readonly' : ''}`}
          role="img"
          aria-label="Передняя панель цифрового осциллографа Tektronix TDS 2012C"
          onClick={handleScopeClick}
        >
          <defs>
            <linearGradient id="scopeChassis" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4E9EA" />
              <stop offset="100%" stopColor="#CFD7D9" />
            </linearGradient>
            <linearGradient id="knobGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#B8C2C6" />
              <stop offset="100%" stopColor="#859297" />
            </linearGradient>
          </defs>

          {/* Outer Bezel */}
          <rect x="0" y="0" width={SCOPE_WIDTH} height={SCOPE_HEIGHT} fill="#252E32" />
          <rect
            x="10"
            y="10"
            width="840"
            height="420"
            rx="10"
            fill="url(#scopeChassis)"
            stroke="#9BA7AB"
            strokeWidth="2"
          />

          {/* Top Left Tektronix Header */}
          <text x="28" y="38" fill="#17468F" fontSize="15" fontWeight="700">
            Tektronix
          </text>
          <text x="116" y="38" fill="#2A3439" fontSize="13" fontWeight="700">
            TDS 2012C
          </text>
          <text x="208" y="38" fill="#4B585E" fontSize="10.5" fontWeight="600">
            100 MHz · 2 GS/s
          </text>

          {/* Display Screen Frame */}
          <rect x="24" y="54" width="340" height="284" rx="8" fill="#1C2428" stroke="#5D6B71" strokeWidth="1.5" />
          <rect x="38" y="68" width="312" height="256" rx="4" fill="#0B1620" />

          {/* Graticule Grid (10x8) */}
          <g stroke="#1C394B" strokeWidth="1">
            {Array.from({ length: 9 }).map((_, idx) => (
              <line
                key={`vx-${idx}`}
                x1={38 + (idx + 1) * 31.2}
                y1="68"
                x2={38 + (idx + 1) * 31.2}
                y2="324"
              />
            ))}
            {Array.from({ length: 7 }).map((_, idx) => (
              <line
                key={`hz-${idx}`}
                x1="38"
                y1={68 + (idx + 1) * 32}
                x2="350"
                y2={68 + (idx + 1) * 32}
              />
            ))}
          </g>
          {/* Center cross axes */}
          <line x1="194" y1="68" x2="194" y2="324" stroke="#2D5770" strokeWidth="1.2" />
          <line x1="38" y1="196" x2="350" y2="196" stroke="#2D5770" strokeWidth="1.2" />

          {/* Oscilloscope Waveforms (CH1 yellow, CH2 cyan) */}
          <polyline
            fill="none"
            stroke="#FACC15"
            strokeWidth="2.2"
            points="38,164 70,164 70,116 116,116 116,164 162,164 162,116 208,116 208,164 254,164 254,116 300,116 300,164 350,164"
          />
          <polyline
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.2"
            points="38,272 92,272 92,226 154,226 154,272 216,272 216,226 278,226 278,272 350,272"
          />

          {/* Screen OSD Strip */}
          <rect x="38" y="302" width="312" height="22" fill="rgba(11, 22, 32, 0.85)" />
          <text x="48" y="317" fill="#FACC15" fontSize="10" fontWeight="700">
            CH1 2.00V
          </text>
          <text x="122" y="317" fill="#38BDF8" fontSize="10" fontWeight="700">
            CH2 2.00V
          </text>
          <text x="200" y="317" fill="#E2ECE9" fontSize="10" fontWeight="600">
            M 250us
          </text>
          <text x="275" y="317" fill="#4ADE80" fontSize="10" fontWeight="700">
            Trig&apos;d
          </text>

          {/* 5 Display Softkeys */}
          {Array.from({ length: 5 }).map((_, idx) => (
            <rect
              key={`soft-${idx}`}
              x="376"
              y={88 + idx * 46}
              width="34"
              height="24"
              rx="4"
              fill="#7A868C"
              stroke="#4D575C"
            />
          ))}

          {/* Bottom-left Power, Probe Comp & USB Host */}
          <g>
            <circle cx="56" cy="382" r="14" fill="#909CA1" stroke="#535D61" />
            <text x="56" y="408" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
              POWER
            </text>

            <rect x="122" y="366" width="52" height="22" rx="3" fill="#252D31" />
            <text x="148" y="402" fill="#2A3439" fontSize="9" fontWeight="600" textAnchor="middle">
              USB
            </text>

            <rect x="220" y="364" width="66" height="26" rx="3" fill="#CFD7D9" stroke="#859196" />
            <line x1="234" y1="377" x2="248" y2="377" stroke="#22282B" strokeWidth="2.5" />
            <line x1="258" y1="377" x2="272" y2="377" stroke="#22282B" strokeWidth="2.5" />
            <text x="253" y="404" fill="#2A3439" fontSize="8.5" fontWeight="600" textAnchor="middle">
              PROBE COMP
            </text>
          </g>

          {/* Top-Right Utility Row & RUN/STOP */}
          <rect x="438" y="24" width="398" height="68" rx="6" fill="#D2DADC" stroke="#A1AEB3" />
          {[
            { x: 448, y: 34, label: 'SAVE' },
            { x: 500, y: 34, label: 'MEAS' },
            { x: 552, y: 34, label: 'ACQ' },
            { x: 604, y: 34, label: 'UTIL' },
            { x: 656, y: 34, label: 'AUTO' },
            { x: 448, y: 62, label: 'DISP' },
            { x: 500, y: 62, label: 'CURS' },
            { x: 552, y: 62, label: 'HELP' },
            { x: 604, y: 62, label: 'DEF' },
            { x: 656, y: 62, label: 'SINGLE' },
          ].map((btn) => (
            <g key={btn.label}>
              <rect
                x={btn.x}
                y={btn.y}
                width="44"
                height="20"
                rx="3"
                fill="#7D898F"
                stroke="#4B5559"
              />
              <text
                x={btn.x + 22}
                y={btn.y + 13}
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                textAnchor="middle"
              >
                {btn.label}
              </text>
            </g>
          ))}

          {/* RUN / STOP Button (Target: scope_run_stop) */}
          <g>
            <rect
              x="748"
              y="34"
              width="76"
              height="46"
              rx="6"
              fill="#1E7B48"
              stroke="#124E2D"
              strokeWidth="2"
            />
            <text x="786" y="55" fill="#FFFFFF" fontSize="11.5" fontWeight="700" textAnchor="middle">
              RUN /
            </text>
            <text x="786" y="70" fill="#FFFFFF" fontSize="11.5" fontWeight="700" textAnchor="middle">
              STOP
            </text>
          </g>

          {/* VERTICAL Section */}
          <rect x="438" y="102" width="174" height="314" rx="6" fill="#D5DDDF" stroke="#9AA8AD" />
          <rect x="438" y="102" width="174" height="20" rx="4" fill="#2A3439" />
          <text x="525" y="116" fill="#FFFFFF" fontSize="10" fontWeight="700" textAnchor="middle">
            VERTICAL
          </text>

          {/* CH1 & CH2 POSITION Knobs (Target: scope_vert_position) */}
          {[
            { cx: 482, label: 'CH1' },
            { cx: 568, label: 'CH2' },
          ].map((ch) => (
            <g key={ch.label}>
              <circle cx={ch.cx} cy="154" r="20" fill="url(#knobGrad)" stroke="#4C565A" strokeWidth="1.5" />
              <circle cx={ch.cx} cy="154" r="11" fill="#637075" />
              <line x1={ch.cx} y1="136" x2={ch.cx} y2="145" stroke="#1E2528" strokeWidth="2.5" />
            </g>
          ))}
          <text x="525" y="188" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            POSITION
          </text>

          {/* CH1 / MATH / CH2 Buttons */}
          <rect x="462" y="200" width="36" height="24" rx="4" fill="#EAB308" stroke="#9A7404" />
          <text x="480" y="216" fill="#1E2428" fontSize="11" fontWeight="700" textAnchor="middle">
            1
          </text>
          <rect x="506" y="200" width="38" height="24" rx="4" fill="#DC2626" stroke="#8C1818" />
          <text x="525" y="216" fill="#FFFFFF" fontSize="9.5" fontWeight="700" textAnchor="middle">
            MATH
          </text>
          <rect x="552" y="200" width="36" height="24" rx="4" fill="#0284C7" stroke="#075985" />
          <text x="570" y="216" fill="#FFFFFF" fontSize="11" fontWeight="700" textAnchor="middle">
            2
          </text>

          {/* CH1 & CH2 VOLTS/DIV Knobs (Targets: scope_ch1_vert_scale, scope_ch2_vert_scale) */}
          {[
            { cx: 482, color: '#EAB308', text: 'CH1' },
            { cx: 568, color: '#0284C7', text: 'CH2' },
          ].map((ch) => (
            <g key={ch.text}>
              <circle cx={ch.cx} cy="278" r="28" fill="url(#knobGrad)" stroke="#4C565A" strokeWidth="1.8" />
              <circle cx={ch.cx} cy="278" r="17" fill="#5A666B" />
              <circle cx={ch.cx} cy="278" r="7" fill={ch.color} />
              <line x1={ch.cx} y1="252" x2={ch.cx} y2="262" stroke="#1E2528" strokeWidth="2.5" />
            </g>
          ))}
          <text x="525" y="320" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            VOLTS / DIV (SCALE)
          </text>

          {/* CH1 & CH2 BNC Jacks */}
          {[
            { cx: 482, label: 'CH 1' },
            { cx: 568, label: 'CH 2' },
          ].map((bnc) => (
            <g key={bnc.label}>
              <circle cx={bnc.cx} cy="364" r="19" fill="#BFC7CA" stroke="#5F6B70" strokeWidth="1.5" />
              <circle cx={bnc.cx} cy="364" r="12" fill="#2E3538" />
              <circle cx={bnc.cx} cy="364" r="4" fill="#D4AF37" />
              <text x={bnc.cx} y="400" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
                {bnc.label}
              </text>
            </g>
          ))}

          {/* HORIZONTAL Section */}
          <rect x="620" y="102" width="100" height="314" rx="6" fill="#D5DDDF" stroke="#9AA8AD" />
          <rect x="620" y="102" width="100" height="20" rx="4" fill="#2A3439" />
          <text x="670" y="116" fill="#FFFFFF" fontSize="9.5" fontWeight="700" textAnchor="middle">
            HORIZONTAL
          </text>

          {/* Horizontal POSITION Knob */}
          <circle cx="670" cy="154" r="20" fill="url(#knobGrad)" stroke="#4C565A" strokeWidth="1.5" />
          <circle cx="670" cy="154" r="11" fill="#637075" />
          <line x1="670" y1="136" x2="670" y2="145" stroke="#1E2528" strokeWidth="2.5" />
          <text x="670" y="188" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            POSITION
          </text>

          {/* HORIZ MENU & SET TO ZERO */}
          <rect x="630" y="200" width="38" height="24" rx="4" fill="#7D898F" stroke="#4B5559" />
          <text x="649" y="216" fill="#FFFFFF" fontSize="8" fontWeight="700" textAnchor="middle">
            MENU
          </text>
          <rect x="672" y="200" width="38" height="24" rx="4" fill="#7D898F" stroke="#4B5559" />
          <text x="691" y="216" fill="#FFFFFF" fontSize="8" fontWeight="700" textAnchor="middle">
            ZERO
          </text>

          {/* SEC / DIV Horizontal Scale Knob (Target: scope_horiz_scale) */}
          <circle cx="670" cy="278" r="29" fill="url(#knobGrad)" stroke="#4C565A" strokeWidth="1.8" />
          <circle cx="670" cy="278" r="17" fill="#5A666B" />
          <line x1="670" y1="251" x2="670" y2="262" stroke="#1E2528" strokeWidth="2.5" />
          <text x="670" y="320" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            SEC / DIV
          </text>

          {/* EXT TRIG BNC Jack (Target: scope_ext_trig) */}
          <circle cx="670" cy="364" r="19" fill="#BFC7CA" stroke="#5F6B70" strokeWidth="1.5" />
          <circle cx="670" cy="364" r="12" fill="#2E3538" />
          <circle cx="670" cy="364" r="4" fill="#D4AF37" />
          <text x="670" y="400" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            EXT TRIG
          </text>

          {/* TRIGGER Section */}
          <rect x="728" y="102" width="108" height="314" rx="6" fill="#D5DDDF" stroke="#9AA8AD" />
          <rect x="728" y="102" width="108" height="20" rx="4" fill="#2A3439" />
          <text x="782" y="116" fill="#FFFFFF" fontSize="10" fontWeight="700" textAnchor="middle">
            TRIGGER
          </text>

          {/* Trigger LEVEL Knob */}
          <circle cx="782" cy="154" r="21" fill="url(#knobGrad)" stroke="#4C565A" strokeWidth="1.5" />
          <circle cx="782" cy="154" r="12" fill="#637075" />
          <line x1="782" y1="135" x2="782" y2="145" stroke="#1E2528" strokeWidth="2.5" />
          <text x="782" y="188" fill="#2A3439" fontSize="9.5" fontWeight="700" textAnchor="middle">
            LEVEL
          </text>

          {/* Trigger Buttons */}
          {[
            { y: 204, label: 'TRIG MENU' },
            { y: 242, label: 'SET TO 50%' },
            { y: 280, label: 'FORCE TRIG' },
            { y: 344, label: 'TRIG VIEW' },
          ].map((btn) => (
            <g key={btn.label}>
              <rect
                x="744"
                y={btn.y}
                width="76"
                height="26"
                rx="4"
                fill="#7D898F"
                stroke="#4B5559"
              />
              <text
                x="782"
                y={btn.y + 17}
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                textAnchor="middle"
              >
                {btn.label}
              </text>
            </g>
          ))}

          {/* Revealed Target Highlight Overlay */}
          {revealed && targetZone && (
            <g>
              {targetZone.rects.map((rect, idx) => (
                <rect
                  key={idx}
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.height}
                  rx="8"
                  fill="rgba(34, 197, 94, 0.24)"
                  stroke="#16A34A"
                  strokeWidth="3"
                  strokeDasharray="8 5"
                />
              ))}
              <rect
                x={labelBoxX}
                y={labelBoxY}
                width={labelWidth}
                height="28"
                rx="6"
                fill="#0E2418"
                stroke="#4ADE80"
                strokeWidth="1.5"
              />
              <text
                x={labelBoxX + labelWidth / 2}
                y={labelBoxY + 18}
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="700"
                textAnchor="middle"
              >
                {targetZone.label}
              </text>
            </g>
          )}

          {/* User Selected Crosshair Marker */}
          {selectedPoint && (
            <g>
              {(() => {
                const markerColor = !revealed ? '#FACC15' : hit ? '#22C55E' : '#EF4444';
                return (
                  <>
                    <circle
                      cx={selectedPoint.x}
                      cy={selectedPoint.y}
                      r="16"
                      fill="rgba(14, 36, 24, 0.45)"
                      stroke={markerColor}
                      strokeWidth="2.5"
                    />
                    <line
                      x1={selectedPoint.x - 22}
                      y1={selectedPoint.y}
                      x2={selectedPoint.x + 22}
                      y2={selectedPoint.y}
                      stroke={markerColor}
                      strokeWidth="2"
                    />
                    <line
                      x1={selectedPoint.x}
                      y1={selectedPoint.y - 22}
                      x2={selectedPoint.x}
                      y2={selectedPoint.y + 22}
                      stroke={markerColor}
                      strokeWidth="2"
                    />
                    <circle cx={selectedPoint.x} cy={selectedPoint.y} r="4" fill={markerColor} />
                  </>
                );
              })()}
            </g>
          )}
        </svg>
      </div>

      <div className="board-caption">
        <span>
          {readOnly
            ? targetZone
              ? `Целевой элемент: ${targetZone.label}`
              : 'Передняя панель осциллографа Tektronix TDS 2012C'
            : selectedPoint
              ? `Выбрана точка (${selectedPoint.x}, ${selectedPoint.y}). Можно уточнить кликом.`
              : 'Нажмите или коснитесь нужного регулятора или разъёма на осциллографе.'}
        </span>
        {revealed && selectedPoint && targetZone && (
          <span style={{ fontWeight: 600, color: hit ? 'var(--correct)' : 'var(--wrong)' }}>
            {hit ? 'Попадание в целевую область' : 'Мимо целевой области'}
          </span>
        )}
      </div>
    </div>
  );
};
