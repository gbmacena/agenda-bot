/** O balão da conversa ocupando um horário: os traços são as linhas da grade. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 40 40" aria-hidden>
        <path d="M20 3h7a8 8 0 0 1 8 8v17c0 5 1.5 7.5 5 9H20a8 8 0 0 1-8-8V11a8 8 0 0 1 8-8Z" fill="var(--enviado)" />
        <path d="M2 5h5M2 20h5M2 35h5" stroke="var(--tinta)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span>AgendaBot</span>
    </span>
  );
}
