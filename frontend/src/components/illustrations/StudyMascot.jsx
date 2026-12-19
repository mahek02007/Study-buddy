export const StudyMascot = ({ className = '' }) => {
  return (
    <div className={`relative mx-auto w-full max-w-sm ${className}`}>
      <svg
        viewBox="0 0 380 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto drop-shadow-[0_18px_36px_rgba(101,72,207,0.12)]"
        role="img"
        aria-label="Friendly pastel Study Buddy owl mascot reading a book surrounded by soft sparkles"
      >
        {/* Soft background blobs */}
        <circle cx="195" cy="175" r="130" fill="#ECE7FF" />
        <ellipse cx="115" cy="225" rx="68" ry="52" fill="#FFE9DE" opacity="0.85" />
        <ellipse cx="278" cy="122" rx="56" ry="44" fill="#DCF5EC" opacity="0.9" />

        {/* Subtle sparkle stars */}
        <path
          d="M84 96L87.5 106.5L98 110L87.5 113.5L84 124L80.5 113.5L70 110L80.5 106.5L84 96Z"
          fill="#FF9F7D"
        />
        <path
          d="M306 206L309 214L317 217L309 220L306 228L303 220L295 217L303 214L306 206Z"
          fill="#7C62E8"
        />
        <circle cx="294" cy="84" r="7" fill="#FFFFFF" stroke="#B9EBD9" strokeWidth="4" />
        <circle cx="72" cy="186" r="5" fill="#FFD4BF" />

        {/* Cute floating idea card */}
        <g transform="translate(242 62)">
          <rect width="74" height="46" rx="14" fill="#FFFFFF" stroke="#DBD1FF" strokeWidth="2.5" />
          <rect x="14" y="15" width="34" height="6" rx="3" fill="#A089FF" />
          <rect x="14" y="27" width="46" height="5" rx="2.5" fill="#DCF5EC" />
        </g>

        {/* Owl body */}
        <ellipse cx="190" cy="212" rx="74" ry="78" fill="#FFFFFF" stroke="#7C62E8" strokeWidth="3.5" />
        <ellipse cx="190" cy="228" rx="48" ry="50" fill="#F6F4FF" />

        {/* Ears / tufts */}
        <path
          d="M134 150C128 124 142 108 158 122C162 126 164 134 162 142"
          fill="#DBD1FF"
          stroke="#7C62E8"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M246 150C252 124 238 108 222 122C218 126 216 134 218 142"
          fill="#DBD1FF"
          stroke="#7C62E8"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Wings */}
        <path
          d="M122 198C100 208 98 242 126 254"
          fill="#ECE7FF"
          stroke="#7C62E8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M258 198C280 208 282 242 254 254"
          fill="#ECE7FF"
          stroke="#7C62E8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Glasses & friendly eyes */}
        <circle cx="164" cy="176" r="22" fill="#FFFDF9" stroke="#6548CF" strokeWidth="3.5" />
        <circle cx="216" cy="176" r="22" fill="#FFFDF9" stroke="#6548CF" strokeWidth="3.5" />
        <path d="M186 176H194" stroke="#6548CF" strokeWidth="3.5" strokeLinecap="round" />

        <circle cx="166" cy="177" r="8" fill="#27223D" />
        <circle cx="169" cy="174" r="3" fill="#FFFFFF" />
        <circle cx="214" cy="177" r="8" fill="#27223D" />
        <circle cx="217" cy="174" r="3" fill="#FFFFFF" />

        {/* Rosy cheeks */}
        <ellipse cx="141" cy="196" rx="9" ry="5" fill="#FFD4BF" />
        <ellipse cx="239" cy="196" rx="9" ry="5" fill="#FFD4BF" />

        {/* Beak */}
        <path
          d="M182 192L190 204L198 192C195 188 185 188 182 192Z"
          fill="#FF9F7D"
          stroke="#F07E57"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Cute mint graduation cap */}
        <path
          d="M138 122L190 98L242 122L190 142L138 122Z"
          fill="#B9EBD9"
          stroke="#2F9E79"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M236 125V152" stroke="#FF9F7D" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="236" cy="156" r="5" fill="#FF9F7D" />

        {/* Open book */}
        <path
          d="M126 244C126 237 132 232 139 232H178C184.6 232 190 237.4 190 244V290C190 290 176 282 158 282H134C129.6 282 126 278.4 126 274V244Z"
          fill="#FFFFFF"
          stroke="#6548CF"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M254 244C254 237 248 232 241 232H202C195.4 232 190 237.4 190 244V290C190 290 204 282 222 282H246C250.4 282 254 278.4 254 274V244Z"
          fill="#DCF5EC"
          stroke="#6548CF"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Book page lines */}
        <path d="M142 250H174" stroke="#DBD1FF" strokeWidth="4" strokeLinecap="round" />
        <path d="M142 262H166" stroke="#DBD1FF" strokeWidth="4" strokeLinecap="round" />
        <path d="M206 250H238" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        <path d="M206 262H230" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

        {/* Ground shadow */}
        <ellipse cx="190" cy="306" rx="92" ry="11" fill="#DBD1FF" opacity="0.55" />
      </svg>
    </div>
  );
};
