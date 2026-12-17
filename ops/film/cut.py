import subprocess as sp,os,json,sys,re,wave
from pathlib import Path
src=Path(sys.argv[1])
meta=json.load(open(src/'timings.json'))
lines=json.load(open('lines.json'))
timeline=meta['times']
assert len(timeline)==16
ff=os.environ['FF']
def run(*cmd):
 sp.run([ff,'-hide_banner','-loglevel','error','-y',*map(str,cmd)],check=True)
def stamp(n):
 return f'00:{n//60:02}:{n%60:02},000'
srt=''
t=0
paths=meta['paths']
for id,r in paths.items():
 media=sp.run([ff,'-i',str(src/r['file'])],capture_output=True).stderr.decode()
 mm,ss=re.search(r'Duration: 00:(\d+):([0-9.]+)',media).groups()
 r['length']=int(mm)*60+float(ss)
 r['bias']=r['length']-(r['end']-r['start'])/1000
 print(id,r['length'],r['bias'])
# Reuse the original two-session footage and cut a cold open at full frame rate.
def cold_open():
 pieces=[]
 for i,(who,offset,stop,seconds) in enumerate([
    ('a',10.14,10.36,3.2),('a',11.04,12.30,3.0),('b',1.86,3.65,3.8)]):
  piece=f'film/shot{i}.mp4'
  pieces.append(piece)
  run('-ss',offset,'-t',stop-offset,'-i',src/paths[who]['file'],'-i',f'film/note{i}.png',
      '-filter_complex',f'[0:v]setpts={(seconds-.25)/(stop-offset)}*(PTS-STARTPTS),fps=25,tpad=stop_mode=clone:stop_duration=4[v];[v][1:v]overlay=format=auto,format=yuv420p[out]',
      '-map','[out]','-frames:v',round(25*seconds),'-an','-c:v','libx264','-crf',12,'-preset','veryfast',piece)
 with open('film/cold.txt','w') as stream:
  for piece in pieces: print("file '"+Path(piece).name+"'",file=stream)
 run('-f','concat','-safe',0,'-i','film/cold.txt','-c','copy','film/cold.mp4')
 # Show the real before/after panels alongside each other, following the age edit.
 a=src/paths['a']['file']
 run('-ss',4.08,'-i',a,'-ss',6.17,'-i',a,'-i','film/ranks.png','-filter_complex',
     '[0:v]crop=640:760:0:0,setpts=PTS-STARTPTS[l];[1:v]crop=640:760:0:0,setpts=PTS-STARTPTS[r];[l][r]hstack[b];[b][2:v]overlay=format=auto,format=yuv420p[out]',
     '-map','[out]','-frames:v',1,'film/pair.png')
phase13=paths['a']['file'].startswith('page@94227b74') and paths['b']['file'].startswith('page@ccba379f')
if phase13: cold_open()
for j,(s,nexts) in enumerate(zip(timeline,timeline[1:])):
 n=j+1;k=f'{n:02}';r=paths[s['id']]
 start=max(.05,(s['at']-r['start'])/1000+.06+max(-.08,min(.16,r['bias'])))
 end=(nexts['at']-r['start'])/1000-.06
 if n==8:end-=.2
 if n==10:end-=.15
 if n==11:end-=1.3
 if n==15:end-=.4
 # Frame-checked edit decision list for this recording only
 if paths['a']['file']=='page@325778efac7bf684b6ddc066be4f3ddb.webm':
  start,end=[(.06,1.88),(1.89,4.45),(4.5,7.46),(7.5,9.32),(9.94,12.52),(15.12,19.38),(19.4,21.3),(21.38,24.6),(start,end),(start,end),(28.66,31.72),(34.72,37.43),(37.7,40.42),(40.45,42.13),(42.16,44.5)][j]
 # Phase 13. Times checked against this two-context capture, including the new quote and receipt.
 if paths['a']['file']=='page@94227b74ca09c9a35789a25f8e6be2c9.webm' and paths['b']['file']=='page@ccba379f9eb9d09413cd61ffaeac310c.webm':
  start,end=[(.29,1.12),(1.30,4.20),(4.23,6.22),(6.23,8.14),(8.29,10.30),
             (10.34,12.34),(12.36,14.03),(14.08,15.75),(.07,1.84),(1.86,3.65),
             (18.63,20.56),(21.07,23.92),(24.32,26.14),(26.33,27.60),(27.78,29.77)][j]
 length=end-start
 duration=[10,10,11,12,11,12,10,11,10,11,12,12,13,11,12][j]
 assert length>.15
 stretch=min(4.6,(duration-.36)/length)
 print(n,start,length,stretch,duration,flush=True)
 srt+=f'{n}\n{stamp(t)} --> {stamp(t+duration)}\n{lines[j][1]}\n\n'
 t+=duration
 # Hold preceding frame over one-frame white navigation flashes.
 clean={5:r"select=not(between(t\,1.49\,1.62)),",15:r"select=not(between(t\,1.48\,1.61)),"}.get(n,'') if paths['a']['file'].startswith("page@325778ef") else ''
 if paths['a']['file'].startswith('page@94227b74'):
  clean={5:r"select=not(between(t\,1.40\,1.59)),",15:r"select=not(between(t\,1.04\,1.23)),"}.get(n,'')
 inputs=['-ss',start,'-t',length,'-i',src/r['file']]
 extra=[]
 effect=f'[0:v]{clean}setpts={stretch}*(PTS-STARTPTS),fps=25,tpad=stop_mode=clone:stop_duration={duration}'
 if phase13 and n==1:
  inputs=['-i','film/cold.mp4']
  effect='[0:v]fps=25'
 if phase13 and n==3:
  extra=['-i','film/pair.png']
  effect+="[live];[live][2:v]overlay=enable='gte(t,6.16)':format=auto"
 run(*inputs,'-i',f'film/{k}.png',*extra,'-filter_complex',effect+',pad=1280:920:0:52:color=black[v];[v][1:v]overlay=0:0:format=auto,format=yuv420p[out]','-map','[out]','-frames:v',duration*25,'-an','-c:v','libx264','-threads',4,'-crf','16','-preset','veryfast',f'film/part{k}.mp4')
 with wave.open(f'film/{k}.wav') as w:
  assert w.getnframes()/w.getframerate()+.75<=duration, 'Narration too long for scene '+k
 run('-i',f'film/{k}.wav','-af',f'adelay=750,apad,atrim=duration={duration}','-ar',48000,f'film/voice{k}.wav')
open('film/parts.txt','w').writelines(f"file 'part{i:02}.mp4'\n" for i in range(1,16))
open('film/voices.txt','w').writelines(f"file 'voice{i:02}.wav'\n" for i in range(1,16))
open('PawRelay.srt','w').write(srt)
run('-f','concat','-safe','0','-i','film/parts.txt','-f','concat','-safe','0','-i','film/voices.txt','-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=8','-ar',48000,'-c:a','aac','-b:a','160k','-movflags','+faststart','PawRelay.mp4')
print('DURATION',t)
