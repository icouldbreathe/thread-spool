import { thread, type ThreadSpec } from "@thread-spool/mock-adapter";
import { guestNamed, owner as alice, picture, signedIn } from "./people.ts";

// The comments under a blog post about building a bird-feeder camera with a Raspberry Pi. The post's author
// is github alice, the discussion owner.
const priya = signedIn("github", "priyar", "Priya Raman", {
  profileUrl: "https://github.com/priyar",
  avatarUrl: picture("Priya", "b6e3f4"),
});
// Two profiles on one account.
const hollis = {
  ...signedIn("github", "hollis-q", "Hollis Quinn"),
  profiles: [
    { provider: "github", handle: "hollis-q", url: "https://github.com/hollis-q" },
    { provider: "gitlab", handle: "hollis.quinn", url: "https://gitlab.com/hollis.quinn" },
  ],
};
const tomasz = signedIn("gitlab", "tomek-b", "Tomasz Brandt", {
  profileUrl: "https://gitlab.com/tomek-b",
});
const ravi = signedIn("gitlab", "ravi-s", "Ravi Shah", {
  profileUrl: "https://gitlab.com/ravi-s",
  avatarUrl: picture("Ravi", "ffdfbf"),
});
const ingrid = signedIn("google", "ingrid-s", "Ingrid Solberg", {
  avatarUrl: picture("Ingrid", "d1d4f9"),
});
const wen = signedIn("google", "wen-z", "Wen Zhao");
const sam = signedIn("email", "sam-o", "Sam Okafor");
const jonas = signedIn("email", "jonas-w", "Jonas Weber", {
  avatarUrl: picture("Jonas", "c0aede"),
});
const mira = guestNamed("Mira");
const dan = guestNamed("pi_dan");
const lena = guestNamed("Lena K.");

/** Two of the people above, for stories that draw one comment from props. */
export { mira, ravi };

