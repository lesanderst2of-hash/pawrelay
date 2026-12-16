import json,soundfile as sf, numpy as np,os
from kokoro_onnx import Kokoro
from pathlib import Path
k=Kokoro('speech.onnx','voices.bin')
lines=json.load(open('lines.json'))
for i,(_,_,narration) in enumerate(lines,1):
 path=Path('film')/f'{i:02}.wav'
 sig,r=k.create(narration,voice='af_heart',speed=1.00,lang='en-us')
 sig=sig/(max(abs(sig))+.00001)*.91
 sf.write(path,sig,r)
 print(i,len(sig)/r,flush=True)
