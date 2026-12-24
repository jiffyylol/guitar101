"""Builds fifteen test songs (nine full band, six guitar and voice) with known chords, plus a rough "recorded through a room mic" copy of each.
Needs: pip install mido, plus fluidsynth, ffmpeg and the FluidR3 GM soundfont (apt install fluidsynth ffmpeg fluid-soundfont-gm).
Then run: node test/score.js"""
import os
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "songs"), exist_ok=True)
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "songs"))
import mido,random,subprocess,json,re
R=dict(zip("C C# D D# E F F# G G# A A# B".split(),range(12)))
Q={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'sus4':[0,5,7],'sus2':[0,2,7],'add9':[0,4,7,14]}
songs=[ # name,bpm,meter,key(major pc),bars,strum slots,drums,guitar prog,lead prog, then optionally: slots per beat, 1 for guitar and voice only
('pop',118,4,7,"G D Em C G D C C Em C G D Em C D D",[0,2,3,5,6,7],1,25,53),
('ballad',72,4,0,"C G/ Am F C G F F Am Em F C Dm G C C",[0,2,4,6],1,0,52),
('rock',138,4,9,"A A D E A A D E F#m D A E F#m D E E",[0,1,2,3,4,5,6,7],1,29,30),
('waltz',96,3,2,"D D G A D Bm G A D D G A G A D D",[0,2,4],0,24,73),
('soul',92,4,5,"Fmaj7 Am7 Dm7 C7 Bb Am7 Gm7 C7",[0,3,4,7],1,4,66),
('flat',104,4,3,"Eb Bb Cm Ab Eb Bb Ab Bb",[0,3,6],1,1,54),
('minor',84,4,0,"Am F C G Am F E7 E7",[0,2,3,5,6,7],1,25,41),
('two',110,4,4,"E B C#m A E,B A,B E E",[0,2,3,5,7],1,27,53),
('folk',128,4,7,"G C G D G C D,C G",[0,2,3,4,6,7],0,25,22),
# guitar and voice only, some with sixteenth-note strumming
('quiet',73,4,11,"Badd9 G#sus2 Badd9 G#sus2 E F# G#sus2 G#sus2 E F# G#sus2 G#sus2",[0,2,4,6,7,8,9,10,12,14,15],0,25,53,4,1),
('camp',100,4,7,"G D Em C G D C C",[0,2,3,5,6,7],0,25,53,2,1),
('porch',80,4,0,"C G Am F C G F F",[0,4,6,7,9,10,12,14],0,24,53,4,1),
('lull',66,4,2,"D A Bm G D A G G",[0,2,4,6],0,24,53,2,1),
('drive',144,4,9,"A D E A F#m D E E",[0,2,3,4,6,7],0,25,53,2,1),
('wander',88,3,7,"G C G D Em C D G",[0,2,3,4,5],0,25,53,2,1),
]
random.seed(4);truth={}
fl={'Bb':'A#','Eb':'D#','Ab':'G#','Db':'C#','Gb':'F#'}
for name,bpm,m,key,bars,slots,drums,gp,lp,*more in songs:
  sub,solo=(more+[2,0][len(more):])[:2]; step=480//sub
  mid=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();mid.tracks.append(tr)
  tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
  ev=[]
  for ch,p in ((0,gp),(1,33),(2,lp),(3,48)): ev.append((0,mido.Message('program_change',channel=ch,program=p)))
  def note(ch,n,t,d,v):
    j=random.randint(-8,8); t=max(0,int(t+j)); ev.append((t,mido.Message('note_on',channel=ch,note=n,velocity=max(1,min(127,v+random.randint(-10,10)))))); ev.append((int(t+d),mido.Message('note_off',channel=ch,note=n)))
  B=bars.replace('/','').split()*3; scale=[(key+i)%12 for i in (0,2,4,5,7,9,11)]
  tl=[];t0=480
  for bi,b in enumerate(B):
    cs=b.split(',');n=len(cs)
    for ci,c in enumerate(cs):
      g=re.match(r'([A-G][#b]?)(.*)',c);r=R[fl.get(g[1],g[1])];q=g[2]
      st=t0+bi*m*480+ci*m*480//n;L=m*480//n
      tl.append([st/480*60/bpm,(st+L)/480*60/bpm,r,q])
      lo=40+(r-4)%12
      for s in slots:
        if s*step>=L: continue
        vo=[p for p in range(lo,lo+25) if (p-r)%12 in Q[q]][:6]
        if s%2: vo=vo[-4:]
        for i,p in enumerate(vo): note(0,p,st+s*step+i*8,220,85 if s%2==0 else 65)
      base=28+(r-4)%12
      for k in range(0 if solo else L//480): note(1,base if k%2==0 or random.random()<.5 else base+7,st+k*480,440,95)
      for p in ([] if solo else Q[q]): note(3,60+(r+p)%12,st,L-20,45)
    if bi%8>1:
      k=0
      while k<m*2:
        d=random.choice([1,1,2,3]);c0=random.random()
        if c0<.8: note(2,random.choice([x for x in range(62,82) if x%12 in scale]),t0+bi*m*480+k*240,d*230,88)
        k+=d
    if drums:
      for k in range(8): note(9,42,t0+bi*m*480+k*240,60,60)
      for k in (0,4,5): note(9,36,t0+bi*m*480+k*240,60,105)
      for k in (2,6): note(9,38,t0+bi*m*480+k*240,60,100)
  ev.sort(key=lambda e:e[0]);last=0
  for t,msg in ev: msg.time=t-last;last=t;tr.append(msg)
  mid.save(name+'.mid')
  subprocess.run(['fluidsynth','-ni','-g','0.6','-r','44100','-F',name+'_.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',name+'.mid'],capture_output=True)
  subprocess.run(['ffmpeg','-y','-v','error','-i',name+'_.wav','-ac','1','-ar','22050','-f','f32le',name+'.raw'])
  # phone speaker into a laptop mic in a room
  subprocess.run(['ffmpeg','-y','-v','error','-i',name+'_.wav','-f','lavfi','-i','anoisesrc=a=0.012:c=pink:r=44100','-filter_complex','[0]pan=mono|c0=.5*c0+.5*c1,highpass=f=220,lowpass=f=7000,aecho=0.8:0.6:23|41|67:0.35|0.25|0.18,volume=0.5[a];[a][1]amix=inputs=2:duration=first:normalize=0','-ar','22050','-ac','1','-f','f32le',name+'.mic.raw'])
  truth[name]=dict(tl=tl,bpm=bpm,meter=m,key=key,slots=slots,sub=sub)
json.dump(truth,open('truth.json','w'))
