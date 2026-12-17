import { TextPressure } from "./TextPressure";

interface HeroTitleCardProps {
  introReady?: boolean;
}

export function HeroTitleCard({ introReady = true }: HeroTitleCardProps) {
  return (
    <div className="bl-hero-title w-[min(100%,510px)]">
      <p className="bl-hero-kicker flex items-center gap-2.5 leading-none">
        <img
          src="/brand/little-systems.png"
          alt=""
          width={30}
          height={30}
          className="h-[1.3em] w-[1.3em] shrink-0 -translate-y-[0.08em] object-contain"
        />
        <span>Little Systems · Arch Linux</span>
      </p>
      <h1>
        <TextPressure introReady={introReady} />
        <svg
          viewBox="0 0 540 42"
          fill="none"
          aria-hidden="true"
          className="block h-auto w-full overflow-visible"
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
        <span className="bl-hero-platform">For Linux</span>
      </h1>
    </div>
  );
}
