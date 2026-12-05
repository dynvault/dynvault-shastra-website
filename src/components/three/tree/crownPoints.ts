/**
 * Where the crown's leaf sprays are, in the scene (x, y, z per spray: its
 * twig, lowered to the middle of the spray), filled once the tree model has
 * loaded (SandalwoodTree). The installation scene's opening uses it to keep
 * the crown clear of the copy column (InstallCanvas, panClearOfCopy).
 */
export const crownPoints: { positions: Float32Array } = { positions: new Float32Array(0) };
