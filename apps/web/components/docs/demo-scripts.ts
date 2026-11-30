import type { DemoApi, DemoScript } from "@/components/docs/demo-player";

/**
 * The scripted tours behind each Play button. A script only says what a hand
 * would do and what to call it; the player does the moving and the dispatching.
 * Every caption describes something the component really does.
 */

const labelled = (d: DemoApi, prefix: string) =>
  d.find(`button[aria-label^="${prefix}"]`);

const byText = (d: DemoApi, text: string) => {
  const el = d
    .findAll("button")
    .find((button) => button.textContent?.trim().startsWith(text));
  if (!el) throw new Error(`Demo: no button reads ${text}`);
  return el;
};

export const stampCollectionScript: DemoScript = async (d) => {
  const open = async (
    label: string,
    [hover, press, tilt, close]: [string, string, string, string],
  ) => {
    d.say(hover);
    await d.hover(labelled(d, label), 650, 0.5, 0.45);
    await d.sleep(550);
    d.say(press);
    await d.sleep(350);
    await d.click();
    await d.sleep(1200);
    d.say(tilt);
    const r = d.root.getBoundingClientRect();
    await d.moveTo(r.left + r.width * 0.4, r.top + r.height * 0.36, 600);
    await d.moveTo(r.left + r.width * 0.62, r.top + r.height * 0.64, 800);
    await d.moveTo(r.left + r.width * 0.52, r.top + r.height * 0.5, 450);
    d.say(close);
    await d.sleep(500);
    d.key("Escape");
    await d.sleep(1300);
  };

  await d.sleep(600);
  await open("Rising sun", [
    "Hover a stamp to lift it",
    "Press to bring it forward",
    "Move the pointer to tilt it",
    "Esc puts them back",
  ]);
  await open("Wave crest", [
    "Every stamp opens the same way",
    "Press it",
    "Move to tilt",
    "Esc to close",
  ]);
  await open("Chrysanthemum", [
    "Try the last one",
    "Press it",
    "Move to tilt",
    "Esc to close",
  ]);
  d.say("");
  await d.sleep(400);
};

export const stickerPeelScript: DemoScript = async (d) => {
  // by position and not by name, so the tour works on whichever set is swapped in
  const sticker = (n: number) => {
    const all = d.findAll("button[aria-describedby]");
    const el = all[n % all.length];
    if (!el) throw new Error("Demo: no stickers on the board");
    return el;
  };

  await d.sleep(600);
  d.say("Press a sticker and pull");
  await d.drag(sticker(0), [0.8, 0.55], [150, -40], 900);
  d.say("Let go to stick it somewhere new");
  await d.sleep(1300);
  d.say("Peel any sticker, in any direction");
  await d.drag(sticker(3), [0.2, 0.55], [-130, 30], 900);
  await d.sleep(900);
  await d.drag(sticker(6), [0.2, 0.55], [-110, -60], 800);
  await d.sleep(900);
  d.say("Each one is cut to its own shape");
  await d.drag(sticker(5), [0.8, 0.55], [130, -45], 900);
  await d.sleep(1500);
  d.say("");
  await d.sleep(400);
};

export const shelfDropScript: DemoScript = async (d) => {
  const knock = async (name: string) => {
    await d.hover(labelled(d, `Knock ${name} off`), 650);
    await d.sleep(350);
    await d.click();
  };

  await d.sleep(600);
  d.say("Press a print to knock it off");
  await knock("Crane");
  await d.sleep(1500);
  d.say("It falls in front or behind the shelf");
  await knock("Shower");
  await d.sleep(1500);
  await knock("Moon");
  await d.sleep(1500);
  await knock("Cypress");
  await d.sleep(1600);
  d.say("Put them back sets them down again");
  await d.hover(byText(d, "Put them back"), 800);
  await d.sleep(300);
  await d.click();
  await d.sleep(2400);
  d.say("");
  await d.sleep(400);
};

