export function FixtureCommands({ onReset }: { onReset(): void }) {
  return (
    <div className="workbench-commands" role="group" aria-label="Fixture commands">
      <button type="button" onClick={onReset}>
        Reset data
      </button>
    </div>
  );
}
