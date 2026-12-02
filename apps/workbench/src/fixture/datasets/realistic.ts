import { thread, type ThreadSpec } from "./build.ts";
import { guestNamed, owner as alice, picture, signedIn } from "./people.ts";

// The comments under a blog post about keeping a sourdough starter alive. The post's author
// is github alice, the discussion owner.
const priya = signedIn("github", "priyar", "Priya Raman", {
  profileUrl: "https://github.com/priyar",
  avatarUrl: picture("Priya", "b6e3f4"),
});
const hollis = signedIn("github", "hollis-q", "Hollis Quinn", {
  profileUrl: "https://github.com/hollis-q",
});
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
const dan = guestNamed("dough_dan");
const lena = guestNamed("Lena K.");

/** Two of the people above, for stories that draw one comment from props. */
export { mira, ravi };

/** The root threads by key, which is also the key of the `thread` seed option. */
export const realisticThreads: Readonly<Record<string, ThreadSpec>> = {
  "rye-switch": thread({
    author: ingrid,
    ago: "9m",
    body: "Does swapping a quarter of the flour for rye change the feeding schedule? I tried it last week and the starter doubled in about four hours instead of six.",
    replies: [
      thread({
        author: alice,
        ago: "6m",
        body: "Yes, a little. Rye has more fermentable sugars and enzymes, so the culture gets going faster. Two things I would watch:\n\n- feed it a bit earlier than usual\n- expect a looser, stickier texture, which is normal\n\nIf it collapses before the next feeding, lower the rye share or the room temperature.",
        replies: [
          thread({
            author: ingrid,
            ago: "4m",
            body: "That matches what I saw: it peaked, then dipped and left a thin layer of liquid on top. Is that liquid a problem?",
            replies: [
              thread({
                author: alice,
                ago: "2m",
                body: "Not a problem. It is called *hooch* and it means the starter is hungry. Stir it in or pour it off, then feed. A darker liquid just means it waited longer.",
              }),
            ],
          }),
        ],
      }),
      thread({
        author: mira,
        ago: "5m",
        body: "Same with whole wheat here. I now feed twice a day in summer.",
      }),
    ],
  }),

  "author-note": thread({
    author: alice,
    ago: "40m",
    body: "Thanks for reading, everyone. If your starter is misbehaving, tell me what it smells like, how long it takes to rise and how warm your kitchen is, and I will try to help.",
  }),

  smell: thread({
    author: tomasz,
    ago: "3h",
    body: "My starter smells like nail polish remover about a day after feeding. Is it dead, or just hungry?",
    replies: [
      thread({
        author: priya,
        ago: "170m",
        body: "Hungry, almost certainly. That sharp, solvent-like smell comes from a starter that has run out of food. Feed it and it should mellow within a couple of cycles.",
        replies: [
          thread({
            author: tomasz,
            ago: "160m",
            body: "Feeding twice a day now. How much should I keep each time?",
            replies: [
              thread({
                author: priya,
                ago: "150m",
                body: "Just a spoonful. Something like this works for a day on the counter:\n\n```\n10 g starter\n50 g flour\n50 g water\n```\n\nThat is 1:5:5 by weight.",
              }),
            ],
          }),
        ],
      }),
      thread({
        author: alice,
        ago: "140m",
        body: "What Priya said. And do not throw it out: I have never seen an acetone-smelling starter that could not be rescued.",
      }),
    ],
  }),

  "fridge-neglect": thread({
    author: dan,
    ago: "7h",
    edited: "5h",
    body: "Left my starter in the fridge for three weeks while travelling. There was a grey liquid on top and it smelled a bit sour.\n\nEdit: it lives! Two feedings and it is bubbling again.",
    replies: [
      thread({
        author: sam,
        ago: "6h",
        body: "Congratulations. A good reminder that these things are tougher than they look.",
      }),
      thread({
        author: mira,
        ago: "330m",
        body: "Mine survived two months at the back of the fridge.",
      }),
    ],
  }),

  "many-jars": thread({
    author: hollis,
    ago: "26h",
    body: "What are you all keeping your starter in? Mine is in a recycled jam jar and I am wondering whether the lid matters.",
    replies: [
      thread({
        author: ravi,
        ago: "25h",
        body: "A wide-mouth glass jar with the lid resting on top, not screwed down. A tight lid builds up pressure.",
      }),
      thread({
        author: lena,
        ago: "24h",
        body: "Plastic deli container here. It works fine, and it is easy to mark the level with a rubber band.",
      }),
      thread({
        author: priya,
        ago: "23h",
        body: "Glass, with a rubber band around it so I can see how far it rose. I wash it every week or so.",
      }),
      thread({
        author: wen,
        ago: "22h",
        body: "A tall, narrow jar makes the rise easy to read, but it is harder to stir.",
      }),
      thread({
        author: dan,
        ago: "21h",
        body: "Anything but a sealed jar. I learned that the loud way.",
      }),
      thread({
        author: ingrid,
        ago: "20h",
        body: "A ceramic crock with a loose cloth cover, like my grandmother used. It looks nice and stays cool.",
      }),
      thread({
        author: jonas,
        ago: "19h",
        body: "I use two jars and rotate them, so one is always being washed.",
      }),
      thread({
        author: alice,
        ago: "18h",
        body: "All of these work. What matters is that you can see the level and that the lid lets gas out.",
        replies: [
          thread({
            author: hollis,
            ago: "17h",
            body: "That settles it: a rubber band and a loose lid. Thank you!",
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
        body: "The short answer is yes, tap water works for most kitchens. If yours is heavily chlorinated, let it sit out for an hour first.",
      }),
    ],
  }),

  "first-loaf": thread({
    author: lena,
    ago: "5d",
    body: "My first loaf came out dense and gummy. What did I do wrong?",
    replies: [
      thread({
        author: alice,
        ago: "118h",
        body: "Probably under-proofed. Give the dough more time before shaping.",
      }),
      thread({
        author: jonas,
        ago: "4d",
        body: "And let it cool for an hour before slicing.",
      }),
    ],
  }),

  temperature: thread({
    author: sam,
    ago: "2w",
    body: "Our kitchen sits around 17 °C in winter and the starter barely moves. The post says:\n\n> Feed when it has doubled and just begins to fall.\n\nIn a cold kitchen that point can take 12 hours or more, so the schedule has to follow the starter, not the clock. What worked for me:\n\n1. A spot on top of the fridge\n2. An oven with only the light on\n3. Slightly warmer water at feeding",
    replies: [
      thread({
        author: hollis,
        ago: "13d",
        body: "The oven light trick is great, but put a note on the door so nobody preheats it.",
      }),
    ],
  }),

  "flour-brand": thread({
    author: ravi,
    ago: "5w",
    body: "Is it worth paying more for flour? I compared two bags and wrote down the results: [flour comparison notes](https://example.org/notes/flour-comparison). The short version is that the protein content on the label mattered more than the brand.",
    replies: [
      thread({
        author: priya,
        ago: "34d",
        body: "Agree. Look for `protein` on the nutrition panel: 11 to 13 g per 100 g is a good range for bread.",
        replies: [
          thread({
            author: ravi,
            ago: "33d",
            body: "Thanks, I will check the rest of my cupboard.",
          }),
        ],
      }),
    ],
  }),

  thanks: thread({
    author: guestNamed("Anonymous baker"),
    ago: "9w",
    body: "Great write-up!",
  }),

  "water-quality": thread({
    author: jonas,
    ago: "95d",
    body: "I live in a hard-water area and my starter was sluggish for months. After switching to filtered water it started doubling reliably within a week. I do not know whether the minerals or the chlorine were the problem, but the difference was obvious.\n\nIf you are stuck, try a side-by-side test with two jars: same flour, same feeding times, one with tap water and one with filtered. Write down the rise after four, six and eight hours. It takes a week and costs almost nothing.",
    replies: [
      thread({
        author: alice,
        ago: "90d",
        body: "Thanks for sharing this. A side-by-side test is exactly how I would approach it too.",
      }),
    ],
  }),
};
