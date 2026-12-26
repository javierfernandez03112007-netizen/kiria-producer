import sys; from h2 import *
import h2; h2.W = '../web/'
N = 64; Q = float(sys.argv[1]) if len(sys.argv) > 1 else 78
M, T1, T2 = lee('M'), lee('T1'), lee('T2')
def junta(k, g, cero=False):                                  # 512 × 768: el muro (512 × 256) y, encima, las dos torres (256 × 512)
    h = [g(x[k]) for x in (M, T1, T2)]; w = h[0].shape[2]; u = h[0].shape[1]; V = np.zeros((N, u * 3, w), np.uint8)
    V[:, :u] = 0 if cero else h[0]; V[:, u:, :w // 2] = h[1]; V[:, u:, w // 2:] = h[2]; return V
guarda('fuego_masas.webp', rej(junta(0, cal), 8), rej(junta(1, lambda S: hol(S, 5.0), True), 8), Q)
guarda('fuego_masas_v.webp', rej(junta(2, lambda u: vel(u, 24)), 8), rej(junta(3, lambda u: vel(u, 24)), 8), 90)
for q in (M, T1, T2): print('v máx', np.abs(q[2]).max() / 24, np.abs(q[3]).max() / 24)
