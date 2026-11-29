// Rollo Nº 01 decoration: rose window drawn as monochrome tracery
(() => {
  const { $ } = window.AM;
  const rose = () => {
    const c = 200, parts = [];
    for (let i = 0; i < 12; i++) {
      parts.push(`<g transform="rotate(${i * 30} ${c} ${c})">
        <path d="M${c} ${c - 62} Q${c + 30} ${c - 120} ${c} ${c - 178} Q${c - 30} ${c - 120} ${c} ${c - 62}Z" fill="rgba(245,242,236,${0.03 + (i % 3) * 0.035})"/>
        <circle cx="${c}" cy="${c - 158}" r="14"/>
        <line x1="${c}" y1="${c - 40}" x2="${c}" y2="${c - 62}"/>
      </g>`);
    }
    for (let i = 0; i < 6; i++) {
      parts.push(`<g transform="rotate(${i * 60 + 30} ${c} ${c})"><path d="M${c} ${c} Q${c + 22} ${c - 28} ${c} ${c - 52} Q${c - 22} ${c - 28} ${c} ${c}Z" fill="rgba(245,242,236,.06)"/></g>`);
    }
    return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.2">
      <circle cx="${c}" cy="${c}" r="194"/><circle cx="${c}" cy="${c}" r="184"/>
      <circle cx="${c}" cy="${c}" r="62"/><circle cx="${c}" cy="${c}" r="40"/>
      ${parts.join("")}
      <circle cx="${c}" cy="${c}" r="10" fill="currentColor"/>
    </svg>`;
  };
  $("[data-rose]").innerHTML = rose();
  $("[data-rose-small]").innerHTML = rose();
})();
