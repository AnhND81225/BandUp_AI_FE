import { tr } from "../../i18n";
import React from "react";

export const LoginIllustration: React.FC = () => {
  return (
    <svg
      viewBox="0 0 380 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={tr(
        "Study illustration showing an open notebook, bookmark ribbon, pencil, and speaking waveform",
      )}
      className="w-full max-w-[340px] h-auto select-none"
    >
      {/* Subtle geometric backdrop shapes */}
      <circle cx="288" cy="64" r="46" fill="#6b55cd" fillOpacity="0.1" />
      <circle cx="74" cy="186" r="34" fill="#faedcf" fillOpacity="0.85" />

      {/* Open Notebook on light pastel surface */}
      <g transform="translate(38, 48) rotate(-3)">
        <rect
          x="0"
          y="6"
          width="236"
          height="156"
          rx="14"
          fill="#ffffff"
          stroke="#19191d"
          strokeOpacity="0.09"
          strokeWidth="1.2"
        />

        {/* Left cream page */}
        <path
          d="M10 16C10 11.582 13.582 8 18 8H116C117.105 8 118 8.895 118 10V152C118 153.105 117.105 154 116 154H18C13.582 154 10 150.418 10 146V16Z"
          fill="#faedcf"
          fillOpacity="0.55"
        />

        {/* Right white page */}
        <path
          d="M118 10C118 8.895 118.895 8 120 8H218C222.418 8 226 11.582 226 16V146C226 150.418 222.418 154 218 154H120C118.895 154 118 153.105 118 152V10Z"
          fill="#ffffff"
        />

        {/* Center fold */}
        <line
          x1="118"
          y1="8"
          x2="118"
          y2="154"
          stroke="#19191d"
          strokeOpacity="0.12"
          strokeWidth="1.2"
        />

        {/* Draft text lines on left page */}
        <rect x="24" y="26" width="38" height="5" rx="2.5" fill="#6b55cd" fillOpacity="0.8" />
        <line
          x1="24"
          y1="45"
          x2="98"
          y2="45"
          stroke="#19191d"
          strokeOpacity="0.16"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="59"
          x2="92"
          y2="59"
          stroke="#19191d"
          strokeOpacity="0.16"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="73"
          x2="100"
          y2="73"
          stroke="#19191d"
          strokeOpacity="0.16"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="87"
          x2="78"
          y2="87"
          stroke="#19191d"
          strokeOpacity="0.16"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Highlighted note card on left page */}
        <rect x="22" y="104" width="80" height="32" rx="8" fill="#e9e5f4" />
        <line
          x1="32"
          y1="116"
          x2="88"
          y2="116"
          stroke="#6b55cd"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="32"
          y1="126"
          x2="70"
          y2="126"
          stroke="#6b55cd"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Right page notes */}
        <rect x="134" y="26" width="48" height="5" rx="2.5" fill="#19191d" fillOpacity="0.22" />
        <line
          x1="134"
          y1="45"
          x2="206"
          y2="45"
          stroke="#19191d"
          strokeOpacity="0.14"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="134"
          y1="59"
          x2="196"
          y2="59"
          stroke="#19191d"
          strokeOpacity="0.14"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="134"
          y1="73"
          x2="188"
          y2="73"
          stroke="#19191d"
          strokeOpacity="0.14"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Small upward step chart motif */}
        <rect x="134" y="92" width="76" height="44" rx="9" fill="#d9e4fa" fillOpacity="0.7" />
        <path
          d="M146 124L160 113L171 118L192 102"
          stroke="#6b55cd"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="192" cy="102" r="3" fill="#2fe0d0" />
      </g>

      {/* Floating Speaking Waveform Pill */}
      <g transform="translate(216, 26)">
        <rect x="0" y="0" width="134" height="46" rx="23" fill="#19191d" />
        <circle cx="23" cy="23" r="4.5" fill="#2fe0d0" />
        <rect x="40" y="18" width="3" height="10" rx="1.5" fill="#ffffff" fillOpacity="0.45" />
        <rect x="48" y="13" width="3" height="20" rx="1.5" fill="#ffffff" fillOpacity="0.85" />
        <rect x="56" y="10" width="3" height="26" rx="1.5" fill="#2fe0d0" />
        <rect x="64" y="15" width="3" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.8" />
        <rect x="72" y="12" width="3" height="22" rx="1.5" fill="#faedcf" />
        <rect x="80" y="17" width="3" height="12" rx="1.5" fill="#ffffff" fillOpacity="0.6" />
        <rect x="88" y="14" width="3" height="18" rx="1.5" fill="#ffffff" fillOpacity="0.9" />
        <rect x="96" y="11" width="3" height="24" rx="1.5" fill="#6b55cd" />
        <rect x="104" y="18" width="3" height="10" rx="1.5" fill="#ffffff" fillOpacity="0.5" />
      </g>

      {/* Pencil resting at bottom right */}
      <g transform="translate(242, 186) rotate(-26)">
        <rect x="82" y="0" width="14" height="12" rx="3" fill="#e9e5f4" />
        <rect x="74" y="0" width="9" height="12" fill="#9ca3af" />
        <rect x="16" y="0" width="58" height="12" rx="1.5" fill="#6b55cd" />
        <polygon points="16,0 16,12 0,6" fill="#faedcf" />
        <polygon points="5,4.1 5,7.9 0,6" fill="#19191d" />
      </g>
    </svg>
  );
};
