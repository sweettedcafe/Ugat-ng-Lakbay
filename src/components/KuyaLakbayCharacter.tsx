import { CSSProperties } from 'react';
import { MascotAction, MascotOutfit } from '../types/mascot';

interface KuyaLakbayCharacterProps {
  outfit: MascotOutfit;
  action: MascotAction;
  isWalking?: boolean;
  facingLeft?: boolean;
  className?: string;
}

/**
 * Animated SVG mascot rig for Kuya Lakbay.
 *
 * Joint coordinates match transform-origin rules in src/index.css:
 * - Waist/torso pivot: (83, 123)
 * - Left hip: (74, 120)   | Right hip: (92, 120)
 * - Left shoulder: (64, 82) | Right shoulder: (101, 82)
 * - Eyes blink center: (83, 45.5)
 *
 * No animated <g> carries an inline SVG transform attribute so CSS keyframe
 * rotations always stay locked to the exact anatomical joint.
 */
export function KuyaLakbayCharacter({
  outfit,
  action,
  isWalking = false,
  facingLeft = false,
  className = '',
}: KuyaLakbayCharacterProps) {
  const skinMain = '#C68652';
  const skinShadow = '#AC6E3E';
  const hairDark = '#1E1916';
  const hairSheen = '#3B3028';

  const palette = {
    filipino: {
      top: '#F5EFE1',
      topShade: '#E2D8BF',
      sleeve: '#F2EBD9',
      bottom: '#1F2937',
      bottomShade: '#111827',
      shoe: '#4A2C1A',
      shoeSole: '#2D1A0E',
    },
    katutubo: {
      top: '#1E3A5F',
      topShade: '#152A46',
      sleeve: '#C68652',
      bottom: '#262323',
      bottomShade: '#171414',
      shoe: '#6B4226',
      shoeSole: '#3D2414',
    },
    volunteer: {
      top: '#1B4332',
      topShade: '#122E22',
      sleeve: '#2D6A4F',
      bottom: '#8C7A5B',
      bottomShade: '#6E5F45',
      shoe: '#5C4028',
      shoeSole: '#E5DFD3',
    },
  }[outfit];

  const isBending = !isWalking && (action === 'plant' || action === 'cleanup');

  const torsoAnimClass = isWalking
    ? 'mascot-walk-bounce'
    : isBending
      ? 'mascot-dip-body'
      : 'mascot-breathe';

  const puffStyleA = {
    '--puff-x': '10px',
  } as CSSProperties;

  const puffStyleB = {
    '--puff-x': '-8px',
    animationDelay: '0.45s',
  } as CSSProperties;

  return (
    <svg
      viewBox="0 0 180 180"
      className={`overflow-visible select-none transition-transform duration-200 ${className}`}
      style={{
        transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)',
        transformOrigin: 'center center',
      }}
      role="img"
      aria-label={`Kuya Lakbay wearing ${outfit} attire, ${isWalking ? 'walking' : action}`}
    >
      {/* Ground shadow */}
      <ellipse
        cx="84"
        cy="163"
        rx={!isWalking && (action === 'plant' || action === 'cleanup') ? 48 : 34}
        ry="7"
        fill="rgba(18,46,34,0.22)"
      />

      {/* Grounded environmental props (drawn behind/beside character) */}
      {!isWalking && action === 'plant' && (
        <g>
          <ellipse cx="131" cy="158" rx="22" ry="8" fill="#5C3B24" />
          <ellipse cx="131" cy="155" rx="18" ry="5.5" fill="#7C5438" />

          <g className="mascot-seedling-pop">
            <path
              d="M131 154 C131 144 130 136 131 128"
              stroke="#15803D"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M131 139 C122 137 116 131 118 125 C124 124 130 131 131 139 Z"
              fill="#22C55E"
            />
            <path
              d="M131 136 C140 134 147 127 145 121 C138 121 132 128 131 136 Z"
              fill="#4ADE80"
            />
            <path
              d="M131 129 C127 122 129 116 133 116 C136 119 135 124 131 129 Z"
              fill="#86EFAC"
            />
          </g>

          <circle cx="124" cy="148" r="2.2" fill="#7C5438" className="mascot-soil-puff" style={puffStyleA} />
          <circle cx="138" cy="149" r="1.9" fill="#5C3B24" className="mascot-soil-puff" style={puffStyleB} />
        </g>
      )}

      {!isWalking && action === 'water' && (
        <g>
          <ellipse cx="144" cy="158" rx="19" ry="7" fill="#5C3B24" />
          <ellipse cx="144" cy="155" rx="15" ry="4.8" fill="#7C5438" />

          <g className="mascot-seedling-pop">
            <path
              d="M144 155 C144 144 145 137 144 126"
              stroke="#15803D"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M144 138 C135 136 129 129 131 123 C138 123 143 130 144 138 Z"
              fill="#16A34A"
            />
            <path
              d="M144 134 C154 132 160 125 157 119 C150 120 145 126 144 134 Z"
              fill="#22C55E"
            />
            <circle cx="144" cy="124" r="3" fill="#FDE047" />
          </g>
        </g>
      )}

      {!isWalking && action === 'cleanup' && (
        <g>
          {/* Woven eco-sack beside Kuya Lakbay */}
          <path
            d="M36 158 C34 142 36 132 42 127 L54 127 C60 132 62 142 60 158 Z"
            fill="#B08968"
            stroke="#7F5539"
            strokeWidth="1.4"
          />
          <path d="M40 127 Q48 132 56 127" stroke="#7F5539" strokeWidth="2" fill="none" />
          <path
            d="M43 127 L40 121 M48 128 L48 120 M53 127 L56 121"
            stroke="#9C6644"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M43 141 L53 141 M42 147 L54 147" stroke="#1B4332" strokeWidth="1.6" opacity="0.65" />

          {/* Litter lifted into the eco-sack */}
          <g className="mascot-trash-lift">
            <rect
              x="131"
              y="148"
              width="9"
              height="12"
              rx="3"
              fill="#93C5FD"
              stroke="#2563EB"
              strokeWidth="1"
              transform="rotate(24 135 154)"
            />
            <rect x="133" y="145" width="5" height="3.5" rx="1" fill="#0F766E" transform="rotate(24 135 154)" />
          </g>
        </g>
      )}

      {!isWalking && action === 'sweep' && (
        <g>
          <ellipse cx="136" cy="153" rx="4.5" ry="2.4" fill="#D97706" className="mascot-leaf-swirl" />
          <ellipse
            cx="144"
            cy="156"
            rx="4"
            ry="2"
            fill="#84CC16"
            className="mascot-leaf-swirl"
            style={{ animationDelay: '0.45s' }}
          />
          <ellipse
            cx="129"
            cy="156"
            rx="3.8"
            ry="1.9"
            fill="#B45309"
            className="mascot-leaf-swirl"
            style={{ animationDelay: '0.9s' }}
          />
        </g>
      )}

      {!isWalking && action === 'recycle' && (
        <g>
          <path
            d="M126 100 L128 104 L132 106 L128 108 L126 112 L124 108 L120 106 L124 104 Z"
            fill="#FACC15"
            className="mascot-float-up"
          />
          <circle cx="48" cy="108" r="3" fill="#4ADE80" className="mascot-float-up" style={{ animationDelay: '0.6s' }} />
        </g>
      )}

      {/* Legs (pivot strictly around hips 74,120 and 92,120) */}
      <g>
        <g className={isWalking ? 'mascot-walk-leg-a' : undefined}>
          {outfit === 'volunteer' || outfit === 'katutubo' ? (
            <>
              <rect x="67" y="118" width="14" height="17" rx="5" fill={palette.bottom} />
              {outfit === 'katutubo' && (
                <>
                  <rect x="67" y="129" width="14" height="3.2" fill="#991B1B" />
                  <rect x="67" y="132" width="14" height="1.6" fill="#EAB308" />
                </>
              )}
              <rect x="68.5" y="133" width="11" height="20" rx="5" fill={skinMain} />
              {outfit === 'volunteer' && <rect x="67" y="146" width="14" height="5" rx="2" fill="#E5DFD3" />}
            </>
          ) : (
            <rect x="66.5" y="118" width="15" height="35" rx="6" fill={palette.bottom} />
          )}

          <ellipse cx="73" cy="156" rx="10" ry="5.5" fill={palette.shoe} />
          <rect x="63.5" y="156.5" width="19" height="3.2" rx="1.6" fill={palette.shoeSole} />
          {outfit === 'katutubo' && <path d="M68 153 Q73 149 78 153" stroke="#C68652" strokeWidth="2.6" fill="none" />}
        </g>

        <g className={isWalking ? 'mascot-walk-leg-b' : undefined}>
          {outfit === 'volunteer' || outfit === 'katutubo' ? (
            <>
              <rect x="85" y="118" width="14" height="17" rx="5" fill={palette.bottomShade} />
              {outfit === 'katutubo' && (
                <>
                  <rect x="85" y="129" width="14" height="3.2" fill="#991B1B" />
                  <rect x="85" y="132" width="14" height="1.6" fill="#EAB308" />
                </>
              )}
              <rect x="86.5" y="133" width="11" height="20" rx="5" fill={skinShadow} />
              {outfit === 'volunteer' && <rect x="85" y="146" width="14" height="5" rx="2" fill="#E5DFD3" />}
            </>
          ) : (
            <rect x="84.5" y="118" width="15" height="35" rx="6" fill={palette.bottomShade} />
          )}

          <ellipse cx="93" cy="156" rx="10" ry="5.5" fill={palette.shoe} />
          <rect x="83.5" y="156.5" width="19" height="3.2" rx="1.6" fill={palette.shoeSole} />
          {outfit === 'katutubo' && <path d="M88 153 Q93 149 98 153" stroke="#B27242" strokeWidth="2.6" fill="none" />}
        </g>
      </g>

      {/* Upper body group (pivots strictly around waist 83,123) */}
      <g className={torsoAnimClass}>
        {/* Left supporting arm (pivots strictly around left shoulder 64,82) */}
        <g className={isWalking ? 'mascot-walk-arm-a' : undefined}>
          <circle cx="64" cy="82" r="6" fill={palette.sleeve} />
          <path
            d="M64 82 C54 89 51 102 55 113"
            stroke={palette.sleeve}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="55"
            cy="115"
            r="5.6"
            fill={outfit === 'volunteer' && action === 'cleanup' ? '#0F766E' : skinMain}
          />
        </g>

        {/* Torso */}
        <rect
          x="61"
          y="73"
          width="44"
          height="50"
          rx="15"
          fill={palette.top}
          stroke={outfit === 'filipino' ? '#D6CAAE' : 'none'}
          strokeWidth="1.2"
        />

        {/* Filipino Barong Tagalog */}
        {outfit === 'filipino' && (
          <g>
            <path d="M96 76 C103 82 105 100 101 118 L96 121 Z" fill={palette.topShade} opacity="0.55" />
            <path d="M77 73 L83 80 L89 73 Z" fill="#FFFFFF" />
            <path d="M73 72 Q83 77 93 72" stroke="#D1C4A4" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <rect x="75" y="79" width="16" height="31" rx="3" fill="#EDE3CB" opacity="0.82" />
            <line x1="83" y1="77" x2="83" y2="112" stroke="#B8A782" strokeWidth="1.5" />
            <path
              d="M78 85 L80 87 L78 89 M88 85 L86 87 L88 89 M78 93 L80 95 L78 97 M88 93 L86 95 L88 97 M78 101 L80 103 L78 105 M88 101 L86 103 L88 105"
              stroke="#A59268"
              strokeWidth="1.2"
              fill="none"
              strokeLinecap="round"
            />
            {[83, 91, 99].map((y) => (
              <circle key={y} cx="83" cy={y} r="1.4" fill="#FDFCF7" stroke="#A59268" strokeWidth="0.6" />
            ))}
            <line x1="65" y1="115" x2="101" y2="115" stroke="#C8BA98" strokeWidth="1.4" strokeDasharray="3 2" />
          </g>
        )}

        {/* Katutubo / Abel-Itneg Inspired Heritage Attire */}
        {outfit === 'katutubo' && (
          <g>
            <rect x="61" y="88" width="44" height="10" fill="#991B1B" />
            <rect x="61" y="90.5" width="44" height="2" fill="#EAB308" />
            <rect x="61" y="94.5" width="44" height="1.8" fill="#FAF5EB" />
            <path
              d="M68 93 L71 89.5 L74 93 L71 96.5 Z M80 93 L83 89.5 L86 93 L83 96.5 Z M92 93 L95 89.5 L98 93 L95 96.5 Z"
              fill="none"
              stroke="#FAF5EB"
              strokeWidth="1"
            />
            <path d="M64 75 L103 114 L96 121 L61 85 Z" fill="#991B1B" opacity="0.92" />
            <path d="M64 79 L99 114" stroke="#EAB308" strokeWidth="1.6" strokeDasharray="4 3" />
            <path d="M72 75 Q83 88 94 75" stroke="#78350F" strokeWidth="2" fill="none" />
            <circle cx="74" cy="78" r="2.1" fill="#D97706" />
            <circle cx="78.5" cy="81" r="2.1" fill="#FAF5EB" />
            <circle cx="83" cy="82" r="2.4" fill="#991B1B" />
            <circle cx="87.5" cy="81" r="2.1" fill="#FAF5EB" />
            <circle cx="92" cy="78" r="2.1" fill="#D97706" />
            <rect x="61" y="111" width="44" height="11" rx="4" fill="#991B1B" />
            <rect x="61" y="114.5" width="44" height="2" fill="#EAB308" />
            <rect x="61" y="118" width="44" height="1.8" fill="#FAF5EB" />
            <rect x="78" y="118" width="10" height="14" rx="2" fill="#991B1B" />
            <rect x="78" y="125" width="10" height="2" fill="#EAB308" />
            <rect x="78" y="129" width="10" height="2" fill="#FAF5EB" />
          </g>
        )}

        {/* Eco-Volunteer Field Attire */}
        {outfit === 'volunteer' && (
          <g>
            <path d="M72 74 L83 87 L94 74 Z" fill="#0F766E" />
            <path d="M76 74 L83 83 L90 74 Z" fill="#D8F3DC" />
            <circle cx="83" cy="83" r="3" fill="#14B8A6" />
            <path d="M81 85 L79 92 L85 90 Z" fill="#14B8A6" />
            <circle cx="91" cy="90" r="6" fill="#D8F3DC" opacity="0.95" />
            <path
              d="M91 93.5 L91 88.5 M91 90.5 C88 90 87.5 87 90 87 C91 87 91 89 91 90.5 M91 89.5 C94 89 94.5 86.5 92 86.5 C91 86.5 91 88 91 89.5"
              stroke="#1B4332"
              strokeWidth="1.2"
              fill="#2D6A4F"
              strokeLinecap="round"
            />
            <rect x="61" y="114" width="44" height="6" rx="2" fill="#4A3728" />
            <rect x="79" y="113.5" width="8" height="7" rx="1.5" fill="#D97706" />
            <rect x="66" y="121" width="11" height="8" rx="2" fill="#7D6B4F" opacity="0.8" />
          </g>
        )}

        {/* Neck */}
        <rect x="76.5" y="65" width="13" height="12" rx="5" fill={skinShadow} />

        {/* Head */}
        <g>
          <circle cx="57" cy="48" r="6" fill={skinShadow} />
          <circle cx="109" cy="48" r="6" fill={skinShadow} />
          <ellipse cx="83" cy="46" rx="26.5" ry="26" fill={skinMain} />
          <ellipse cx="67.5" cy="53" rx="4.5" ry="2.6" fill="#D97766" opacity="0.32" />
          <ellipse cx="98.5" cy="53" rx="4.5" ry="2.6" fill="#D97766" opacity="0.32" />

          {/* Eyebrows */}
          <path d="M68 38.5 Q73 35.5 78 38" stroke={hairDark} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M88 38 Q93 35.5 98 38.5" stroke={hairDark} strokeWidth="2.4" strokeLinecap="round" fill="none" />

          {/* Eyes */}
          <g className="mascot-blink">
            <ellipse cx="73" cy="45.5" rx="3.4" ry="4" fill="#1E1916" />
            <circle cx="74.2" cy="44" r="1.2" fill="#FFFFFF" />
            <ellipse cx="93" cy="45.5" rx="3.4" ry="4" fill="#1E1916" />
            <circle cx="94.2" cy="44" r="1.2" fill="#FFFFFF" />
          </g>

          {/* Nose */}
          <path d="M83 48 Q86 52 82.5 53.5" stroke={skinShadow} strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* Smile */}
          {action === 'wave' || action === 'recycle' ? (
            <g>
              <path d="M74 56 Q83 65 92 56 Z" fill="#7F1D1D" />
              <path d="M76 56.5 Q83 59 90 56.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </g>
          ) : (
            <path d="M74 56.5 Q83 63.5 92 56.5" stroke="#6B3226" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          )}

          {/* Hair */}
          <path
            d="M55.5 44 C54 25 67 16 84 16 C100 16 112 25 110.5 44 C106 34 98 28 86 28 C77 28 70 33 66 36 C62 34 58 38 55.5 44 Z"
            fill={hairDark}
          />
          <path d="M68 23 C75 19 87 19 96 24" stroke={hairSheen} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />

          {/* Katutubo Headband */}
          {outfit === 'katutubo' && (
            <g>
              <path d="M56 32 Q83 25 110 32 L110 39 Q83 32 56 39 Z" fill="#991B1B" />
              <path d="M57 35 Q83 28.5 109 35" stroke="#EAB308" strokeWidth="1.8" fill="none" />
              <path
                d="M66 34.5 L69 31.5 L72 34.5 L69 37.5 Z M79 32.5 L82 29.5 L85 32.5 L82 35.5 Z M92 33.5 L95 30.5 L98 33.5 L95 36.5 Z"
                fill="#FAF5EB"
                opacity="0.9"
              />
            </g>
          )}

          {/* Volunteer Cap */}
          {outfit === 'volunteer' && (
            <g>
              <path d="M56 34 C56 17 110 17 110 34 Z" fill="#0F766E" />
              <path d="M54 34 Q83 26 112 34 L117 37 Q88 33 54 36 Z" fill="#1B4332" />
              <circle cx="83" cy="24" r="4.5" fill="#D8F3DC" />
              <path
                d="M83 26.5 L83 22.5 M83 24 C81 23 81 21.5 82.8 22 M83 23.5 C85 22.5 85.2 21 83.2 21.8"
                stroke="#1B4332"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>

        {/* Right action arm — drawn directly in viewBox coords, pivoted strictly at (101, 82) */}
        {isWalking ? (
          <g className="mascot-walk-arm-b">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C111 89 114 102 110 113"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="110" cy="115" r="5.5" fill={skinMain} />
          </g>
        ) : action === 'wave' ? (
          <g className="mascot-wave-arm">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C113 76 119 64 123 52"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="124" cy="49" r="6" fill={skinMain} />
            <path
              d="M120 45 L119 41 M124 43 L124 39 M128 45 L130 41"
              stroke={skinMain}
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ) : action === 'plant' ? (
          <g className="mascot-trowel-dig">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C112 92 119 104 123 118"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            {/* Trowel handle + blade gripped cleanly by hand */}
            <rect
              x="121"
              y="120"
              width="5"
              height="12"
              rx="2"
              fill="#8B5A2B"
              transform="rotate(-22 123 125)"
            />
            <path d="M122 130 L132 144 L125 148 L116 134 Z" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
            <circle cx="124" cy="120" r="5.6" fill={skinMain} />
          </g>
        ) : action === 'water' ? (
          <g className="mascot-water-pour">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C112 88 119 96 122 106"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />

            {/* Watering can handle + body connected tightly at wrist/hand (123,108) */}
            <path d="M119 106 C112 106 112 115 119 115" stroke="#115E59" strokeWidth="2.8" fill="none" />
            <rect x="119" y="102" width="20" height="15" rx="4" fill="#0F766E" />
            <path d="M138 110 L149 103 L151 106 L139 114 Z" fill="#14B8A6" />
            <circle cx="151" cy="104.5" r="2.8" fill="#0F766E" />
            <circle cx="122" cy="108" r="5.6" fill={skinMain} />

            {/* Falling water droplets */}
            <circle cx="152" cy="111" r="2.1" fill="#38BDF8" className="mascot-droplet" />
            <circle
              cx="148"
              cy="114"
              r="1.8"
              fill="#0EA5E9"
              className="mascot-droplet"
              style={{ animationDelay: '0.32s' }}
            />
            <circle
              cx="155"
              cy="115"
              r="1.7"
              fill="#7DD3FC"
              className="mascot-droplet"
              style={{ animationDelay: '0.62s' }}
            />
          </g>
        ) : action === 'cleanup' ? (
          <g className="mascot-picker-grab">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C113 90 119 100 123 112"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            {/* Litter picker tongs gripped cleanly by hand */}
            <line x1="123" y1="112" x2="139" y2="144" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M137 142 L143 148 M139 140 L134 147" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="124" cy="114" r="5.6" fill={outfit === 'volunteer' ? '#0F766E' : skinMain} />
          </g>
        ) : action === 'sweep' ? (
          <g className="mascot-sweep-broom">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C111 92 115 102 117 110"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            {/* Traditional walis tingting broom gripped tightly */}
            <line x1="113" y1="104" x2="133" y2="136" stroke="#991B1B" strokeWidth="4" strokeLinecap="round" />
            <line x1="114" y1="106" x2="119" y2="115" stroke="#EAB308" strokeWidth="3" />
            <path d="M130 132 L149 153 L125 154 Z" fill="#C9A25B" stroke="#8F6A2E" strokeWidth="1" />
            <path d="M132 135 L131 153 M134 137 L137 153 M135 137 L143 153" stroke="#8F6A2E" strokeWidth="1.2" opacity="0.7" />
            <circle cx="117" cy="112" r="5.6" fill={skinMain} />
          </g>
        ) : (
          <g className="mascot-recycle-lift">
            <circle cx="101" cy="82" r="6" fill={palette.sleeve} />
            <path
              d="M101 82 C111 88 116 98 118 106"
              stroke={palette.sleeve}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            {/* Recycling bin gripped on its upper rim */}
            <rect x="107" y="98" width="28" height="30" rx="5" fill="#15803D" stroke="#14532D" strokeWidth="1.5" />
            <rect x="105" y="95" width="32" height="6" rx="2.5" fill="#16A34A" />
            <path d="M121 107 L127 117 L115 117 Z" fill="none" stroke="#ECFDF3" strokeWidth="2.1" strokeLinejoin="round" />
            <circle cx="118" cy="106" r="5.6" fill={skinMain} />
          </g>
        )}
      </g>
    </svg>
  );
}
