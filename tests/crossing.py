from playwright.sync_api import sync_playwright
import sys
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
W,H=map(int,sys.argv[1:3])
p=b.new_page(viewport=dict(width=W,height=H),has_touch=True,is_mobile=True)
p.on('pageerror',lambda e: print('ERROR',e))
p.on('console',lambda m:print(m.text[:180]) if m.type=='error' else None)
from pathlib import Path
import base64
src=Path('greenwood/silhouette.mjs').read_text().replace('requestAnimationFrame(loop);','').replace('paint();','if(show)paint();').replace('let last=performance.now();','let show=true;let last=performance.now();').replace('let last=performance.now();',"""let last=performance.now(),hits=[];
 canvas.addEventListener('crossing-hit',e=>hits.push(e.detail.key));
 window.tick=(count,record)=>{
 for(let j=0;j<count&&canvas.isConnected;j++){show=record||j===count-1;loop(last+1000/30);}
 const target=enemies.find(e=>e.hp);
 return [Math.round(clock*10)/10,Math.round(h.x),Math.round(target?.x-h.x)||0,target?.role,Math.ceil(target?.hp||0),player.hp,found,ending,hits.splice(0),record?canvas.toDataURL('image/jpeg',.92).split(',')[1]:'',axis,held,action?.k]
 };""")
p.route('**/silhouette.mjs',lambda r:r.fulfill(body=src,content_type='text/javascript'))
p.goto('http://127.0.0.1:8111/')
p.wait_for_timeout(1100)
p.get_by_text('Открыть',exact=True).last.click(timeout=4000)
p.locator('#win').click(timeout=4000)
p.frame_locator('#campaign-frame').locator('#old-crossing').wait_for(timeout=45000)
f=p.frame_locator('#campaign-frame').locator('body')
frame=p.frames[-1]
box=frame.locator('canvas#old-crossing').bounding_box()
S=box['height']/400
cdp=p.context.new_cdp_session(p)
def point(i,x,y):return dict(x=box['x']+x*S,y=box['y']+y*S,id=i)
def touch(t,pts):cdp.send('Input.dispatchTouchEvent',dict(type='touch'+t,touchPoints=pts))
lastmove=None
def move(x,y):
 global lastmove
 if lastmove!=(x,y): touch('Move',[point(1,x,y)])
 lastmove=x,y
def attack():touch('Start',[point(2,box['width']/S-89,320)])
touch('Start',[point(1,139,316)])
def tick(n,rec=False):return frame.evaluate('a=>tick(...a)',[n,rec])
state=tick(1)
record='video' in sys.argv
count=0
hits=[]
fighting=False;lastmove=None
for i in range(1600):
 t,x,d,role,hp,life,found,end,new,jpeg,axis,held,a=state
 hits+=new
 if jpeg:
  Path('/tmp/frames').mkdir(exist_ok=True)
  Path('/tmp/frames/%04d.jpg'%count).write_bytes(base64.b64decode(jpeg));count+=1
 if i%50==0 or new:print(state[:9],axis,held,a)
 if end:break
 if not found and abs(x-1660)<25:move(90,360)
 elif abs(d)<89:
  if not fighting:
   move(107 if d>0 else 73,272)
   attack(); fighting=True
  elif len(hits)>=3 and len(hits)<5:move(90,360)
  elif abs(d)<65:move(90,316)
  else:move(108 if d>0 else 72,316)
 else:
  if fighting:
   touch('End',[]);touch('Start',[point(1,139 if d>0 else 41,316)])
   fighting=False;lastmove=None
  else:move(139 if d>0 else 41,316)
 state=tick(1 if record and count<310 else 7,record and count<310)
print('END',state[:9],set(hits))
tick(52)
p.wait_for_timeout(2400)
print(p.evaluate("JSON.parse(localStorage.noctaris_silhouette_v1).completed"))
frame.get_by_text('Вернуться на карту',exact=True).last.click(timeout=4000)
p.wait_for_timeout(1200)
p.reload()
p.wait_for_timeout(1200)
result=p.evaluate("()=>{let {completed,player}=JSON.parse(localStorage.noctaris_silhouette_v1);return [completed,player.level,player.gold,player.class]}")
print('SAVED',result)
assert found and life>0 and end and {'light','second','third','lift','reverse','air','slam'}<=set(hits)
assert 2 in result[0] and result[1]>=3 and result[3]=='rogue'
b.close()
pw.stop()
