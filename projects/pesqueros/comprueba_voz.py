# python3 comprueba_voz.py <vídeo o audio> [carpeta del modelo] [episodio, 001 si no se dice]: ¿se entiende cada palabra con la música puesta?
import sherpa_onnx, subprocess, numpy as np, json, re, sys, difflib, unicodedata
M='/tmp/claude-0/s/680080819533/scratchpad/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/' if len(sys.argv)<3 else sys.argv[2]+'/'   # modelo Parakeet (ver projects/asiento_trasero/asr_parakeet.py)
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',num_threads=3,model_type='nemo_transducer')
NUM={'10':'diez','100':'cien'}; CIFRAS={'5':'cinco','7':'siete','8':'ocho','47':'cuarenta y siete','52':'cincuenta y dos','124':'ciento veinticuatro','505':'quinientos cinco'}; junta=lambda t:re.sub(r'\b(\d+)\b',lambda m:CIFRAS.get(m[1],m[1]),re.sub(r'\s+',' ',re.sub(r'\[[^\]]*\]',' ',t)))
lim=lambda t:[NUM.get(q,q) for q in limpia(junta(t).replace('adónde','a donde').replace('Adónde','a donde'))]
limpia=lambda t:re.sub(r'[^a-z0-9ñ ]','',''.join(c for c in unicodedata.normalize('NFD',t.lower().replace('ñ','~')) if unicodedata.category(c)!='Mn').replace('~','ñ')).split()
EP=sys.argv[3] if len(sys.argv)>3 else '001'; g=lim(open('/home/user/kiria-producer/projects/pesqueros/voz/ep%s.txt'%EP).read())
for f in sys.argv[1:2]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af','apad=pad_dur=4','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s=r.create_stream(); s.accept_waveform(16000,a); r.decode_stream(s); t=lim(s.result.text); q=difflib.SequenceMatcher(None,g,t)
    print(f.split('/')[-1],'coincide',round(q.ratio()*100,1),'%',[(g[a:b],t[c:d]) for o,a,b,c,d in q.get_opcodes() if o!='equal'][:14])
