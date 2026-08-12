/** Animated heart-rate "lifeline" divider (approved design revision). */
export default function Ekg() {
  const d =
    'M0,28 L120,28 L150,28 L165,10 L180,46 L195,4 L210,40 L225,28 L260,28 L420,28 L450,28 L465,12 L480,44 L495,6 L510,38 L525,28 L560,28 L720,28 L750,28 L765,10 L780,46 L795,4 L810,40 L825,28 L860,28 L1080,28';
  return (
    <div className="ekg-wrap" aria-hidden>
      <svg viewBox="0 0 1080 56" preserveAspectRatio="none">
        <path className="ekg-base" d={d} />
        <path className="ekg-pulse" d={d} pathLength={1} />
      </svg>
    </div>
  );
}
