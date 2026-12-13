export function ClauseHeader() {
  return (
    <header>
      <a className="brand" href="#desk">
        <svg viewBox="0 0 41 40" width={39} height={39} fill="none" aria-hidden="true">
          <path
            d="M24 5h-9C5 5 4 18 13 20c8 2 13-8 8-12m4-3v29M31 5v29m-7-29h12"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d="m4 31 6 5 9-10"
            stroke="#ccf36d"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Clause Loop
      </a>
      <a href="#review">Review desk ↓</a>
    </header>
  );
}
