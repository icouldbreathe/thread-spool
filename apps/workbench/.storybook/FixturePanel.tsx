// The manager bundle compiles JSX to React.createElement, so React must be in scope.
import React, { useEffect, useState } from "react";
import { useChannel } from "storybook/manager-api";
import { STORY_CHANGED } from "storybook/internal/core-events";
import {
  AddonPanel,
  Button,
  Placeholder,
  ScrollArea,
  Select,
  ToggleButton,
} from "storybook/internal/components";
import { styled } from "storybook/theming/emotion";
import { failurePresets } from "../src/fixture/failurePresets";
import type { FailureKey } from "../src/fixture/failurePresets";
import { panelEvents } from "../src/fixture/panelProtocol";
import type { FixtureCommand, LiveFixtureState } from "../src/fixture/panelProtocol";
import type { FixtureFailure } from "../src/fixture/runtime";

const presets = Object.entries(failurePresets) as [
  FailureKey,
  { label: string; failure: FixtureFailure | undefined },
][];

const presetOptions = presets.map(([key, { label }]) => ({ title: label, value: key }));

function describeFailure(failure: FixtureFailure | null) {
  if (!failure) return "None";
  const preset = presets.find(
    ([, { failure: candidate }]) => JSON.stringify(candidate) === JSON.stringify(failure),
  );
  return preset ? preset[1].label : `${failure.target}: ${failure.kind}`;
}

const Content = styled.div(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: 24,
  padding: 16,
  color: theme.color.defaultText,
  fontSize: theme.typography.size.s2,
}));

const Section = styled.section({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  minWidth: 220,
  maxWidth: 320,
});

const Heading = styled.h3(({ theme }) => ({
  margin: 0,
  fontSize: theme.typography.size.s2,
  fontWeight: theme.typography.weight.bold,
}));

const Row = styled.div({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 });

const Facts = styled.dl(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "max-content 1fr",
  gap: "4px 16px",
  margin: 0,
  "& dt": { color: theme.textMutedColor },
  "& dd": { margin: 0, fontVariantNumeric: "tabular-nums" },
}));

const Help = styled.p(({ theme }) => ({
  margin: 0,
  color: theme.textMutedColor,
  fontSize: theme.typography.size.s1,
}));

export function FixturePanel({ active }: { active?: boolean }) {
  const [fixtures, setFixtures] = useState<LiveFixtureState[]>([]);
  const [selected, select] = useState("default");
  const [failureKey, setFailureKey] = useState<FailureKey>("rateLimited");

  const emit = useChannel({
    [panelEvents.state]: (next: LiveFixtureState[]) => setFixtures(next),
    // The next story registers its fixtures after this, if it has any.
    [STORY_CHANGED]: () => setFixtures([]),
  });

  useEffect(() => {
    if (active) emit(panelEvents.request);
  }, [active, emit]);

  const fixture = fixtures.find((candidate) => candidate.label === selected) ?? fixtures[0];
  const send = (command: FixtureCommand) => emit(panelEvents.command, command);

  return (
    <AddonPanel active={!!active}>
      {!fixture ? (
        <Placeholder>This story has no fixture to act on.</Placeholder>
      ) : (
        <ScrollArea vertical>
          <Content>
            {fixtures.length > 1 && (
              <Section>
                <Heading>Instance</Heading>
                <Row>
                  <Select
                    ariaLabel="Instance"
                    options={fixtures.map(({ label }) => ({ title: label, value: label }))}
                    defaultOptions={fixture.label}
                    onSelect={(value) => select(String(value))}
                  >
                    Instance
                  </Select>
                </Row>
              </Section>
            )}
            <Section>
              <Heading>Status</Heading>
              <Facts>
                <dt>Pending</dt>
                <dd>{fixture.status.pending}</dd>
                <dt>Held</dt>
                <dd>{fixture.status.held}</dd>
                <dt>Armed failure</dt>
                <dd>{describeFailure(fixture.status.armed)}</dd>
              </Facts>
            </Section>
            <Section>
              <Heading>Fail next</Heading>
              <Row>
                <Select
                  ariaLabel="Failure"
                  options={presetOptions}
                  defaultOptions={failureKey}
                  onSelect={(value) => setFailureKey(value as FailureKey)}
                >
                  Failure
                </Select>
                <Button
                  ariaLabel={false}
                  size="medium"
                  variant="solid"
                  onClick={() =>
                    send({
                      key: fixture.key,
                      type: "arm",
                      failure: failurePresets[failureKey].failure ?? null,
                    })
                  }
                >
                  {failureKey === "none" ? "Disarm" : "Arm"}
                </Button>
              </Row>
              <Help>The first matching request fails once, then the rest succeed.</Help>
            </Section>
            <Section>
              <Heading>Requests</Heading>
              <Row>
                <ToggleButton
                  ariaLabel={false}
                  size="medium"
                  variant="outline"
                  pressed={fixture.status.holding}
                  onClick={() =>
                    send({ key: fixture.key, type: "hold", hold: !fixture.status.holding })
                  }
                >
                  {fixture.status.holding ? "Release" : "Hold"}
                </ToggleButton>
              </Row>
              <Help>Held requests stay pending. Release starts their normal delay.</Help>
            </Section>
            <Section>
              <Heading>Data</Heading>
              <Row>
                <Button
                  ariaLabel={false}
                  size="medium"
                  variant="outline"
                  disabled={!fixture.canReset}
                  onClick={() => send({ key: fixture.key, type: "reset" })}
                >
                  Reset data
                </Button>
              </Row>
              <Help>Rebuilds the fixture. Request delay is a live control in Controls.</Help>
            </Section>
          </Content>
        </ScrollArea>
      )}
    </AddonPanel>
  );
}
