# The walls of the minaret, drawn as maps: how far each point stands out, its colour, what is glazed and what is a window.
import numpy as np, cv2
rng=np.random.default_rng(7)
def noise(h,w,s):
    o=np.zeros((h,w),np.float32); a=1.
    for k in range(6):
        n=rng.random((max(2,int(h/s)+2),max(2,int(w/s)+2))).astype(np.float32); o+=a*(cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)-.5); a*=.55; s=max(1.5,s/2.1)
    return o
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def arch(X,Y,cx,y0,w,h,lobes=0,amp=.0):
    """Distance to a horseshoe arch standing on y0: below zero is inside."""
    r=w/2; cy=y0+h-r*1.02; dx=X-cx; dy=Y-cy; R=np.hypot(dx,dy)
    th=np.arctan2(dy,dx); rr=r*1.06*(1-(amp*np.abs(np.cos(lobes*th)) if lobes else 0)); rr=rr*(1+.10*np.exp(-((th-np.pi/2)/.34)**2))
    c=R-rr; b=np.maximum(np.abs(dx)-r*.93,np.maximum(y0-Y,Y-cy)); return np.minimum(c,b)
def box(X,Y,cx,y0,w,h): return np.maximum(np.abs(X-cx)-w/2,np.maximum(y0-Y,Y-y0-h))
def sebka(X,Y,px,py,t):
    d=np.full(X.shape,9.,np.float32); f=Y/py
    tri=np.abs(((f)%1)*2-1); g=tri+.10*np.sin(tri*np.pi*4)
    for s in(-1,1):
        u=(X/px-s*g*.5); d=np.minimum(d,np.abs(((u+.5)%1)-.5)*px*.74)
        u=(X/px-s*g*.5+.5); 
    return d
def star(x,y,r):
    a=np.maximum(np.abs(x),np.abs(y)); b=(np.abs(x)+np.abs(y))*.7071; return np.minimum(a,b)-r
