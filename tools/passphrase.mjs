/* npm run passphrase [folder]  Makes a strong, easy-to-type passphrase. */
import fs from "node:fs";
import path from "node:path";
import { randomInt } from "node:crypto";
import { ROOT, run, isMain } from "./family.mjs";

export const WORDS = `
acorn anchor apple apron arrow autumn badger bagel banjo barley basket beacon beaver bench berry bicycle
biscuit blanket blossom bonnet bottle boulder branch bread breeze bridge bronze broom bucket butter button cabin
cactus camel candle canoe canyon carrot castle cedar cello chalk cherry chess chimney cider cinnamon circus
clover cobalt cocoa comet compass copper coral cotton cradle crane crayon cricket crystal cushion daisy dancer
diamond dolphin domino donkey dragon drum eagle easel elbow ember engine falcon feather fern ferry fiddle
finch flannel flute forest fossil fountain fox galaxy garden garlic ginger giraffe glacier glove goblet goose
granite grape guitar hammer hammock harbor harvest hazel hedge helmet heron honey hornet island ivory jacket
jasmine jelly jigsaw jungle kayak kettle kitten ladder lagoon lantern lemon lentil library lilac linen lizard
lobster locket lumber magnet mango maple marble market meadow melon mirror mitten monkey morning mosaic muffin
mustard napkin needle nickel noodle nutmeg oatmeal ocean olive onion orange orchard otter owl oyster paddle
paint panda paper parade parrot pasture peanut pebble pelican pencil pepper piano pickle pigeon pillow pilot
pine planet plum pocket pony poppy potato prairie pumpkin puzzle quarry quilt rabbit radio radish raisin
raven ribbon river robin rocket rooster saddle saffron sailor salmon sandal saturn scarf seashell shadow shovel
silver sketch slipper snowman sparrow spinach spoon squirrel stable sunset sweater table teapot thimble thunder ticket
timber toast tomato tractor trumpet tulip tunnel turkey turnip turtle umbrella valley vanilla velvet village violin
waffle wagon walnut walrus whistle willow window winter wizard wool yarn yellow zebra zipper bamboo beetle bramble buffalo canary cobbler`.trim().split(/\s+/);

export const makePassphrase = (count = 8) => Array.from({ length: count }, () => WORDS[randomInt(WORDS.length)]).join(" ");

if (isMain(import.meta.url)) run(async () => {
  const folder = path.resolve(process.argv[2] || path.join(ROOT, "my-family")), file = path.join(folder, "passphrase.txt");
  if (!fs.existsSync(folder)) throw new Error("Make your my-family folder first. See docs/SETUP.md.");
  if (fs.existsSync(file)) throw new Error(`There is already a passphrase in ${file}. Delete that file first if you want a new one.`);
  fs.writeFileSync(file, makePassphrase() + "\n", { mode: 0o600, flag: "wx" });
  console.log(`A new passphrase is saved in ${file}\nWrite it down somewhere safe. If it is lost, the published archive cannot be opened.`);
});
