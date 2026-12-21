// Changing either list, their order or the hash changes people's tags, which is a
// breaking change.
export const ADJECTIVES: readonly string[] =
  "airy calm cozy dewy kind soft snug warm tiny neat mild glad keen rosy sunny minty merry jolly peppy perky zippy fuzzy misty comfy happy lucky dandy nifty shiny silky downy sandy mossy leafy lunar coral amber lilac peach mint plum sage aqua teal ruby jade gold snowy rainy windy foggy balmy crisp fresh quiet swift brave witty zesty sweet plush fizzy jazzy sleek".split(
    " ",
  );

export const ANIMALS: readonly string[] =
  "otter panda koala bunny seal fawn robin finch lamb gecko owl fox cat pup bee newt frog duck deer crab swan dove wren lark kiwi pika mole hare bear cub joey kit chick puppy kitty vole yak llama sloth lemur moth snail whale orca quail goose egret heron ibis mouse pony foal koi bison stoat tapir ant elk tern puma lynx okapi quoll corgi".split(
    " ",
  );

/** Two words picked by the account id alone, so server and browser agree on them. */
export function generatedTag(accountId: string): string {
  // 32-bit FNV-1a, with the high half folded into the bits used.
  let hash = 0x811c9dc5;
  for (let index = 0; index < accountId.length; index++) {
    hash = Math.imul(hash ^ accountId.charCodeAt(index), 0x01000193);
  }

  const pick = (hash ^ (hash >>> 16)) >>> 0;

  return `#${ADJECTIVES[pick % 64]}-${ANIMALS[(pick >>> 6) % 64]}`;
}
