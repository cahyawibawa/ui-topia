import type { DemoApi, DemoScript } from "@/components/docs/demo-player";

/**
 * The scripted tours behind each Play button. A script only says what a hand
 * would do and what to call it; the player does the moving and the dispatching.
 * Every caption describes something the component really does, and between them
 * the tours press every kind of control a component has.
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

/**
 * A control in the view that is open, found by its label or by what it reads.
 * Every view stays in the DOM, inert, so the closed ones must not count.
 */
const open = (d: DemoApi, name: string) => {
  const el = d
    .findAll("button")
    .find(
      (button) =>
        (button.getAttribute("aria-label") ?? button.textContent?.trim()) ===
          name && !button.closest("[inert]"),
    );
  if (!el) throw new Error(`Demo: no open control named ${name}`);
  return el;
};

/** glide onto a control, settle, then press it */
const press = async (d: DemoApi, el: Element, ms = 650) => {
  await d.hover(el, ms);
  await d.sleep(250);
  await d.click();
};

export const stampCollectionScript: DemoScript = async (d) => {
  const stage = () => d.root.getBoundingClientRect();

  const tour = async (
    label: string,
    captions: [string, string, string, string],
    close: "key" | "stamp" | "table",
  ) => {
    const [hover, pressIt, tilt, closing] = captions;
    d.say(hover);
    await d.hover(labelled(d, label), 650, 0.5, 0.45);
    await d.sleep(550);
    d.say(pressIt);
    await d.sleep(350);
    await d.click();
    await d.sleep(1200);
    d.say(tilt);
    const r = stage();
    await d.moveTo(r.left + r.width * 0.4, r.top + r.height * 0.36, 600);
    await d.moveTo(r.left + r.width * 0.62, r.top + r.height * 0.64, 800);
    await d.moveTo(r.left + r.width * 0.52, r.top + r.height * 0.5, 450);
    d.say(closing);
    await d.sleep(500);
    if (close === "key") {
      d.key("Escape");
    } else if (close === "stamp") {
      await d.hover(labelled(d, label), 500);
      await d.click();
    } else {
      await d.moveTo(r.left + 40, r.top + 40, 600);
      await d.click();
    }
    await d.sleep(1300);
  };

  await d.sleep(600);
  await tour(
    "Rising sun",
    [
      "Hover a stamp to lift it",
      "Press to bring it forward",
      "Move the pointer to tilt it",
      "Esc puts them back",
    ],
    "key",
  );
  await tour(
    "Wave crest",
    [
      "Every stamp opens the same way",
      "Press it",
      "Move to tilt",
      "Press the stamp again to close",
    ],
    "stamp",
  );
  await tour(
    "Chrysanthemum",
    ["Try the last one", "Press it", "Move to tilt", "Or press the table"],
    "table",
  );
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
  await d.sleep(1200);

  // the keyboard peels too: a tap is a step with a small curl
  d.say("Or tab to one and use the arrow keys");
  const focused = sticker(1);
  focused.focus();
  await d.sleep(500);
  for (let i = 0; i < 6; i++) {
    d.key("ArrowRight", focused);
    await d.sleep(260);
  }
  for (let i = 0; i < 3; i++) {
    d.key("ArrowDown", focused);
    await d.sleep(260);
  }
  await d.sleep(1400);
  d.say("");
  await d.sleep(400);
};

export const shelfDropScript: DemoScript = async (d) => {
  const knock = async (name: string, ms = 650) => {
    await d.hover(labelled(d, `Knock ${name} off`), ms);
    await d.sleep(300);
    await d.click();
  };

  await d.sleep(600);
  d.say("Press a print to knock it off");
  await knock("Crane");
  await d.sleep(1500);
  d.say("It falls in front or behind the shelf");
  await knock("Shower");
  await d.sleep(1400);
  await knock("Moon");
  await d.sleep(1300);
  d.say("Knock them all off");
  for (const name of ["Cypress", "Carp", "Snow"]) {
    await knock(name, 500);
    await d.sleep(900);
  }
  await d.sleep(900);
  d.say("Put them back sets them down again");
  await press(d, byText(d, "Put them back"), 800);
  await d.sleep(2600);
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
  await d.sleep(1300);
  d.say("Esc closes the card");
  await visit("Light rain", 700, 1000);
  d.key("Escape");
  await d.sleep(1400);

  // a press chooses a day too, which is how a touch screen does it
  d.say("Press a day to choose it");
  await visit("First snow", 700, 500);
  await d.click();
  await d.sleep(2000);
  d.say("Tab through them from the keyboard");
  for (const name of ["Sea fog", "Clear skies"]) {
    byText(d, name).focus();
    await d.sleep(1700);
  }
  d.say("Esc closes it again");
  d.key("Escape");
  await d.sleep(1400);
  d.say("");
  await d.sleep(400);
};

