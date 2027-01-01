/** The little of WebGL2 that the line needs: one shader, meshes of flat faces, one list of things to draw. */
export type Mesh = { vao: WebGLVertexArrayObject; count: number };
export type Colour = [number, number, number];
/** `flat`: as it is, without light: shadows and lamps. */
export type Item = { mesh: Mesh; at: Float32Array; colour: Colour; flat?: boolean };

const VERTEX = `#version 300 es
in vec3 place; in vec3 normal;
uniform mat4 view, at; uniform vec3 colour; uniform float flatness;
out vec3 tone;
void main() {
  vec3 n = normalize(mat3(at) * normal);
  float light = 0.66 + 0.34 * max(dot(n, vec3(-0.30, 0.90, 0.31)), 0.0) + 0.14 * max(n.z, 0.0) - 0.06 * max(n.x, 0.0);
  tone = colour * mix(min(light, 1.04), 1.0, flatness);
  gl_Position = view * at * vec4(place, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision mediump float; in vec3 tone; out vec4 pixel;
void main() { pixel = vec4(tone, 1.0); }`;

export function renderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "place");
  gl.bindAttribLocation(program, 1, "normal");
  gl.linkProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  let names: Record<"view" | "at" | "colour" | "flatness", WebGLUniformLocation | null> | undefined;

  /** A mesh of triangles: each three points are one flat face, wound either way. */
  function mesh(points: number[][]): Mesh {
    const data = new Float32Array(points.length * 6);
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = [points[i], points[i + 1], points[i + 2]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const long = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) data.set([...points[i + k], n[0] / long, n[1] / long, n[2] / long], (i + k) * 6);
    }
    const vao = gl!.createVertexArray()!;
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, 3, gl!.FLOAT, false, 24, i * 12);
    }
    return { vao, count: points.length };
  }

  // Building the program takes long on some cards. With this the page does not wait for it: it asks each frame.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const ready = () => !!names || !beside || (gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR) as boolean);

  /** `under` lies on the ground and is hidden by all that stands there. False: the program is broken. */
  function draw(view: Float32Array, under: Item[], items: Item[]) {
    if (!names) {
      if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) return false;
      names = { view: uniform("view"), at: uniform("at"), colour: uniform("colour"), flatness: uniform("flatness") };
    }
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.useProgram(program);
    gl!.uniformMatrix4fv(names.view, false, view);
    for (const [list, deep] of [[under, false], [items, true]] as const) {
      if (deep) gl!.enable(gl!.DEPTH_TEST);
      else gl!.disable(gl!.DEPTH_TEST);
      for (const one of list) {
        gl!.bindVertexArray(one.mesh.vao);
        gl!.uniformMatrix4fv(names.at, false, one.at);
        gl!.uniform3fv(names.colour, one.colour);
        gl!.uniform1f(names.flatness, one.flat ? 1 : 0);
        gl!.drawArrays(gl!.TRIANGLES, 0, one.mesh.count);
      }
    }
    return true;
  }
  const lose = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { mesh, ready, draw, lose };
}
