interface LedgerDoodleProps {
  currency?: string;
  className?: string;
}

/** Minimalist hand-drawn style ledger & coin doodle from Stitch assets. */
export function LedgerDoodle({ currency = 'USD', className = 'w-28 h-28' }: LedgerDoodleProps) {
  const isInr = currency.toUpperCase() === 'INR';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 160"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="34"
        y="28"
        width="76"
        height="98"
        rx="10"
        stroke="#18181B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      <path
        d="M48 48H96M48 64H88M48 80H78"
        stroke="#18181B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M48 98H68" stroke="#71717A" strokeWidth="2.5" strokeLinecap="round" />
      <circle
        cx="108"
        cy="108"
        r="24"
        fill="#FAFAFA"
        stroke="#18181B"
        strokeWidth="2.5"
      />
      <circle
        cx="108"
        cy="108"
        r="17"
        stroke="#18181B"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      {isInr ? (
        <path
          d="M101 99H115M101 104.5H115M104 99C108.5 99 111 101 111 104.5C111 108 108.5 110 103 110L113 119"
          stroke="#15803D"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M108 97V119M113 102C113 100 110.5 99 108 99C105.5 99 103 100.2 103 102.5C103 105 105.5 106 108 106.5C110.5 107 113 108 113 110.5C113 113 110.5 114.5 108 114.5C105.5 114.5 103 113 103 111"
          stroke="#15803D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      <path
        d="M24 44L26 38L28 44L34 46L28 48L26 54L24 48L18 46L24 44Z"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="128" cy="40" r="3" stroke="#71717A" strokeWidth="2" />
      <path
        d="M134 56L138 52M138 56L134 52"
        stroke="#71717A"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