export const photoStackScript: DemoScript = async (d) => {
  // the pile's front card is the one the keyboard can reach
  const top = () => d.find('button[aria-label^="Open"][tabindex="0"]');
  const control = (prefix: string) => {
    const el = d
      .findAll("button")
      .find(
        (button) =>
          button.getAttribute("aria-label")?.startsWith(prefix) &&
          !button.closest("[inert]"),
      );
    if (!el) throw new Error(`Demo: no open control starting ${prefix}`);
    return el;
  };

  await d.sleep(600);
  d.say("Hover the pile and it fans out");
  await d.hover(top(), 800);
  await d.sleep(1100);
  d.say("Drag the top photo aside");
  await d.drag(top(), [0.5, 0.5], [190, 16], 150);
  await d.sleep(1500);
  d.say("It goes to the back of the pile");
  await d.sleep(900);
  d.say("Either side works");
  await d.drag(top(), [0.5, 0.5], [-190, 16], 150);
  await d.sleep(1600);
  d.say("Or send it back with the arrow keys");
  top().focus();
  await d.sleep(400);
  d.key("ArrowRight", top());
  await d.sleep(1500);
  d.key("ArrowLeft", top());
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
  d.say("So do its buttons");
  await press(d, control("Next photo"));
  await d.sleep(1100);
  await press(d, control("Previous photo"), 450);
  await d.sleep(1100);
  d.say("Close it with its button, or Esc");
  await press(d, control("Close the photo (Escape)"));
  await d.sleep(1800);
  d.say("");
  await d.sleep(400);
};

export const specimenStackScript: DemoScript = async (d) => {
  // the card in front is the one the keyboard can reach
  const front = () => d.find('button[data-card][tabindex="0"]');
  const nav = (label: string) => d.find(`button[aria-label="${label}"]`);
  // a press on a card: the stage hears the pointer, so a synthetic click on top would press it twice
  const tap = async () => {
    d.down();
    await d.sleep(150);
    d.up();
  };
  const stage = () => front().parentElement?.getBoundingClientRect();

  await d.sleep(1400);
  d.say("The card in front leans toward the pointer");
  const r = stage();
  if (r) {
    await d.moveTo(r.left + r.width * 0.5, r.top + r.height * 0.4, 700);
    await d.moveTo(r.left + r.width * 0.56, r.top + r.height * 0.52, 700);
    await d.moveTo(r.left + r.width * 0.46, r.top + r.height * 0.34, 700);
  }
  await d.sleep(400);
  d.say("Drag sideways to browse");
  await d.drag(front(), [0.5, 0.5], [-140, 0], 150);
  await d.sleep(1300);
  await d.drag(front(), [0.5, 0.5], [-140, 0], 150);
  await d.sleep(1300);
  d.say("Let go and it settles on a card");
  await d.drag(front(), [0.5, 0.5], [180, 0], 0);
  await d.sleep(1500);
  d.say("The arrows and keys step one card");
  await press(d, nav("Next card"), 600);
  await d.sleep(900);
  d.key("ArrowRight");
  await d.sleep(1000);
  d.key("ArrowLeft");
  await d.sleep(1100);
  d.say("Press the front card to inspect it");
  await d.hover(front(), 700);
  await d.sleep(350);
  await tap();
  await d.sleep(1700);
  d.say("Its data sheet is on the back");
  await d.sleep(1700);
  d.say("Press again to turn it back");
  await tap();
  await d.sleep(1600);
  d.say("Esc puts it back in the fan");
  d.key("Escape");
  await d.sleep(1700);
  d.say("");
  await d.sleep(400);
};

