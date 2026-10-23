// The production bundler handles explicit stylesheet imports. This ambient
// declaration belongs only to the browser fixture, never the NodeNext/SSR gate.
declare module "*.css";