def wall(W,H,P,plan,stone=(.60,.415,.275),plas=(.72,.575,.42),cut=1.):
    w,h=int(W*P),int(H*P); X,Y=np.meshgrid((np.arange(w)+.5)/P-W/2,(np.arange(h)+.5)/P); X=X.astype(np.float32); Y=Y.astype(np.float32)
    hh=np.zeros((h,w),np.float32); col=np.zeros((h,w,3),np.float32); gl=np.zeros((h,w),np.float32); win=np.zeros((h,w),np.float32)
    # Courses of cut stone, none like its neighbour.
    ch=.30; row=np.floor(Y/ch).astype(int); tone=np.zeros((h,w),np.float32); seam=np.full((h,w),9.,np.float32)
    for r in range(row.max()+1):
        m=slice(int(r*ch*P),min(h,int((r+1)*ch*P)+1)); x=-W/2-rng.random()*.5; e=[x]
        while x<W/2: x+=.38+rng.random()*.5; e.append(x)
        e=np.array(e); ix=np.searchsorted(e,X[m])-1; ix=np.clip(ix,0,len(e)-2); ton=rng.normal(0,1,len(e)); tone[m]=ton[ix]; seam[m]=np.minimum(np.minimum(X[m]-e[ix],e[ix+1]-X[m]),np.minimum(Y[m]-r*ch,(r+1)*ch-Y[m]))
    n1=noise(h,w,2.2*P); n2=noise(h,w,.3*P); n3=noise(h,w,.05*P)
    base=np.array(stone,np.float32); tone=tone*cut; col[:]=base*(1+.10*tone[...,None]+.20*n1[...,None]+.16*n2[...,None])
    col[...,0]*=1+.03*tone; col[...,2]*=1-.05*tone
    joint=(1-sm(seam,.004,.018))*cut; hh-=joint*.016; hh+=(n2*.012+n3*.010)+tone*.0025; col*=(1-.30*joint)[...,None]
    plaster=np.array(plas,np.float32)*(1+.12*n1[...,None]+.10*n2[...,None]); 
    def put(m,c): col[:]=col*(1-m[...,None])+c*m[...,None]
    for k in plan:
        t=k[0]
        if t=='sebka':
            _,y0,hw,px,py=k; ww=W*.74; b=box(X,Y,0,y0,ww,hw); put(1-sm(b,-.02,.0),plaster*.66)
            fr=1-sm(np.abs(b+.0)-.07,0,.02); hh[:]=np.where(b<0,-.16+n3*.01,hh); put(fr,plaster); hh[:]=np.maximum(hh,fr*.07-.0*(1-fr))
            s=sebka(X,Y-y0,px,py,0); rib=(1-sm(s,.05,.075))*(b<-.07); rib2=(1-sm(np.abs(s-.125),.014,.028))*(b<-.07)
            hh[:]=np.where(b<-.05,np.maximum(hh,-.16+.17*rib+.09*rib2),hh); put(rib*(b<0),plaster*1.12)
        elif t=='arch':
            _,cx,y0,ww,ha,lob=k
            o=arch(X,Y,cx,y0,ww,ha,lob,.13 if lob else 0); al=box(X,Y,cx,y0-.0,ww*1.34,ha*1.13); fr=1-sm(np.abs(al)-.06,0,.02)
            inn=al<-.06; hh[:]=np.where(inn,-.05+n3*.008,hh); put(inn.astype(np.float32),plaster); hh[:]=np.maximum(hh,fr*.08); put(fr,plaster*1.05)
            rim=1-sm(np.abs(o)-.055,0,.02); hh[:]=np.where(o<0,-.24+n3*.01,hh); put((o<0).astype(np.float32),plaster*.9); hh[:]=np.maximum(hh,rim*.06*(al<0)); 
            # The corners over the arch are glazed.
            sp=(inn)&(o>.09)&(Y>y0+ha*.55); q=.16; i=np.floor(X/q); j=np.floor(Y/q); s=star(X-(i+.5)*q,Y-(j+.5)*q,q*.30); g=np.where((s<0)[...,None],np.array([.80,.78,.70]),np.array([.02,.19,.15])).astype(np.float32)
            put(sp.astype(np.float32),g*(1+.5*n3[...,None])); gl[sp]=1
            w2=arch(X,Y,cx,y0+.02,ww*.46,ha*.66); hh[:]=np.where(w2<0,-.62,hh); put((w2<0).astype(np.float32),np.array([.03,.022,.016],np.float32)); win[w2<-.01]=1
            r2=1-sm(np.abs(w2)-.03,0,.015); hh[:]=np.maximum(hh,np.where(o<0,-.24+.08*r2,-9))
            bars=((np.abs(((X-cx)/.16)%1-.5)>.40)|(np.abs((Y/.16)%1-.5)>.40))&(w2<0); hh[bars]=-.40; win[bars]=0; col[bars]=(.10,.06,.035)
        elif t=='zellige':
            _,y0,hw=k; b=box(X,Y,0,y0,W*1.1,hw); m=b<0; n=max(1,round(hw/.72)); q=hw/n; off=(W/2)%q
            i=np.floor((X+W/2-off/2)/q); j=np.floor((Y-y0)/q); x=X+W/2-off/2-(i+.5)*q; y=Y-y0-(j+.5)*q
            s=star(x,y,q*.33); s2=star(x,y,q*.24); s3=star(x,y,q*.10); kx=np.minimum(np.abs(np.abs(x)-q/2)+np.abs(np.abs(y)-q/2),9)-q*.20
            c=np.full((h,w,3),(.78,.76,.68),np.float32); c[s<0]=(.012,.22,.17); c[s2<0]=(.80,.78,.70); c[s3<0]=(.50,.26,.03); c[kx<0]=(.02,.07,.30); g=np.minimum.reduce([np.abs(s),np.abs(s2),np.abs(s3),np.abs(kx)])
            gro=1-sm(g,.004,.012); c=c*(1+.22*n3[...,None]+.12*n2[...,None])*(1-.45*gro[...,None]); col[m]=c[m]; gl[m]=1-gro[m]*.8; hh[m]=(-.03-.006*gro+n3*.002)[m]
        elif t=='tiles':
            # A panel under a net of green: the whole field is glazed.
            _,y0,hw,ww=k; b=box(X,Y,0,y0,ww,hw); fr=1-sm(np.abs(b)-.07,0,.02); m=b<-.06; q=.46
            x=X/q; y=(Y-y0)/q; i=np.floor(x+.5); j=np.floor(y+.5); u=(x-i)*q; v=(y-j)*q; s=star(u,v,q*.36); s2=star(u,v,q*.27); s3=star(u,v,q*.12); kx=np.abs(np.abs(u)-q/2)+np.abs(np.abs(v)-q/2)-q*.17
            c=np.full((h,w,3),(.015,.20,.15),np.float32); c[s<0]=(.78,.76,.68); c[s2<0]=(.02,.26,.19); c[s3<0]=(.78,.76,.68); c[kx<0]=(.55,.30,.04); g=np.minimum.reduce([np.abs(s),np.abs(s2),np.abs(s3),np.abs(kx)]); gro=1-sm(g,.003,.010); c=c*(1+.25*n3[...,None]+.16*n2[...,None])*(1-.45*gro[...,None])
            col[m]=c[m]; gl[m]=1-gro[m]*.8; hh[m]=(-.08-.005*gro+n3*.002)[m]; put(fr,plaster); hh[:]=np.maximum(hh,fr*.08-9*(1-fr))
        elif t=='mould':
            _,y0,hw,out=k; b=(Y-y0)/hw; m=(b>0)&(b<1); pr=np.sqrt(np.clip(1-(2*b-1)**2,0,1))*out; hh[m]=pr[m]; col[m]=(plaster*1.04)[m]
    # Rain and years: darker under what stands out, paler above.
    bl=cv2.GaussianBlur(hh,(0,0),.10*P); occ=np.clip((bl-hh)*5,0,1); col*=(1-.38*occ*(1-gl))[...,None]
    streak=cv2.resize(noise(8,w,.25*P),(w,h),interpolation=cv2.INTER_LINEAR); col*=(1+.16*np.clip(streak,-1,.6)*(1-gl))[...,None]
    e=np.minimum(X+W/2,W/2-X); hh*=sm(e,0,.05)
    return hh,np.clip(col,0,1),gl,win
