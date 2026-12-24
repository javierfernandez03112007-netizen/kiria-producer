"""«Oídos» para la música y la mezcla: la máquina no puede escuchar, así que dos modelos libres puntúan y comparan versiones (≈ 15 s por canción en procesador).

    python oidos.py ARCHIVO.wav [OTRO.wav@30-40 …] [--trozos]
AES (Meta, CC-BY 4.0), de 1 a 10: CE agrado · CU utilidad · PC riqueza · PQ calidad de producción.  CLAP (LAION, Apache 2.0): a qué frase se parece (0,7 es mucho).
Referencia (24-12-2026, música de VÉRTEBRA): CE 7,2 · PQ 7,8 · «épica» 0,74–0,78; la del modelo ACE-Step, CE 5,4–6,8 y «épica» 0,23.

Instalar (una vez, unos 3 min): entorno con torch (procesador), transformers, librosa, soundfile, safetensors, huggingface_hub, y:
  modelos: huggingface.co/facebook/audiobox-aesthetics (config.json, model.safetensors) → $OIDOS/aes ; laion/clap-htsat-unfused (todo) → $OIDOS/clap
  código:  pip download --no-deps --no-binary :all: audiobox_aesthetics  y descomprimir en $OIDOS/codigo (se usa sin torchaudio)
"""
import glob
import json
import os
import re
import sys
import warnings

warnings.filterwarnings('ignore')
import librosa
import numpy as np
import soundfile as sf
import torch

BASE = os.environ.get('OIDOS', '/root/models/oidos')
sys.path.insert(0, (glob.glob(BASE + '/codigo/**/src', recursive=True) or ['.'])[0])
FRASES = {'epica': 'epic cinematic orchestral film score with powerful brass, choir and drums, professional recording', 'heroe': 'heroic superhero movie theme, triumphant orchestra',
          'midi': 'cheap MIDI orchestra, synthesized General MIDI sounds', 'videojuego': 'old video game music, chiptune', 'voz': 'a person singing lyrics', 'guitarra': 'electric guitar rock band',
          'ruido': 'distorted noisy low quality audio with artifacts', 'ambiente': 'soft calm ambient drone'}


def lee(a):
    m = re.match(r'(.*)@([\d.]+)-([\d.]+)$', a)
    x, sr = sf.read(m.group(1) if m else a, dtype='float32', always_2d=True)
    x = x.mean(1)
    if m:
        x = x[int(float(m.group(2)) * sr):int(float(m.group(3)) * sr)]
    return x * min(.1 / (np.sqrt(np.mean(x ** 2)) + 1e-9), .95 / (np.abs(x).max() + 1e-9)), sr        # todas a la misma fuerza: que no gane la más alta


def main():
    from audiobox_aesthetics.model.aes import AXES_NAME, AesMultiOutput
    from safetensors.torch import load_file
    from transformers import ClapModel, ClapProcessor
    c = json.load(open(BASE + '/aes/config.json'))
    aes = AesMultiOutput(**{k: v for k, v in c.items() if k in AesMultiOutput.__dataclass_fields__})
    aes.load_state_dict(load_file(BASE + '/aes/model.safetensors'))
    aes.eval()
    clap, pro = ClapModel.from_pretrained(BASE + '/clap').eval(), ClapProcessor.from_pretrained(BASE + '/clap')
    norma = lambda v: (lambda u: u / u.norm(dim=-1, keepdim=True))(getattr(v, 'pooler_output', v))
    with torch.inference_mode():
        te = norma(clap.get_text_features(**pro(text=list(FRASES.values()), return_tensors='pt', padding=True)))
        print('%-30s %s | %s' % ('', ' '.join('%5s' % k for k in AXES_NAME), ' '.join('%10s' % k for k in FRASES)))
        for a in [a for a in sys.argv[1:] if not a.startswith('--')]:
            x, sr = lee(a)
            y, L = librosa.resample(x, orig_sr=sr, target_sr=16000), 160000
            w = [y[i:i + L] for i in range(0, len(y), L)]
            w = [v for v in w if len(v) > 32000 or len(w) == 1]
            W, K = torch.zeros(len(w), 1, L), torch.zeros(len(w), 1, L, dtype=torch.bool)
            for i, v in enumerate(w):
                W[i, 0, :len(v)], K[i, 0, :len(v)] = torch.from_numpy(v.copy()), True
            p, pe = aes({'wav': W, 'mask': K}), np.array([len(v) / L for v in w])
            p = {k: p[k].float().numpy().ravel() * aes.target_transform[k]['std'] + aes.target_transform[k]['mean'] for k in AXES_NAME}
            z = x if sr == 48000 else librosa.resample(x, orig_sr=sr, target_sr=48000)
            q = [z[i:i + 480000] for i in range(0, max(1, len(z) - 96000), 480000)]
            si = (norma(clap.get_audio_features(**pro(audio=q, sampling_rate=48000, return_tensors='pt'))) @ te.T).numpy()
            print('%-30s %s | %s' % (a.split('/')[-1][-30:], ' '.join('%5.2f' % ((p[k] * pe).sum() / pe.sum()) for k in AXES_NAME), ' '.join('%10.2f' % v for v in si.mean(0))), flush=True)
            if '--trozos' in sys.argv:
                for i in range(min(len(w), len(si))):
                    print('   %3d-%3d s %18s %s | %s' % (i * 10, i * 10 + 10, '', ' '.join('%5.2f' % p[k][i] for k in AXES_NAME), ' '.join('%10.2f' % v for v in si[i])))


if __name__ == '__main__':
    main()
