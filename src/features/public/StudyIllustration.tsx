import { tr } from "../../i18n";
import React from "react";

interface StudyIllustrationProps {
  imgWrapRef?: React.RefObject<HTMLDivElement | null>;
}

export const StudyIllustration: React.FC<StudyIllustrationProps> = ({ imgWrapRef }) => {
  return (
    <div
      ref={imgWrapRef}
      className="w-full h-full flex items-center justify-center will-change-transform"
      style={{ transform: "scale(1)" }}
    >
      <svg
        viewBox="0 0 460 460"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={tr(
          "Editorial study illustration showing an open notebook, pencil, and speaking waveform",
        )}
        className="w-full max-w-[440px] h-auto select-none"
      >
        {/* Subtle cream & violet abstract compositional backdrop shapes */}
        <circle cx="318" cy="112" r="76" fill="#6b55cd" fillOpacity="0.16" />
        <circle cx="352" cy="316" r="54" fill="#faedcf" fillOpacity="0.12" />
        <rect
          x="64"
          y="78"
          width="116"
          height="116"
          rx="28"
          fill="#e9e5f4"
          fillOpacity="0.06"
          stroke="#e9e5f4"
          strokeOpacity="0.14"
          strokeWidth="1.2"
        />

        {/* Delicate guide arcs */}
        <path
          d="M72 340C120 392 210 416 320 388"
          stroke="#e9e5f4"
          strokeOpacity="0.18"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />

        {/* Open Notebook — outer dark-violet/cream cover */}
        <g transform="translate(56, 134) rotate(-5)">
          <rect
            x="0"
            y="8"
            width="284"
            height="198"
            rx="16"
            fill="#242040"
            stroke="#e9e5f4"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />

          {/* Left page */}
          <path
            d="M14 20C14 14.477 18.477 10 24 10H136C140.418 10 144 13.582 144 18V190C144 192.209 142.209 194 140 194H24C18.477 194 14 189.523 14 184V20Z"
            fill="#faedcf"
          />

          {/* Right page */}
          <path
            d="M144 18C144 13.582 147.582 10 152 10H264C269.523 10 274 14.477 274 20V184C274 189.523 269.523 194 264 194H148C145.791 194 144 192.209 144 190V18Z"
            fill="#f7f4fb"
          />

          {/* Center binding fold */}
          <line
            x1="144"
            y1="10"
            x2="144"
            y2="194"
            stroke="#18152b"
            strokeOpacity="0.2"
            strokeWidth="1.5"
          />
          <rect x="140" y="12" width="8" height="180" fill="#18152b" fillOpacity="0.06" />

          {/* Left page writing prompt & structured essay lines */}
          <rect x="32" y="32" width="44" height="6" rx="3" fill="#6b55cd" fillOpacity="0.85" />
          <line
            x1="32"
            y1="54"
            x2="122"
            y2="54"
            stroke="#19191d"
            strokeOpacity="0.16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="70"
            x2="114"
            y2="70"
            stroke="#19191d"
            strokeOpacity="0.16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="86"
            x2="124"
            y2="86"
            stroke="#19191d"
            strokeOpacity="0.16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="102"
            x2="96"
            y2="102"
            stroke="#19191d"
            strokeOpacity="0.16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Highlighted revision block */}
          <rect
            x="30"
            y="120"
            width="94"
            height="34"
            rx="8"
            fill="#6b55cd"
            fillOpacity="0.12"
            stroke="#6b55cd"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line
            x1="40"
            y1="133"
            x2="110"
            y2="133"
            stroke="#6b55cd"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1="40"
            y1="144"
            x2="88"
            y2="144"
            stroke="#6b55cd"
            strokeOpacity="0.6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Right page notes & margin ticks */}
          <rect x="164" y="32" width="56" height="6" rx="3" fill="#18152b" fillOpacity="0.22" />
          <line
            x1="164"
            y1="54"
            x2="250"
            y2="54"
            stroke="#19191d"
            strokeOpacity="0.15"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="164"
            y1="70"
            x2="242"
            y2="70"
            stroke="#19191d"
            strokeOpacity="0.15"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="164"
            y1="86"
            x2="226"
            y2="86"
            stroke="#19191d"
            strokeOpacity="0.15"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Small structured evidence card on right page */}
          <rect x="164" y="108" width="88" height="58" rx="10" fill="#e9e5f4" />
          <circle cx="182" cy="126" r="5" fill="#2fe0d0" />
          <line
            x1="194"
            y1="126"
            x2="236"
            y2="126"
            stroke="#19191d"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="177"
            y1="143"
            x2="236"
            y2="143"
            stroke="#19191d"
            strokeOpacity="0.2"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="177"
            y1="154"
            x2="218"
            y2="154"
            stroke="#19191d"
            strokeOpacity="0.2"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Pencil resting diagonally across bottom-right */}
        <g transform="translate(278, 286) rotate(-32)">
          {/* Eraser */}
          <rect x="108" y="0" width="18" height="16" rx="4" fill="#e9e5f4" />
          {/* Metal ferrule */}
          <rect x="98" y="0" width="12" height="16" fill="#9a95b5" />
          {/* Pencil body */}
          <rect x="20" y="0" width="78" height="16" rx="2" fill="#6b55cd" />
          <line
            x1="22"
            y1="5"
            x2="96"
            y2="5"
            stroke="#e9e5f4"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          {/* Wood cone */}
          <polygon points="20,0 20,16 0,8" fill="#faedcf" />
          {/* Graphite tip */}
          <polygon points="6,5.6 6,10.4 0,8" fill="#18152b" />
        </g>

        {/* Speaking waveform pill module floating above right */}
        <g transform="translate(238, 72)">
          <rect
            x="0"
            y="0"
            width="168"
            height="58"
            rx="29"
            fill="#242040"
            stroke="#e9e5f4"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <circle cx="29" cy="29" r="12" fill="#6b55cd" fillOpacity="0.35" />
          <circle cx="29" cy="29" r="5" fill="#2fe0d0" />
          {/* Waveform bars */}
          <rect x="54" y="24" width="3.5" height="10" rx="1.75" fill="#e9e5f4" fillOpacity="0.45" />
          <rect x="63" y="18" width="3.5" height="22" rx="1.75" fill="#e9e5f4" fillOpacity="0.8" />
          <rect x="72" y="14" width="3.5" height="30" rx="1.75" fill="#2fe0d0" />
          <rect x="81" y="20" width="3.5" height="18" rx="1.75" fill="#e9e5f4" fillOpacity="0.85" />
          <rect x="90" y="16" width="3.5" height="26" rx="1.75" fill="#faedcf" />
          <rect x="99" y="22" width="3.5" height="14" rx="1.75" fill="#e9e5f4" fillOpacity="0.65" />
          <rect x="108" y="19" width="3.5" height="20" rx="1.75" fill="#e9e5f4" fillOpacity="0.9" />
          <rect x="117" y="15" width="3.5" height="28" rx="1.75" fill="#6b55cd" />
          <rect x="126" y="21" width="3.5" height="16" rx="1.75" fill="#e9e5f4" fillOpacity="0.7" />
          <rect x="135" y="24" width="3.5" height="10" rx="1.75" fill="#e9e5f4" fillOpacity="0.4" />
        </g>

        {/* Restrained cream and violet geometric accents */}
        <rect
          x="88"
          y="370"
          width="28"
          height="28"
          rx="8"
          fill="#faedcf"
          fillOpacity="0.9"
          transform="rotate(14 88 370)"
        />
        <circle cx="386" cy="236" r="9" fill="#2fe0d0" fillOpacity="0.85" />
        <circle cx="72" cy="112" r="5" fill="#e9e5f4" fillOpacity="0.55" />
      </svg>
    </div>
  );
};
