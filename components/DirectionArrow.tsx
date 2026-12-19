const angles = { left: 180, right: 0, up: -90, down: 90 };

export function DirectionArrow({ direction }: { direction: keyof typeof angles }) {
  return (
    <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 20 20"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ display: "inline-block", verticalAlign: "middle", flexShrink: 0 }}>
      <path d="M2 10h16m-6-6 6 6-6 6" transform={`rotate(${angles[direction]} 10 10)`} />
    </svg>
  );
}
