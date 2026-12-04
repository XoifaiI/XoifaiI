/*
  Shapes: SVG path data for the Material 3 Expressive shapes the dashboard uses, the banner's
  free-form blobs, and rectangles with their own radius at each corner. Every function returns
  the `d` of a path.

  A lobed circle is a circle whose radius rises and falls with a cosine around it. Four deep
  lobes make the clover, eight shallow ones the sunny, twelve the cookie. A blob is a closed
  Catmull-Rom spline through points set around an ellipse, each pushed in or out by its radius.

  Usage:
    shapes.clover(42, 40, 19)
    blob(30, -20, 200, 130, [1, 0.82, 1.12, 0.92, 1.06, 0.9], 0.3)
    roundedRect(0, 0, 396, 124, [32, 32, 8, 8])
*/

const lobedCircleSteps = 240;

const pathNumber = (value) => value.toFixed(2);

export function lobedCircle(centerX, centerY, radius, lobes, depth, rotation = 0) {
  const points = [];
  for (let step = 0; step <= lobedCircleSteps; step++) {
    const angle = (step / lobedCircleSteps) * Math.PI * 2;
    const distance = radius * (1 - depth + depth * Math.cos(lobes * (angle - rotation)));
    const x = pathNumber(centerX + distance * Math.cos(angle));
    const y = pathNumber(centerY + distance * Math.sin(angle));
    points.push(`${step === 0 ? "M" : "L"}${x} ${y}`);
  }
  return points.join("") + "Z";
}

export const shapes = {
  circle: (centerX, centerY, radius) =>
    `M${centerX - radius} ${centerY}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`,
  clover: (centerX, centerY, radius) => lobedCircle(centerX, centerY, radius * 1.08, 4, 0.18, Math.PI / 4),
  sunny: (centerX, centerY, radius) => lobedCircle(centerX, centerY, radius * 1.04, 8, 0.08),
  cookie: (centerX, centerY, radius) => lobedCircle(centerX, centerY, radius * 1.04, 12, 0.06),
};

export function blob(centerX, centerY, radiusX, radiusY, radii, rotation = 0) {
  const count = radii.length;
  const points = radii.map((radius, index) => {
    const angle = rotation + (index / count) * Math.PI * 2;
    return [centerX + radiusX * radius * Math.cos(angle), centerY + radiusY * radius * Math.sin(angle)];
  });
  const pointAt = (index) => points[(index + count) % count];

  let path = `M${pathNumber(points[0][0])} ${pathNumber(points[0][1])}`;
  for (let index = 0; index < count; index++) {
    const before = pointAt(index - 1);
    const start = pointAt(index);
    const end = pointAt(index + 1);
    const after = pointAt(index + 2);
    const control1 = [start[0] + (end[0] - before[0]) / 6, start[1] + (end[1] - before[1]) / 6];
    const control2 = [end[0] - (after[0] - start[0]) / 6, end[1] - (after[1] - start[1]) / 6];
    path += `C${pathNumber(control1[0])} ${pathNumber(control1[1])} ` +
      `${pathNumber(control2[0])} ${pathNumber(control2[1])} ${pathNumber(end[0])} ${pathNumber(end[1])}`;
  }
  return path + "Z";
}

export function roundedRect(x, y, width, height, [topLeft, topRight, bottomRight, bottomLeft]) {
  return `M${x + topLeft} ${y}H${x + width - topRight}A${topRight} ${topRight} 0 0 1 ${x + width} ${y + topRight}` +
    `V${y + height - bottomRight}A${bottomRight} ${bottomRight} 0 0 1 ${x + width - bottomRight} ${y + height}` +
    `H${x + bottomLeft}A${bottomLeft} ${bottomLeft} 0 0 1 ${x} ${y + height - bottomLeft}` +
    `V${y + topLeft}A${topLeft} ${topLeft} 0 0 1 ${x + topLeft} ${y}Z`;
}
