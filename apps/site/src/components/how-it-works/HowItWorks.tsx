import { Fragment } from "react";
import { CommentIcon, DatabaseIcon, PlugIcon } from "../icons/Icons.tsx";
import "./how-it-works.css";

const steps = [
  {
    icon: DatabaseIcon,
    tag: "You bring",
    title: "Your backend",
    text: "Your database or API. It stores the comments and checks who may change them.",
  },
  {
    icon: PlugIcon,
    tag: "You write",
    title: "An adapter",
    text: "Six methods that read, post, edit and delete comments, and say what the viewer may do.",
    mine: true,
  },
  {
    icon: CommentIcon,
    tag: "You install",
    title: "The library",
    text: "Draws the discussion in your page: replies, pages, sorting and forms.",
  },
];

function Link() {
  return (
    <li className="how-it-works-link" aria-hidden="true">
      <svg viewBox="0 0 48 16" focusable="false">
        <path d="M4 8h40" />
      </svg>
    </li>
  );
}

export default function HowItWorks() {
  return (
    <ul
      className="how-it-works"
      aria-label="How the parts connect, from your backend to the library"
    >
      {steps.map((step, index) => (
        <Fragment key={step.title}>
          {index > 0 && <Link />}
          <li className={step.mine ? "how-it-works-step how-it-works-mine" : "how-it-works-step"}>
            <span className="how-it-works-icon">
              <step.icon />
            </span>
            <p className="how-it-works-tag">{step.tag}</p>
            <h3 className="how-it-works-title">{step.title}</h3>
            <p className="how-it-works-text">{step.text}</p>
          </li>
        </Fragment>
      ))}
    </ul>
  );
}
