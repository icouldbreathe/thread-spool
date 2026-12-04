import preview from "#.storybook/preview";
import { Composer } from "@/react/ui/forms/Composer";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { formHelpSamples } from "../fixture/formHelp";
import type { FixtureFailure } from "../fixture/runtime";

/** The fixture setup the composer stories take as args. */
type ComposerArgs = {
  viewer: "alice" | "guest";
  allowAnonymous: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
};

function ComposerExample(fixture: ComposerArgs) {
  return <ComponentFixture {...fixture}>{() => <Composer />}</ComponentFixture>;
}

const meta = preview.meta({
  component: ComposerExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  // The docgen reads `viewer` as plain text, and `failure` is set by stories.
  argTypes: {
    viewer: { control: "radio", options: ["alice", "guest"] },
    failure: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Wired to the fixture: the session row and the root comment form. Components/Forms/RootCommentFormView draws the form from props.",
      },
    },
  },
});
export const Default = meta.story();
/** The help button stands beside the buttons. */
export const WithHelp = meta.story({ name: "With help", args: { formHelp: formHelpSamples.both } });
export const SignInRequired = meta.story({
  name: "Sign in required",
  args: { viewer: "guest", allowAnonymous: false },
});