export const forecastListScript: DemoScript = async (d) => {
  const rowPoint = (text: string): [number, number] => {
    const r = byText(d, text).getBoundingClientRect();
    return [r.left + 70, r.top + r.height / 2];
  };
  const visit = async (text: string, ms: number, dwell: number) => {
    const [x, y] = rowPoint(text);
    await d.moveTo(x, y, ms);
    await d.sleep(dwell);
  };

  await d.sleep(700);
  d.say("Point at a day");
  await visit("Clear skies", 800, 1500);
  d.say("Its sky opens beside the list");
  await visit("Sea fog", 600, 1700);
  d.say("The word takes the weather");
  await visit("Light rain", 600, 1800);
  await visit("First snow", 600, 1900);
  d.say("Move on and the weather sheds");
  await visit("Thunder", 600, 2200);
  d.say("The card stays until you close it");
  const r = d.root.getBoundingClientRect();
  await d.moveTo(r.left + r.width - 90, r.top + 70, 900);
  await d.sleep(1500);
  d.say("Esc closes the card");
  await visit("Light rain", 700, 1100);
  d.key("Escape");
  await d.sleep(1500);
  d.say("");
  await d.sleep(400);
};

export const photoStackScript: DemoScript = async (d) => {
  // the pile's front card is the one the keyboard can reach
  const top = () => d.find('button[aria-label^="Open"][tabindex="0"]');

  await d.sleep(600);
  d.say("Drag the top photo aside");
  await d.drag(top(), [0.5, 0.5], [190, 16], 150);
  await d.sleep(1500);
  d.say("It goes to the back of the pile");
  await d.sleep(900);
  d.say("Either side works");
  await d.drag(top(), [0.5, 0.5], [-190, 16], 150);
  await d.sleep(1600);
  d.say("Press any photo to open it");
  await d.hover(top(), 700);
  await d.sleep(400);
  await d.click();
  await d.sleep(1800);
  d.say("Arrows walk the carousel");
  d.key("ArrowRight");
  await d.sleep(1100);
  d.key("ArrowRight");
  await d.sleep(1100);
  d.say("Esc puts the pile back");
  await d.sleep(700);
  d.key("Escape");
  await d.sleep(1800);
  d.say("");
  await d.sleep(400);
};

export const morphingToolbarScript: DemoScript = async (d) => {
  // every view's buttons stay in the DOM, so only the ones in the open view count
  const tool = (name: string) => {
    const el = d
      .findAll(`button[aria-label="${name}"]`)
      .find((button) => !button.closest("[inert]"));
    if (!el) throw new Error(`Demo: no open button named ${name}`);
    return el;
  };
  const press = async (name: string, ms = 650) => {
    await d.hover(tool(name), ms);
    await d.sleep(250);
    await d.click();
  };
  // a path across the board, in shares of its width and height
  const stroke = async (points: [number, number][]) => {
    const r = d.find("canvas").getBoundingClientRect();
    const at = ([fx, fy]: [number, number]): [number, number] => [
      r.left + r.width * fx,
      r.top + r.height * fy,
    ];
    const [first, ...rest] = points;
    if (!first) return;
    await d.moveTo(...at(first), 650);
    await d.sleep(150);
    d.down();
    for (const point of rest) await d.moveTo(...at(point), 260);
    d.up();
  };

  await d.sleep(600);
  d.say("Pick the pen");
  await press("Pen");
  await d.sleep(1200);
  d.say("Its options open in the same bar");
  await press("Orange", 600);
  await d.sleep(600);
  d.say("Draw on the board");
  await stroke([
    [0.2, 0.55],
    [0.28, 0.3],
    [0.36, 0.6],
    [0.44, 0.3],
    [0.52, 0.6],
    [0.6, 0.34],
    [0.7, 0.5],
  ]);
  await d.sleep(800);
  d.say("The pen's glyph flies across to become Back");
  await press("Back to tools");
  await d.sleep(1400);
  d.say("Shapes have their own view");
  await press("Shapes");
  await d.sleep(1200);
  await press("Ellipse", 600);
  await d.sleep(500);
  await stroke([
    [0.62, 0.18],
    [0.84, 0.5],
  ]);
  await d.sleep(800);
  await press("Back to tools");
  await d.sleep(1300);
  d.say("Undo takes it back");
  await press("Undo");
  await d.sleep(900);
  await press("Undo", 300);
  await d.sleep(1200);
  d.say("");
  await d.sleep(400);
};
