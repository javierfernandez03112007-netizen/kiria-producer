// (provisional: el camión del pavo real tal cual, solo para ver el punto de partida)
export async function makeCamion(THREE, R, ctx) {
  const { makeCamion: hace } = await import('../../bomberados_pavoreal/web/camion.js'), { materiales } = await import('../../bomberados_pavoreal/web/aparato.js');
  const C = await hace(R, materiales(), -1), K = ctx.SIT.CAMION; C.G.position.set(K.x, 0, K.z); C.G.rotation.y = K.giro; ctx.scene.add(C.G);
  return { G: C.G, set: t => C.set(t, ctx.S) };
}
