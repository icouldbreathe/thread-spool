import { buildTree, thread, type ThreadSpec } from "@thread-spool/mock-adapter";
import { alice, dan, hollis, ingrid, mira, priya, sam, tomasz } from "./people.ts";

/** The discussion the demo shows, under a blog post about a bird-feeder camera. */
export const discussionId = "demo";

const buildNotes = [
  "Here is everything I used, for anyone who wants to copy it:",
  "",
  "- a Raspberry Pi Zero 2 W",
  "- the standard camera module, with the lens focused by hand",
  "- a 3D-printed case with a rain hood",
  "- a USB cable through the window frame, because batteries hate frost",
  "- a feeder on a pole, about two metres from the window",
  "",
  "The software is a short Python script (the [camera documentation](https://www.raspberrypi.com/documentation/accessories/camera.html) covers the setup):",
  "",
  "1. watch the camera for motion",
  "2. save a few frames before and after each event",
  "3. drop the pictures in a folder",
  "4. send me one a day by email",
  "",
  "Tuning took most of the time. Leaves and shadows trigger motion long before a bird does, so",
  "I raised the threshold and ask for three busy frames in a row before an event counts:",
  "",
  "```python",
  "if busy_frames >= 3:",
  "    save_event()",
  "```",
  "",
  "The pictures are not great at dusk, but they are good enough to tell a robin from a blue tit.",
].join("\n");

const threads: Readonly<Record<string, ThreadSpec>> = {
  "night-shots": thread({
    author: ingrid,
    ago: "9m",
    body: "Does the camera still catch anything after dark? Mine gives me black frames as soon as the garden light goes off.",
    replies: [
      thread({
        author: alice,
        ago: "6m",
        body: "Not with the standard module, it needs light. Two things you can try:\n\n- a small infrared lamp with a **NoIR** camera module\n- a warm white LED on a timer\n\nExpect grey pictures and glowing eyes, which is normal.",
        replies: [
          thread({
            author: ingrid,
            ago: "4m",
            body: "I have a NoIR module in a drawer! Do I need to change anything in the software?",
            replies: [
              thread({
                author: alice,
                ago: "2m",
                body: "Only one thing: turn off automatic white balance, or every frame comes out *purple*.",
                replies: [
                  thread({
                    author: ingrid,
                    ago: "1m",
                    body: "That did it. First evening with the NoIR module, a blue tit at dusk:\n\n![A blue tit clinging to a branch, caught at dusk](/birds/blue-tit.svg)",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      thread({
        author: mira,
        ago: "5m",
        body: "Same here, only shadows once the garden light goes off.",
      }),
    ],
  }),

  "build-notes": thread({
    author: alice,
    ago: "40m",
    body: buildNotes,
  }),

  "motion-config": thread({
    author: tomasz,
    ago: "3h",
    body: "My camera fires about 400 times a day, mostly when leaves move in the wind. Is the motion detection too sensitive?",
    replies: [
      thread({
        author: priya,
        ago: "170m",
        body: "> Mostly when leaves move in the wind.\n\nToo sensitive, almost certainly. Raise the threshold and ask for a few busy frames in a row before it counts as an event.",
      }),
      thread({
        author: alice,
        ago: "160m",
        body: "What Priya said. And mask off the part of the picture with the hedge.",
      }),
      thread({
        author: hollis,
        ago: "150m",
        body: "I use `threshold = 25` and `minimum_motion_frames = 3`, and it went from hundreds of events to about twenty.",
      }),
      thread({ author: sam, ago: "140m", body: "Thanks, trying those values tonight." }),
      thread({
        author: mira,
        ago: "130m",
        body: "Does a larger feeder help, so the bird stays in the frame longer?",
        replies: [
          thread({ author: alice, ago: "120m", body: "A little, yes. A perch helps more." }),
        ],
      }),
    ],
  }),

  "cold-snap": thread({
    author: dan,
    ago: "7h",
    edited: "5h",
    body: "The Pi shut down twice last night when it fell to -4 °C.\n\nEdit: it was the cold, not the Pi. A USB cable from the house and it has run for three nights.",
    replies: [
      thread({
        author: sam,
        ago: "6h",
        body: "Thanks for the update. Battery cells really do not like frost.",
      }),
    ],
  }),

  squirrels: thread({
    author: hollis,
    ago: "26h",
    body: "A squirrel found my feeder yesterday and the camera caught every second of it.\n\n![A squirrel reaching for a bird feeder](/birds/squirrel.svg)\n\nAny ideas for keeping it out without scaring the birds?",
    replies: [
      thread({
        author: priya,
        ago: "25h",
        body: "A baffle on the pole: a plastic dome about 30 cm wide below the feeder. Squirrels cannot climb around it.",
      }),
    ],
  }),

  removed: thread({
    deleted: true,
    ago: "10h",
    replies: [thread({ author: sam, ago: "9h", body: "Agreed, thanks for sharing the setup." })],
  }),
};

/** A fresh copy of the discussion, with times counted back from now. */
export const seed = () => buildTree("demo", threads, Date.now());
