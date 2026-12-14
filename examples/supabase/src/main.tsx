import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@icouldbreathe/thread-spool/style.css";
import "./shell.css";
import "./palettes.css";

const root = document.getElementById("example-root");
if (!root) throw new Error("Missing example root");
createRoot(root).render(<App />);