/** The root threads by key, which is also the key of the `thread` seed option. */
export const realisticThreads: Readonly<Record<string, ThreadSpec>> = {
  "night-shots": thread({
    author: ingrid,
    ago: "9m",
    body: "Does the camera still catch anything after dark? Mine gives me black frames as soon as the garden light goes off.",
    replies: [
      thread({
        author: alice,
        ago: "6m",
        body: "Not with the standard module, it needs light. Two things you can try:\n\n- a small infrared lamp with a **NoIR** camera module\n- a warm white LED on a timer\n\nIf you go infrared, expect grey pictures and glowing eyes, which is normal.",
        replies: [
          thread({
            author: ingrid,
            ago: "4m",
            body: "I have a NoIR module in a drawer! Do I need to change anything in the software?",
            replies: [
              thread({
                author: alice,
                ago: "2m",
                body: "Only one thing: turn off automatic white balance, or every frame comes out *purple*. A fixed gain is enough for a feeder.",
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

  "author-note": thread({
    author: alice,
    ago: "40m",
    body: "Thanks for reading, everyone. If your camera is misbehaving, tell me which Pi and camera module you use and where the feeder stands, and I will try to help.",
  }),

  "motion-config": thread({
    author: tomasz,
    ago: "3h",
    body: "My camera fires about 400 times a day, mostly when leaves move in the wind. Is the motion detection too sensitive, or is it just my garden?",
    replies: [
      thread({
        author: priya,
        ago: "170m",
        body: "Too sensitive, almost certainly. Leaves and shadows trigger it long before a bird does. Raise the threshold and ask for a few busy frames in a row before it counts as an event.",
        replies: [
          thread({
            author: tomasz,
            ago: "160m",
            body: "Raising it now. Which values do you use?",
            replies: [
              thread({
                author: priya,
                ago: "150m",
                body: "Start with these and adjust after a day:\n\n```\nthreshold = 25\nminimum_motion_frames = 3\nevent_gap = 2\n```\n\nThat means three busy frames in a row, then two seconds of quiet before a new event.",
              }),
            ],
          }),
        ],
      }),
      thread({
        author: alice,
        ago: "140m",
        body: "What Priya said. And mask off the part of the picture with the hedge: a bird at the feeder only needs the middle of the frame.",
      }),
    ],
  }),

  "cold-snap": thread({
    author: dan,
    ago: "7h",
    edited: "5h",
    body: "The Pi shut down twice last night when it fell to -4 °C. The battery pack was empty by morning.\n\nEdit: it was the cold, not the Pi. A USB cable from the house through the window frame and it has run for three nights.",
    replies: [
      thread({
        author: sam,
        ago: "6h",
        body: "Thanks for the update. Battery cells really do not like frost.",
      }),
      thread({
        author: mira,
        ago: "330m",
        body: "Mine runs on a cable through the window frame too, and it has never missed a morning.",
      }),
    ],
  }),

  squirrels: thread({
    author: hollis,
    ago: "26h",
    body: "A squirrel found my feeder yesterday and the camera caught every second of it, 214 frames of one very determined visitor.\n\n![A squirrel reaching for a bird feeder](/birds/squirrel.svg)\n\nAny ideas for keeping it out without scaring the birds?",
    replies: [
      thread({
        author: ravi,
        ago: "25h",
        body: "A baffle on the pole: a plastic dome about 30 cm wide below the feeder. Squirrels cannot climb around it.",
      }),
      thread({
        author: lena,
        ago: "24h",
        body: "I moved the feeder two metres away from any branch. Squirrels jump, but not that far.",
      }),
      thread({
        author: priya,
        ago: "23h",
        body: "Safflower seed. The birds like it and most squirrels do not, so the camera sees more birds.",
      }),
      thread({
        author: wen,
        ago: "22h",
        body: "I let mine have a corner of the feeder. They are fun to watch and the footage is great.",
      }),
      thread({
        author: dan,
        ago: "21h",
        body: "I would not share. Mine emptied a full feeder in an afternoon.",
      }),
      thread({
        author: ingrid,
        ago: "20h",
        body: "A feeder with weight-sensitive perches closes the ports under a squirrel. Pricey, but it works.",
      }),
      thread({
        author: jonas,
        ago: "19h",
        body: "Do you want to keep them out or just count them? I added a squirrel label to my detection and now it counts both.",
      }),
      thread({
        author: alice,
        ago: "18h",
        body: "All of these work. I started with a baffle and still count the squirrel visits, which is a fine side project.",
        replies: [
          thread({
            author: hollis,
            ago: "17h",
            body: "A baffle it is, with a squirrel counter as a bonus. Thank you!",
          }),
        ],
      }),
    ],
  }),

  "deleted-question": thread({
    deleted: true,
    ago: "50h",
    replies: [
      thread({
        author: tomasz,
        ago: "49h",
        body: "I wondered the same thing. Did anyone answer this before it was removed?",
      }),
      thread({
        author: alice,
        ago: "48h",
        body: "The short answer is yes, an older Pi can run it. A newer one just leaves more room for detection at full resolution.",
      }),
    ],
  }),

  "first-visitor": thread({
    author: lena,
    ago: "5d",
    body: "Our first visitor, a robin, after two weeks of empty frames!\n\n![A robin perched on the feeder](/birds/robin.svg)",
    replies: [
      thread({
        author: alice,
        ago: "118h",
        body: "Congratulations! Robins are usually the first. Give it a few days and the others will follow.",
      }),
      thread({
        author: jonas,
        ago: "4d",
        body: "Lovely. Now watch for the blue tits next.",
      }),
    ],
  }),

  temperature: thread({
    author: sam,
    ago: "2w",
    body: "In summer the Pi gets very warm in its sealed box and the camera starts dropping frames. The post says:\n\n> Keep the enclosure in the shade and leave a gap for air.\n\nOn a sunny deck that is hard, and the box itself heats up. What worked for me:\n\n1. A white box instead of a black one\n2. A small heatsink on the processor\n3. Vents low on the sides, covered with fine mesh",
    replies: [
      thread({
        author: hollis,
        ago: "13d",
        body: "The mesh is a good call, it keeps the spiders out as well as the rain.",
      }),
    ],
  }),

  "camera-module": thread({
    author: ravi,
    ago: "5w",
    body: "Is the newer camera module worth the money? I compared it with the older one and wrote down the results: [module comparison notes](https://example.org/notes/camera-modules). The short version is that the lens mattered more than the megapixels.",
    replies: [
      thread({
        author: priya,
        ago: "34d",
        body: "Agree. Look for the `focus` range in the datasheet: a lens fixed near one metre is just right for a feeder.",
        replies: [
          thread({
            author: ravi,
            ago: "33d",
            body: "Thanks, I will check the lens on mine.",
          }),
        ],
      }),
      thread({
        author: alice,
        ago: "33d",
        body: "I still use the older module and it is plenty for a feeder. Here is last week's count from mine, with Saturday the busiest day:\n\n![Bar chart of feeder visits per day, with 58 visits on Saturday](/birds/visits.svg)",
      }),
    ],
  }),

  thanks: thread({
    author: guestNamed("Anonymous birder"),
    ago: "9w",
    body: "Great write-up!",
  }),

  "rain-proofing": thread({
    author: jonas,
    ago: "95d",
    body: "My first camera died after a week of rain. Water got in along the cable and I did not notice until the lens fogged up. I do not know whether the gland or the lid was the problem, but the difference after resealing both was obvious.\n\nIf you are stuck, log the humidity inside the box for a week. A few lines of Python are enough:\n\n```python\nfrom time import sleep\n\nwhile True:\n    print(read_humidity())\n    sleep(600)\n```\n\nIt takes a week and costs almost nothing.",
    replies: [
      thread({
        author: alice,
        ago: "90d",
        body: "Thanks for sharing this. Logging the humidity is exactly how I would approach it too.",
      }),
    ],
  }),
};
