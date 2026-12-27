export const BALAO =
  "M20 3h7a8 8 0 0 1 8 8v17c0 5 1.5 7.5 5 9H20a8 8 0 0 1-8-8V11a8 8 0 0 1 8-8Z";
export const REGUA = "M2 5h5M2 20h5M2 35h5";

/** O balão da conversa ocupando um horário: os traços são as linhas da grade. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 40 40" aria-hidden>
        <path d={BALAO} fill="var(--enviado)" />
        <path
          d={REGUA}
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <span>AgendaBot</span>
    </span>
  );
}
