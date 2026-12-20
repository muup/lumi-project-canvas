// 4-Corner Homography Matrix Calculator for CSS matrix3d transform

export function getPerspectiveTransform(srcCorners, dstCorners) {
  // srcCorners: [{x, y}, {x, y}, {x, y}, {x, y}] (TL, TR, BR, BL)
  // dstCorners: [{x, y}, {x, y}, {x, y}, {x, y}]
  
  // Solves H * src = dst for 3x3 homography matrix H
  const A = [];
  const B = [];

  for (let i = 0; i < 4; i++) {
    const sx = srcCorners[i].x;
    const sy = srcCorners[i].y;
    const dx = dstCorners[i].x;
    const dy = dstCorners[i].y;

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    B.push(dx);

    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    B.push(dy);
  }

  const h = solveLinearSystem(A, B);
  if (!h) return null;

  // h array has 8 values (h33 = 1)
  return [
    h[0], h[3], 0, h[6],
    h[1], h[4], 0, h[7],
    0,    0,    1, 0,
    h[2], h[5], 0, 1
  ];
}

// Gaussian elimination for 8x8 system
function solveLinearSystem(A, B) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) {
        maxRow = k;
      }
    }

    // Swap max row with current
    const tmpA = A[i]; A[i] = A[maxRow]; A[maxRow] = tmpA;
    const tmpB = B[i]; B[i] = B[maxRow]; B[maxRow] = tmpB;

    if (Math.abs(A[i][i]) < 1e-10) return null;

    // Normalize row i
    for (let k = i + 1; k < n; k++) {
      const c = -A[k][i] / A[i][i];
      for (let j = i; j < n; j++) {
        if (i === j) {
          A[k][j] = 0;
        } else {
          A[k][j] += c * A[i][j];
        }
      }
      B[k] += c * B[i];
    }
  }

  // Back substitution
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += A[i][j] * x[j];
    }
    x[i] = (B[i] - sum) / A[i][i];
  }
  return x;
}

export function applyKeystoneTransform(element, keystonePoints, width, height) {
  if (!element) return;
  
  const src = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height }
  ];

  const dst = keystonePoints.map(p => ({
    x: p.x * width,
    y: p.y * height
  }));

  const m = getPerspectiveTransform(src, dst);
  if (m) {
    element.style.transformOrigin = '0 0';
    element.style.transform = `matrix3d(${m.join(',')})`;
  } else {
    element.style.transform = 'none';
  }
}
