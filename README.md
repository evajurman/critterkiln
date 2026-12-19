![CritterKiln: draw, sculpt and dress up critters](public/og-image.jpg)

# CritterKiln

Draw a shape and it puffs up into a soft 3D critter. Sculpt it, pose it, give it eyes, colors and a hat, then make it move. Free, in your browser.

**[Open CritterKiln →](https://evajurman.github.io/critterkiln/)**

## Draw it

Pick a part and draw its outline. It puffs up like a balloon. On a middle part, draw one half and it mirrors to the other side.

![Drawing the outline of a part on the drawing board](docs/draw.png)

## Grow and pose it

Start from a body plan, then add, extend or split parts. Drag the orange handles to bend joints and the purple ones to slide parts. Joins between parts smooth over on their own.

![Posing a critter with the orange and purple handles](docs/pose.png)

## Dress it up

Choose colors and materials (clay, felt, toy, glass, knitted, stone, metal and more), add markings like spots and stripes, give it eyes, and attach stuff like hats. Things you make on the Bench sit in the Stuff pane: drag one onto a creature to put it on, or onto the floor to stand it in the scene on its own.

![The Look tab: colors and materials](docs/look.png)

## Make it move

Give any part a looping motion (circle, step, swing, figure 8, breathe) and drag its path right in the view. Export the loop as a GIF.

![The Animate tab: a walking step drawn as a path at the foot](docs/animate.png)

## Two ways to work

- **Panes** hold every tool. Drag a tab to float it over the view, dock it to the left or right, split another pane, or join its tabs.
- **The tool ring** in the bottom left picks what a click or drag in the view does: Select, Pose, Move, Rotate, Scale, Draw, Paint or Fill (click a part to fill it, double-click for the whole creature). Beside it, the tool in use shows its options: Paint's brush (paint or erase, size, surface, mirror, erase all), Pose's handles and Pull limbs, Mirror for Move, Rotate and Scale. Its color dot is the paint color: click it for the palette in a wheel. Undo sits in its middle (right-click: redo); play / stop is in the Animate panel.
- **Palettes** swap the colors offered everywhere you pick one (Settings, or the strip beside any swatches).

Your creations save in the browser. Use **File** to save or open `.creature` files and share them. The app works offline too.

## Run it locally

You need [Node.js](https://nodejs.org/) 22 or newer.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build into dist/
```

Built with [three.js](https://threejs.org/), TypeScript and Vite. Every push to `main` deploys to GitHub Pages.
