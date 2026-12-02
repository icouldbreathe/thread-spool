// The manager bundle compiles JSX to React.createElement, so React must be in scope.
import React from "react";
import { addons, types } from "storybook/manager-api";
import { panelAddonId, panelId } from "../src/fixture/panelProtocol";
import { FixturePanel } from "./FixturePanel";

addons.register(panelAddonId, () => {
  addons.add(panelId, {
    type: types.PANEL,
    title: "Fixture",
    render: ({ active }) => <FixturePanel active={active} />,
  });
});
