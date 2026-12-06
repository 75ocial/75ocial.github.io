/* Shared pixel mascots for the staff gate. Generated from js/board.js. */
(function () {
const PIXEL_BOY = {
    palette: { h: "#241c17", s: "#e0b48a", e: "#14100e", m: "#7a2c24", b: "#c96a5a", r: "#b3261e", t: "#2a2320" },
    rows: [
      "....hhhhhh....",
      "..hhhhhhhhhh..",
      ".hhhhhhhhhhhh.",
      ".hhhhhhhhhhhh.",
      ".hhhhsssshhhh.",
      ".hhsssssssshh.",
      ".hssssssssssh.",
      ".hsseesseessh.",
      ".hsseesseessh.",
      ".hssssssssssh.",
      ".hbbssssssbbh.",
      ".hssssmmssssh.",
      "..hssssssssh..",
      "..rrrrrrrrrr..",
      "rrrrrrrrrrrrrr",
      "rrrrrrrrrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrrrrrrrrr",
      ".rrrrrrrrrrrr.",
      "..rrrrrrrrrr..",
      "...tttttttt...",
      "...ttt..ttt...",
      "...ttt..ttt...",
      "..hhhh..hhhh..",
    ],
  };

  function pixelSprite(sprite, label, extra = "") {
    const rects = [];
    sprite.rows.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const fill = sprite.palette[char];
        if (!fill) return;
        const cls = char === "e" ? ' class="px-eye"' : char === "m" ? ' class="px-smile"' : "";
        rects.push(`<rect${cls} x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
      });
    });
    return `<svg class="mascot-boy px-boy ${extra}" viewBox="0 0 14 ${sprite.rows.length}" role="img" aria-label="${label}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
  }

  const PIXEL_GIRL = {
    palette: { ...PIXEL_BOY.palette, r: "#7a4e8c", h: "#3a2a1e", p: "#e0a0b8" },
    rows: PIXEL_BOY.rows.map((row, y) => {
      if (y < 4 || y > 17) return row;
      const chars = row.split("");
      if (chars[0] === ".") { chars[0] = "h"; chars[1] = "h"; }
      if (chars[13] === ".") { chars[13] = "h"; chars[12] = "h"; }
      return chars.join("");
    }),
  };
  PIXEL_GIRL.rows[2] = "..hhhhpphhhh..";

  function pixelBoy() { return pixelSprite(PIXEL_BOY, "Rook, the board mascot"); }
  function pixelGirl() { return pixelSprite(PIXEL_GIRL, "Mei, Rook's companion", "px-girl"); }
  window.mascotBoy = () => pixelBoy();
  window.mascotGirl = () => pixelGirl();
})();