export const morphingToolbarScript: DemoScript = async (d) => {
  const tool = (name: string) => open(d, name);
  // the toolbar's tour has the most to show, so it moves a little quicker
  const go = (name: string, ms = 480) => press(d, tool(name), ms * 0.75);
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
  const drag = (from: [number, number], to: [number, number]) =>
    stroke([from, to]);
  const settle = (ms: number) => d.sleep(ms * 0.6);

  // a visit that was left in another view starts from the main one
  const stray = d
    .findAll('button[aria-label="Back to tools"]')
    .find((el) => !el.closest("[inert]"));
  if (stray) {
    await press(d, stray);
    await settle(1200);
  }

  await settle(600);
  d.say("Pick the pen");
  await go("Pen");
  await settle(1200);
  d.say("Pick an ink");
  await go("Orange", 600);
  await settle(500);
  d.say("And a stroke width");
  const slider = d
    .findAll("[role='slider']")
    .find(
      (el) =>
        !el.closest("[inert]") &&
        el.getAttribute("aria-label") === "Stroke width",
    );
  if (slider) {
    slider.focus();
    for (let i = 0; i < 6; i++) {
      d.key("ArrowRight", slider);
      await settle(160);
    }
  }
  await settle(500);
  d.say("Draw on the board");
  await stroke([
    [0.12, 0.5],
    [0.18, 0.26],
    [0.25, 0.54],
    [0.32, 0.26],
    [0.39, 0.54],
    [0.46, 0.3],
  ]);
  await settle(800);
  d.say("The pen's glyph flies across to become Back");
  await go("Back to tools");
  await settle(1400);

  d.say("Shapes have their own view");
  await go("Shapes");
  await settle(1100);
  await go("Rectangle", 600);
  await drag([0.52, 0.14], [0.7, 0.4]);
  await settle(600);
  d.say("Rectangle, ellipse, line and arrow");
  await go("Ellipse", 600);
  await drag([0.74, 0.14], [0.92, 0.4]);
  await settle(600);
  await go("Line", 500);
  await drag([0.46, 0.46], [0.66, 0.56]);
  await settle(500);
  await go("Arrow", 500);
  await drag([0.74, 0.58], [0.92, 0.48]);
  await settle(700);
  d.say("Outline or filled");
  await go("Filled", 600);
  await go("Rectangle", 450);
  await drag([0.52, 0.64], [0.66, 0.77]);
  await settle(700);
  d.say("Colour is its own view");
  await go("Choose color");
  await settle(1000);
  await go("Violet", 600);
  await settle(900);
  await go("Ellipse", 600);
  await drag([0.72, 0.64], [0.9, 0.77]);
  await settle(900);
  await go("Back to tools");
  await settle(1300);

  d.say("Type on the board");
  await go("Text");
  await settle(1100);
  await go("Larger", 500);
  const r = d.find("canvas").getBoundingClientRect();
  await d.moveTo(r.left + r.width * 0.1, r.top + r.height * 0.68, 650);
  await d.click();
  await settle(500);
  const field = d.find<HTMLTextAreaElement>("textarea");
  await d.type(field, "hello");
  await settle(600);
  await go("Back to tools");
  await settle(1300);

  d.say("Erase what you don't want");
  await go("Eraser");
  await settle(1100);
  await stroke([
    [0.74, 0.3],
    [0.84, 0.3],
    [0.94, 0.3],
  ]);
  await settle(700);
  d.say("Clear asks first");
  await go("Clear");
  await settle(1100);
  await go("Cancel");
  await settle(1100);
  await go("Back to tools");
  await settle(1300);

  d.say("Undo and redo");
  await go("Undo");
  await settle(700);
  await go("Undo", 400);
  await settle(700);
  await go("Redo", 400);
  await settle(1000);

  d.say("Select to move a drawing");
  await go("Select");
  await settle(900);
  await drag([0.59, 0.7], [0.4, 0.5]);
  await settle(1000);

  d.say("Clear empties the board");
  await go("Eraser");
  await settle(1100);
  await go("Clear");
  await settle(1000);
  await go("Clear", 500);
  await settle(1400);
  // Clear leaves the eraser's view open, so end on the main one, ready to replay
  await go("Back to tools");
  await settle(1200);
  d.say("");
  await settle(400);
};

export const textRevealScript: DemoScript = async (d) => {
  const control = (label: string) => d.find(`button[aria-label="${label}"]`);
  // the picker names the pattern in its live region, so the caption can too
  const pattern = () =>
    d.root.querySelector("output, .sr-only")?.textContent ?? "";
  const named = () => {
    const live = Array.from(d.root.querySelectorAll("output, .sr-only"))
      .map((el) => el.textContent ?? "")
      .find((text) => /^Pattern \d of \d/.test(text));
    return live?.replace(/^Pattern (\d) of \d, /, "$1 · ") ?? pattern();
  };

  await d.sleep(600);
  d.say("Use the chevrons to step through the patterns");
  await d.hover(control("Next pattern"), 700);
  await d.sleep(350);
  // eight presses visit every pattern once, whichever one it started on
  for (let i = 0; i < 8; i++) {
    await d.click();
    d.say(`Pattern ${named()}`);
    await d.sleep(i === 7 ? 4200 : 3000);
  }
  d.say("Press the name to play it again");
  await d.hover(control("Replay the reveal"), 700);
  await d.sleep(350);
  await d.click();
  await d.sleep(3600);
  d.say("Or step back");
  await d.hover(control("Previous pattern"), 700);
  await d.sleep(350);
  await d.click();
  d.say(`Pattern ${named()}`);
  await d.sleep(3200);
  d.say("");
  await d.sleep(400);
};

export const cassettePlayerScript: DemoScript = async (d) => {
  const key = (label: string) => d.find(`button[aria-label^="${label}"]`);
  const bar = () => d.find(".touch-none");

  await d.sleep(700);
  d.say("Press play and the reels turn");
  await press(d, key("Play"), 700);
  await d.sleep(3200);
  d.say("The tape moves from one reel to the other");
  await d.sleep(2200);
  d.say("Drag the bar to wind to a spot");
  const control = bar();
  const width = control.getBoundingClientRect().width;
  await d.drag(control, [0.2, 0.5], [width * 0.55, 0], 900);
  await d.sleep(2200);
  d.say("Restart winds it back");
  await press(d, key("Restart"), 700);
  // the key reads Pause once it has wound back and plays on, which a slow load can hold up
  for (
    let i = 0;
    i < 30 && !d.root.querySelector('button[aria-label^="Pause"]');
    i++
  ) {
    await d.sleep(100);
  }
  await d.sleep(1200);
  d.say("Pause stops the reels");
  await press(d, key("Pause"), 600);
  await d.sleep(1200);
  d.say("");
  await d.sleep(400);
};
