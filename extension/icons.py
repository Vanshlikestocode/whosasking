"""Icon: a keyhole on canary."""
import numpy as np, zlib, struct
def png(a, p):
    h, w, _ = a.shape; raw = b"".join(b"\0" + a[y].tobytes() for y in range(h))
    c = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    open(p, "wb").write(b"\x89PNG\r\n\x1a\n" + c(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + c(b"IDAT", zlib.compress(raw, 9)) + c(b"IEND", b""))
for n in (16, 48, 128):
    k = n * 8; y, x = (np.mgrid[0:k, 0:k] + .5) / k
    q = np.maximum(np.abs(np.stack([x, y]) - .5) - .28, 0); body = np.hypot(*q) < .2
    key = (np.hypot(x - .5, y - .38) < .17) | ((y > .4) & (y < .8) & (np.abs(x - .5) < .06 + (y - .4) * .28))
    a = np.zeros((k, k, 4)); a[body] = (247, 229, 43, 255); a[body & key] = (74, 31, 209, 255)
    a = a.reshape(n, 8, n, 8, 4); al = a[..., 3:].mean((1, 3)); rgb = (a[..., :3] * a[..., 3:]).mean((1, 3)) / np.maximum(al, 1)
    png(np.concatenate([rgb, al], -1).round().astype(np.uint8), f"extension/icon{n}.png")
