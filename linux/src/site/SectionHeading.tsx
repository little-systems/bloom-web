interface SectionHeadingProps {
  kicker: string;
  lines: [string, string];
  align?: "center" | "left";
}

export function SectionHeading({ kicker, lines, align = "center" }: SectionHeadingProps) {
  return (
    <div className={`bl-section-heading ${align === "left" ? "text-left" : "text-center"}`}>
      <p className="bl-section-kicker">{kicker}</p>
      <h2 className="bl-section-title">
        <span className="block">{lines[0]}</span>
        {" "}
        <span className="block">{lines[1]}</span>
      </h2>
    </div>
  );
}
