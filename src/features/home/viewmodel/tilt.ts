type Box = { x: number; y: number; width: number; height: number };
/** How the crystal leans towards the pointer, as values of its CSS variables. */
export function tilt(pointer: { x: number; y: number }, box: Box) {
  const x = (pointer.x - box.x) / box.width - 0.5;
  const y = (pointer.y - box.y) / box.height - 0.5;
  return {
    "--rx": y * -16 + "deg",
    "--ry": x * 21 + "deg",
    "--x": x * 17 + "px",
    "--y": y * 14 + "px",
  };
}
