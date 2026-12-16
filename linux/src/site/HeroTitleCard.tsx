/**
 * Authentic COD MW4-style hand-written Hero title card matching the exact proportions,
 * tight vertical rhythm, matching top/bottom script scale, and right-tucked signature
 * placement of the "OUT IN THE COLD / JOHN PRICE" reference.
 */
export function HeroTitleCard() {
  return (
    <div className="w-[min(100%,510px)] select-none">
      {/* 1. Top ballpoint kicker: tucked tightly above the left edge of BLOOM,
             matching the visual height & pen weight of FOR LINUX below */}
      <div className="relative z-10 -mb-2.5 ml-1.5 origin-left -rotate-[1deg] sm:ml-2.5">
        <svg
          viewBox="0 0 436 52"
          fill="none"
          role="img"
          aria-label="Little Systems · Arch Linux"
          className="block h-auto w-[min(92%,390px)] overflow-visible"
        >
          <defs>
            <mask id="bl-kicker-write-mask" maskUnits="userSpaceOnUse">
              <rect width="436" height="52" fill="black" />
              <path
                d="M 2 34 C 14 14, 28 34, 44 24 C 58 14, 72 32, 88 24"
                stroke="white"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-kicker-w1"
              />
              <path
                d="M 94 32 C 114 14, 134 34, 156 24 C 176 14, 194 32, 214 24"
                stroke="white"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-kicker-w2"
              />
              <path
                d="M 220 26 C 242 18, 266 32, 288 24 C 300 18, 310 28, 320 26"
                stroke="white"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-kicker-w3"
              />
              <path
                d="M 324 32 C 344 14, 366 34, 390 24 C 406 16, 420 28, 434 24"
                stroke="white"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-kicker-w4"
              />
            </mask>
          </defs>
          <g mask="url(#bl-kicker-write-mask)">
            <text
              x="4"
              y="38"
              fill="#e6effb"
              fillOpacity="0.88"
              stroke="#e6effb"
              strokeOpacity="0.88"
              strokeWidth="0.6"
              fontFamily="var(--font-script)"
              fontSize="31"
              letterSpacing="0.3"
            >
              Little Systems · Arch Linux
            </text>
          </g>
        </svg>
      </div>

      {/* 2. Sleek wide felt-tip marker "BLOOM" + hugged continuous chalk scribble + right-tucked "FOR LINUX" */}
      <h1 className="block w-full" aria-label="BLOOM FOR LINUX">
        {/* Slightly flatter, wider widescreen proportion matching OUT IN THE COLD */}
        <div
          className="origin-left"
          style={{ transform: "rotate(-1deg) skewX(-6deg) scaleY(0.84)" }}
        >
          <svg
            viewBox="0 0 536 128"
            fill="none"
            aria-hidden="true"
            className="block h-auto w-full overflow-visible"
          >
            <defs>
              <mask id="bl-bloom-write-mask" maskUnits="userSpaceOnUse">
                <rect width="536" height="128" fill="black" />
                {/* B — vertical downstem -> upper belly -> lower belly */}
                <path
                  d="M 28 14 L 22 114"
                  stroke="white"
                  strokeWidth="40"
                  strokeLinecap="round"
                  pathLength={100}
                  className="bl-b-1"
                />
                <path
                  d="M 26 24 C 88 12, 108 42, 84 56 C 64 66, 36 64, 28 64 C 98 60, 116 94, 86 110 C 60 120, 26 114, 18 112"
                  stroke="white"
                  strokeWidth="42"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-b-2"
                />
                {/* L — downstem sweeping across base */}
                <path
                  d="M 122 14 L 112 108 L 182 106"
                  stroke="white"
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-l-1"
                />
                {/* First O — centered at (228, 68) covering 100% of left & right arcs */}
                <path
                  d="M 244 26 C 204 20, 184 52, 190 84 C 196 112, 240 116, 264 90 C 282 68, 274 30, 238 24"
                  stroke="white"
                  strokeWidth="56"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-o1-1"
                />
                {/* Second O — centered at (334, 68) covering 100% of left & right arcs */}
                <path
                  d="M 350 26 C 310 20, 290 52, 296 84 C 302 112, 346 116, 370 90 C 388 68, 380 30, 344 24"
                  stroke="white"
                  strokeWidth="56"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-o2-1"
                />
                {/* M — left leg -> center V -> right leg */}
                <path
                  d="M 396 114 L 414 18"
                  stroke="white"
                  strokeWidth="46"
                  strokeLinecap="round"
                  pathLength={100}
                  className="bl-m-1"
                />
                <path
                  d="M 416 22 L 452 88 L 494 18 L 508 114"
                  stroke="white"
                  strokeWidth="48"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-m-2"
                />
              </mask>
            </defs>

            <g mask="url(#bl-bloom-write-mask)">
              <text
                x="8"
                y="110"
                textLength="504"
                lengthAdjust="spacing"
                fill="#007aff"
                fontFamily="var(--font-marker)"
                fontSize="126"
              >
                BLOOM
              </text>
            </g>
          </svg>
        </div>

        {/* 3. Single continuous chalk scribble hugged tightly right below BLOOM */}
        <svg
          viewBox="0 0 540 42"
          fill="none"
          aria-hidden="true"
          className="relative z-10 -mt-3.5 block h-auto w-full overflow-visible"
        >
          <g style={{ filter: "url(#bl-chalk-stroke)" }}>
            <path
              d="M 68 7 C 198 4, 354 3, 484 5 C 494 5.5, 492 10.5, 478 11 C 346 12, 194 13, 62 16 C 50 16.5, 52 20, 66 19.5 C 212 17, 368 15, 504 16 C 514 16.5, 510 20, 494 20.5 C 342 23, 174 27, 4 38"
              stroke="#e6effb"
              strokeOpacity="0.54"
              strokeWidth="4.0"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              className="bl-scribble-one"
            />
          </g>
        </svg>

        {/* 4. Handwritten ballpoint signature "FOR LINUX" in Nothing You Could Do */}
        <div className="-mt-2 ml-auto mr-2 w-[min(66%,285px)] origin-left -rotate-[1deg] sm:mr-5">
          <svg
            viewBox="0 0 285 52"
            fill="none"
            aria-hidden="true"
            className="block h-auto w-full overflow-visible"
          >
            <defs>
              <mask id="bl-forlinux-write-mask" maskUnits="userSpaceOnUse">
                <rect width="285" height="52" fill="black" />
                {/* Word 1: FOR */}
                <path
                  d="M 2 34 C 18 14, 38 34, 60 24 C 76 16, 90 30, 106 24"
                  stroke="white"
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-sign-w1"
                />
                {/* Word 2: LINUX */}
                <path
                  d="M 122 34 C 146 14, 174 34, 206 24 C 234 14, 258 32, 282 22"
                  stroke="white"
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="bl-sign-w2"
                />
              </mask>
            </defs>
            <g mask="url(#bl-forlinux-write-mask)">
              <text
                x="6"
                y="38"
                fill="#e6effb"
                fillOpacity="0.92"
                stroke="#e6effb"
                strokeOpacity="0.92"
                strokeWidth="0.65"
                fontFamily="var(--font-script)"
                fontSize="35"
                letterSpacing="1.6"
              >
                For LINUX
              </text>
            </g>
          </svg>
        </div>
      </h1>
    </div>
  );
}
