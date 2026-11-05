import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Consumer from "./Consumer";
import "@icouldbreathe/thread-spool/style.css";
import "./consumer.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Consumer />
  </StrictMode>,
);
