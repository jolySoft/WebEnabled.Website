/** A command as it was typed, after the prompt character. */
export function Echo({ input }: { input: string }) {
  return (
    <p className="echo">
      <span className="accent" aria-hidden="true">
        &gt;
      </span>{' '}
      {input}
    </p>
  );
}
