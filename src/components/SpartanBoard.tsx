import React, { useRef } from 'react';
import { HotspotTarget } from '../types/quiz';
import { BoardPoint, HOTSPOT_ZONES, isHotspotHit } from '../utils/quizHelpers';

interface SpartanBoardProps {
  target?: HotspotTarget;
  selectedPoint: BoardPoint | null;
  onSelectPoint?: (point: BoardPoint) => void;
  revealed: boolean;
  readOnly?: boolean;
}

const BOARD_WIDTH = 800;
const BOARD_HEIGHT = 540;

export const SpartanBoard: React.FC<SpartanBoardProps> = ({
  target,
  selectedPoint,
  onSelectPoint,
  revealed,
  readOnly = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleBoardClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly || !onSelectPoint || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((event.clientX - rect.left) / rect.width) * BOARD_WIDTH;
    const rawY = ((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT;
    const x = Math.round(Math.max(0, Math.min(BOARD_WIDTH, rawX)));
    const y = Math.round(Math.max(0, Math.min(BOARD_HEIGHT, rawY)));
    onSelectPoint({ x, y });
  };

  const targetZone = target ? HOTSPOT_ZONES[target] : null;
  const targetRect = targetZone?.rects[0] ?? null;
  const hit = target ? isHotspotHit(target, selectedPoint) : false;

  const labelBoxX = targetRect
    ? Math.max(24, Math.min(BOARD_WIDTH - 244, targetRect.x + targetRect.width / 2 - 110))
    : 0;
  const labelBoxY = targetRect
    ? targetRect.y > 70
      ? targetRect.y - 34
      : targetRect.y + targetRect.height + 8
    : 0;

  return (
    <div className="board-block">
      <div className="board-frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
          className={`board-svg${readOnly ? ' is-readonly' : ''}`}
          role="img"
          aria-label="Схема отладочной платы Digilent Spartan-3AN Starter Kit"
          onClick={handleBoardClick}
        >
          <defs>
            <linearGradient id="pcbGreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A6F40" />
              <stop offset="100%" stopColor="#12502E" />
            </linearGradient>
            <linearGradient id="metalSilver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4E9EC" />
              <stop offset="50%" stopColor="#BDC7CD" />
              <stop offset="100%" stopColor="#94A1A9" />
            </linearGradient>
            <linearGradient id="fpgaBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2A2F33" />
              <stop offset="100%" stopColor="#181B1E" />
            </linearGradient>
          </defs>

          {/* Outer matte backdrop */}
          <rect x="0" y="0" width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="#0E2418" />

          {/* Main PCB Substrate */}
          <rect
            x="18"
            y="18"
            width="764"
            height="504"
            rx="12"
            fill="url(#pcbGreen)"
            stroke="#2E8B57"
            strokeWidth="2"
          />

          {/* Subtle PCB copper traces */}
          <g stroke="#24804B" strokeWidth="1.5" fill="none" opacity="0.7">
            <path d="M 90 172 H 210 L 245 210 H 395" />
            <path d="M 90 182 H 204 L 238 220 H 395" />
            <path d="M 324 178 V 210 L 350 236 H 395" />
            <path d="M 332 178 V 202 L 358 228 H 395" />
            <path d="M 308 70 V 140 L 348 180 V 205" />
            <path d="M 412 64 V 150 L 440 178 V 200" />
            <path d="M 555 260 H 680 L 712 228" />
            <path d="M 555 275 H 680 L 712 243" />
            <path d="M 480 355 V 385 H 410" />
            <path d="M 495 355 V 420 H 445" />
            <path d="M 255 240 H 395" />
            <path d="M 255 255 H 395" />
            <path d="M 190 382 V 330 L 240 280 H 395" />
          </g>

          {/* Four Corner Mounting Holes */}
          {[
            [36, 36],
            [764, 36],
            [36, 504],
            [764, 504],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="10" fill="#C9A84C" />
              <circle cx={cx} cy={cy} r="5.5" fill="#0E2418" />
            </g>
          ))}

          {/* Top Edge Connectors */}
          {/* Pmod / JTAG Headers J1, J2 */}
          <g>
            <rect x="92" y="24" width="76" height="32" rx="3" fill="#1E2224" stroke="#6E7B73" />
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i}>
                <circle cx={102 + i * 11} cy="34" r="2.2" fill="#D4AF37" />
                <circle cx={102 + i * 11} cy="46" r="2.2" fill="#D4AF37" />
              </g>
            ))}
            <text x="130" y="70" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              JTAG / PMOD
            </text>
          </g>

          {/* VGA Connector (Blue) */}
          <g>
            <rect x="234" y="12" width="110" height="52" rx="4" fill="url(#metalSilver)" stroke="#556068" />
            <rect x="246" y="18" width="86" height="34" rx="4" fill="#1D5CA8" stroke="#133D70" />
            <text x="289" y="39" fill="#FFFFFF" fontSize="12" fontWeight="700" textAnchor="middle">
              VGA
            </text>
          </g>

          {/* PS/2 Port (Purple) */}
          <g>
            <rect x="366" y="14" width="52" height="48" rx="4" fill="#6A3EA1" stroke="#472770" />
            <circle cx="392" cy="38" r="14" fill="#2B1A42" />
            <text x="392" y="76" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              PS/2
            </text>
          </g>

          {/* Audio 3.5mm Jacks */}
          <g>
            <rect x="436" y="18" width="78" height="40" rx="3" fill="#23282B" stroke="#5E6963" />
            <circle cx="452" cy="36" r="9" fill="#5DBB63" stroke="#181C1E" strokeWidth="2" />
            <circle cx="475" cy="36" r="9" fill="#E27396" stroke="#181C1E" strokeWidth="2" />
            <circle cx="498" cy="36" r="9" fill="#5CA4EA" stroke="#181C1E" strokeWidth="2" />
            <text x="475" y="72" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              AUDIO
            </text>
          </g>

          {/* RS-232 DB9 Serial Connectors */}
          <g>
            <rect x="534" y="12" width="112" height="52" rx="4" fill="url(#metalSilver)" stroke="#556068" />
            <rect x="548" y="18" width="84" height="34" rx="4" fill="#24292E" stroke="#111417" />
            <text x="590" y="39" fill="#F0F4F2" fontSize="11" fontWeight="700" textAnchor="middle">
              RS-232
            </text>
          </g>

          {/* SMA & Power Regulators Top-Right */}
          <g>
            <rect x="668" y="24" width="46" height="40" rx="3" fill="#222629" stroke="#5A6660" />
            <circle cx="691" cy="44" r="10" fill="#D4AF37" />
            <circle cx="691" cy="44" r="4" fill="#181B1E" />
            <text x="691" y="78" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              CLK IN
            </text>
          </g>

          {/* Left Edge: 5V Power Jack */}
          <g>
            <rect x="12" y="68" width="66" height="50" rx="4" fill="#1F2427" stroke="#59645E" />
            <circle cx="32" cy="93" r="11" fill="#0C0E10" stroke="#7A8680" strokeWidth="2" />
            <circle cx="32" cy="93" r="3.5" fill="#C9A84C" />
            <text x="48" y="132" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              5V DC
            </text>
            {/* Power LED */}
            <circle cx="94" cy="84" r="4.5" fill="#FF4B3E" />
            <text x="94" y="100" fill="#DDECE2" fontSize="9" textAnchor="middle">
              PWR
            </text>
          </g>

          {/* Left Edge: USB Type-B Programming Port (Target: usb_prog_port) */}
          <g>
            <rect
              x="12"
              y="142"
              width="76"
              height="66"
              rx="4"
              fill="url(#metalSilver)"
              stroke="#535D63"
              strokeWidth="1.5"
            />
            <rect x="20" y="154" width="46" height="42" rx="3" fill="#252A2E" />
            <polygon points="30,162 56,162 60,168 60,182 56,188 30,188" fill="#101315" />
            <rect x="35" y="170" width="18" height="10" rx="1" fill="#D4AF37" />
            <text x="50" y="220" fill="#FFFFFF" fontSize="10.5" fontWeight="700" textAnchor="middle">
              USB PROG
            </text>
          </g>

          {/* Left Edge: Ethernet RJ45 */}
          <g>
            <rect
              x="12"
              y="236"
              width="82"
              height="78"
              rx="4"
              fill="url(#metalSilver)"
              stroke="#535D63"
              strokeWidth="1.5"
            />
            <rect x="22" y="250" width="54" height="50" rx="2" fill="#1A1E21" />
            <rect x="80" y="244" width="8" height="10" fill="#F2C94C" />
            <rect x="80" y="296" width="8" height="10" fill="#27AE60" />
            <text x="53" y="328" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              ETHERNET
            </text>
          </g>

          {/* Supporting Memory & Flash ICs */}
          {/* DDR2 SDRAM */}
          <g>
            <rect x="148" y="196" width="102" height="108" rx="4" fill="#1D2225" stroke="#535F59" />
            {Array.from({ length: 8 }).map((_, idx) => (
              <g key={idx}>
                <rect x="141" y={206 + idx * 12} width="7" height="5" fill="#C9D1D6" />
                <rect x="250" y={206 + idx * 12} width="7" height="5" fill="#C9D1D6" />
              </g>
            ))}
            <text x="199" y="246" fill="#D0DAD4" fontSize="11" fontWeight="700" textAnchor="middle">
              DDR2
            </text>
            <text x="199" y="262" fill="#9FB0A7" fontSize="9.5" textAnchor="middle">
              SDRAM
            </text>
          </g>

          {/* Voltage Regulators */}
          <g>
            <rect x="148" y="106" width="76" height="48" rx="3" fill="#1F2427" stroke="#525E58" />
            <text x="186" y="134" fill="#C7D3CC" fontSize="9.5" fontWeight="600" textAnchor="middle">
              REG 1.2V / 3.3V
            </text>
          </g>

          {/* 50 MHz Crystal Oscillator (Target: oscillator_50mhz) */}
          <g>
            {/* Solder Pads */}
            <rect x="282" y="124" width="14" height="12" rx="1.5" fill="#D4AF37" />
            <rect x="352" y="124" width="14" height="12" rx="1.5" fill="#D4AF37" />
            <rect x="282" y="168" width="14" height="12" rx="1.5" fill="#D4AF37" />
            <rect x="352" y="168" width="14" height="12" rx="1.5" fill="#D4AF37" />
            {/* Metal Can */}
            <rect
              x="288"
              y="128"
              width="72"
              height="48"
              rx="5"
              fill="url(#metalSilver)"
              stroke="#5C686E"
              strokeWidth="1.5"
            />
            <rect
              x="294"
              y="134"
              width="60"
              height="36"
              rx="3"
              fill="none"
              stroke="#8B989F"
              strokeWidth="1"
            />
            <circle cx="299" cy="162" r="2.2" fill="#3B454A" />
            <text x="324" y="150" fill="#1B2428" fontSize="11" fontWeight="700" textAnchor="middle">
              50.000
            </text>
            <text x="324" y="163" fill="#2F3B42" fontSize="9.5" fontWeight="600" textAnchor="middle">
              MHz
            </text>
            <text x="324" y="191" fill="#FFFFFF" fontSize="10" fontWeight="600" textAnchor="middle">
              X1 OSC
            </text>
          </g>

          {/* Platform Flash / SPI Flash */}
          <g>
            <rect x="578" y="114" width="76" height="58" rx="4" fill="#1F2427" stroke="#535F59" />
            <text x="616" y="140" fill="#D0DAD4" fontSize="10" fontWeight="600" textAnchor="middle">
              FLASH
            </text>
            <text x="616" y="154" fill="#9FB0A7" fontSize="9" textAnchor="middle">
              SPI / PROM
            </text>
          </g>

          {/* Main Xilinx Spartan-3AN FPGA Chip (Target: fpga_chip) */}
          <g>
            {/* Package silkscreen courtyard */}
            <rect
              x="398"
              y="198"
              width="164"
              height="164"
              rx="6"
              fill="none"
              stroke="#DDECE2"
              strokeWidth="1.2"
              strokeDasharray="6 4"
            />
            {/* Substrate BGA border */}
            <rect
              x="406"
              y="206"
              width="148"
              height="148"
              rx="5"
              fill="#274E3B"
              stroke="#12271C"
              strokeWidth="1.5"
            />
            {/* Molded Silicon Package */}
            <rect
              x="416"
              y="216"
              width="128"
              height="128"
              rx="4"
              fill="url(#fpgaBody)"
              stroke="#48534E"
              strokeWidth="1.2"
            />
            {/* Pin-1 orientation marker */}
            <circle cx="428" cy="228" r="3.5" fill="#94A39B" />
            <text x="480" y="264" fill="#F4F7F5" fontSize="15" fontWeight="700" textAnchor="middle">
              XILINX
            </text>
            <text x="480" y="286" fill="#9AD6B6" fontSize="12" fontWeight="600" textAnchor="middle">
              SPARTAN-3AN
            </text>
            <text x="480" y="306" fill="#C4D1CA" fontSize="10.5" fontWeight="500" textAnchor="middle">
              XC3S700AN
            </text>
          </g>

          {/* Right Edge: Hirose FX2 Expansion Connector */}
          <g>
            <rect x="708" y="128" width="54" height="218" rx="4" fill="#1F2427" stroke="#627069" />
            {Array.from({ length: 14 }).map((_, idx) => (
              <rect key={idx} x="724" y={142 + idx * 14} width="22" height="5" rx="1" fill="#C9A84C" />
            ))}
            <text x="735" y="362" fill="#DDECE2" fontSize="10" fontWeight="600" textAnchor="middle">
              FX2 EXP
            </text>
          </g>

          {/* Board Title Silkscreen */}
          <text x="646" y="314" fill="#DDECE2" fontSize="11.5" fontWeight="700" textAnchor="middle">
            DIGILENT
          </text>
          <text x="646" y="330" fill="#BBD4C4" fontSize="9.5" fontWeight="600" textAnchor="middle">
            SPARTAN-3AN
          </text>
          <text x="646" y="344" fill="#BBD4C4" fontSize="9.5" fontWeight="600" textAnchor="middle">
            STARTER KIT
          </text>

          {/* Bottom-Left: 2x16 Character LCD */}
          <g>
            <rect x="44" y="378" width="286" height="122" rx="6" fill="#181D1A" stroke="#5C6962" />
            <rect x="64" y="398" width="246" height="74" rx="3" fill="#639647" stroke="#2D4A22" strokeWidth="2" />
            {/* 16x2 character matrix cells */}
            {Array.from({ length: 16 }).map((_, col) => (
              <g key={col}>
                <rect x={73 + col * 14.4} y="410" width="10" height="18" rx="1" fill="#4E7A36" />
                <rect x={73 + col * 14.4} y="440" width="10" height="18" rx="1" fill="#4E7A36" />
              </g>
            ))}
            <text x="187" y="492" fill="#CFDCD4" fontSize="10" fontWeight="600" textAnchor="middle">
              2x16 CHARACTER LCD
            </text>
          </g>

          {/* Bottom-Right: 8 User LEDs */}
          <g>
            {Array.from({ length: 8 }).map((_, idx) => (
              <g key={idx}>
                <rect x={378 + idx * 26} y="388" width="16" height="12" rx="2" fill="#1D2225" />
                <circle cx={386 + idx * 26} cy="394" r="4" fill="#4ADE80" />
              </g>
            ))}
            <text x="480" y="416" fill="#DDECE2" fontSize="9.5" fontWeight="600" textAnchor="middle">
              LED 7..0
            </text>
          </g>

          {/* Bottom-Right: 4 Slide Switches */}
          <g>
            {Array.from({ length: 4 }).map((_, idx) => (
              <g key={idx}>
                <rect
                  x={378 + idx * 34}
                  y="432"
                  width="24"
                  height="52"
                  rx="3"
                  fill="#1C2124"
                  stroke="#68766F"
                />
                <rect x={383 + idx * 34} y="458" width="14" height="18" rx="2" fill="#D5DCE0" />
              </g>
            ))}
            <text x="441" y="502" fill="#DDECE2" fontSize="9.5" fontWeight="600" textAnchor="middle">
              SW 3..0
            </text>
          </g>

          {/* Bottom-Right: Rotary Encoder */}
          <g>
            <rect x="538" y="430" width="66" height="60" rx="5" fill="#1F2427" stroke="#66736C" />
            <circle cx="571" cy="460" r="21" fill="#32393E" stroke="#9AA8A1" strokeWidth="1.5" />
            <circle cx="571" cy="460" r="10" fill="#191D20" />
            <text x="571" y="505" fill="#DDECE2" fontSize="9.5" fontWeight="600" textAnchor="middle">
              ROTARY
            </text>
          </g>

          {/* Bottom-Right: 4 Push Buttons */}
          <g>
            {[
              { x: 682, y: 400, label: 'N' },
              { x: 644, y: 436, label: 'W' },
              { x: 720, y: 436, label: 'E' },
              { x: 682, y: 470, label: 'S' },
            ].map((btn) => (
              <g key={btn.label}>
                <rect x={btn.x} y={btn.y} width="32" height="30" rx="4" fill="#23282B" stroke="#78867F" />
                <circle cx={btn.x + 16} cy={btn.y + 15} r="9" fill="#111416" stroke="#9AA8A1" />
              </g>
            ))}
            <text x="698" y="514" fill="#DDECE2" fontSize="9.5" fontWeight="600" textAnchor="middle">
              BTN N/S/E/W
            </text>
          </g>

          {/* Revealed Target Highlight Overlay */}
          {revealed && targetZone && targetRect && (
            <g>
              {targetZone.rects.map((rect, idx) => (
                <rect
                  key={idx}
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.height}
                  rx="8"
                  fill="rgba(34, 197, 94, 0.22)"
                  stroke="#4ADE80"
                  strokeWidth="3"
                  strokeDasharray="8 5"
                />
              ))}
              <rect
                x={labelBoxX}
                y={labelBoxY}
                width="220"
                height="28"
                rx="6"
                fill="#0E2418"
                stroke="#4ADE80"
                strokeWidth="1.5"
              />
              <text
                x={labelBoxX + 110}
                y={labelBoxY + 18}
                fill="#FFFFFF"
                fontSize="12.5"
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
                const markerColor = !revealed
                  ? '#FACC15'
                  : hit
                    ? '#4ADE80'
                    : '#F87171';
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
              ? `Целевой узел: ${targetZone.label}`
              : 'Схема отладочной платы Spartan-3AN'
            : selectedPoint
              ? `Выбрана точка (${selectedPoint.x}, ${selectedPoint.y}). Можно уточнить кликом.`
              : 'Нажмите или коснитесь нужного узла на схеме платы.'}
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
