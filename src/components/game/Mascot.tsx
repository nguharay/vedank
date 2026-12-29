/* The mascot: the boy with spiky hair and a maroon headband, in seven poses
   (public/games/avatar, all on the same canvas so they can be swapped without
   a jump). A mood picks a pose; a screen can also ask for one by name.
   The pictures are cached for a week: a changed one needs a new file name. */
export type Pose = "hello" | "wave" | "point" | "explain" | "think" | "cheer" | "wow";
const MOOD_POSE: Record<"happy" | "excited" | "sad", Pose> = { happy: "hello", excited: "cheer", sad: "wow" };

export function Mascot({ mood = "happy", pose, animated = true, className = "" }: { mood?: "happy" | "excited" | "sad"; pose?: Pose; animated?: boolean; className?: string }) {
  return (
    <img className={`mascot-img${animated ? " mascot-bob" : ""}${className ? ` ${className}` : ""}`} src={`/games/avatar/${pose ?? MOOD_POSE[mood]}.webp`}
      width={400} height={467} alt="" draggable={false} />
  );
}

export function Mandala({ stroke = "#fff" }: { stroke?: string }) {
  const rings = [46, 36, 26, 16];
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = ((i * 30) * Math.PI) / 180;
    return {
      x1: 50 + 16 * Math.cos(a),
      y1: 50 + 16 * Math.sin(a),
      x2: 50 + 46 * Math.cos(a),
      y2: 50 + 46 * Math.sin(a),
    };
  });
  const dots = Array.from({ length: 8 }, (_, j) => {
    const b = ((j * 45) * Math.PI) / 180;
    return { cx: 50 + 36 * Math.cos(b), cy: 50 + 36 * Math.sin(b) };
  });
  return (
    <g fill="none" stroke={stroke} strokeWidth="1">
      {rings.map((r) => (
        <circle key={r} cx={50} cy={50} r={r} strokeDasharray={r > 30 ? "4 3" : "3 3"} />
      ))}
      {spokes.map((s, i) => (
        <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
      ))}
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={4} />
      ))}
    </g>
  );
}
