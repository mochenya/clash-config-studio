// Both devices share a face and shoes so switching platforms keeps the same character.
export function DeviceArt({ desktop }: { desktop: boolean }) {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true" className="device">
      <g stroke="#161513" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none">
        <ellipse cx="166" cy="182" rx="105" ry="6" fill="#161513" stroke="none" />
        <path d="M150 127 Q143 157 95 148 M188 131 L207 170" strokeWidth="13" />
        <g fill="#fffdf5">
          <path d="M106 141L91 128Q81 121 76 132L62 164Q58 178 72 177Q84 176 95 156L102 158Z" />
          <path d="M67 175L86 130M91 153l-7-3M95 146l-7-3" />
          <path d="M192 159L215 154L224 161Q249 154 251 176L250 181H191Z" />
          <path d="M192 174H250M222 160l-3 6M230 160l-3 6" />
        </g>
        <path d="M138 79Q92 69 87 104 M204 88Q241 122 261 84" strokeWidth="11" />
        <path
          fill="#fffdf5"
          d="M76 95L100 101L96 110Q108 128 96 127Q89 137 81 130Q63 134 66 117L74 104Z"
        />
        <path d="M74 104l22 6M81 130l-2-8 M96 127l-4-8" />
        <g transform="rotate(12 262 83)">
          <path
            fill="#fffdf5"
            d="M250 95V84Q226 66 241 60L249 63V36Q256 23 262 37V54L272 33Q286 29 283 43L274 62Q294 70 274 85V95Z"
          />
          <path d="M250 84H274M249 63q21 6 9 16M274 62q-16 4-4 12" />
        </g>
        <g transform="rotate(10 166 89)">
          {desktop ? (
            <>
              <rect x="95" y="34" width="147" height="107" rx="10" fill="#161513" />
              <rect x="101" y="28" width="147" height="107" rx="10" fill="#fffdf5" />
              <rect x="112" y="39" width="125" height="78" rx="4" fill="#ffda38" />
              <path d="M213 126h15" />
            </>
          ) : (
            <>
              <rect x="117" y="16" width="99" height="136" rx="16" fill="#161513" />
              <rect x="124" y="11" width="99" height="136" rx="16" fill="#fffdf5" />
              <rect x="133" y="21" width="81" height="109" rx="9" fill="#ffda38" />
              <path d="M161 138h25M164 28h20" />
            </>
          )}
          <g fill="#161513" stroke="none">
            <ellipse cx="163" cy="67" rx="5.5" ry="13" />
            <ellipse cx="188" cy="67" rx="5.5" ry="13" />
          </g>
          <path d="M153 88q20 30 43-1M149 91l7-6M193 84l7 6" />
        </g>
        <path fill="#ffda38" d="M53 16Q55 41 78 42Q54 46 52 68Q49 45 27 43Q50 39 53 16Z" />
        <path
          fill="#fffdf5"
          d="M278 112Q280 130 297 132Q280 135 277 152Q274 135 257 132Q274 129 278 112Z"
        />
        <path d="M14 82h46M39 96h16M25 110h20M300 48l10-7M292 26l4-12" />
      </g>
    </svg>
  );
}
