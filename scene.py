import bpy, math, sys, os, numpy as np, random, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import maps
STYLE,LIGHT,SHAPE,Q,OUT=sys.argv[-5:]; Q=float(Q); random.seed(4); T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def img(n,a,srgb=False):
    h,w=a.shape[:2]; a=a if a.ndim==3 else np.repeat(a[...,None],3,2); i=bpy.data.images.new(n,w,h,float_buffer=True,is_data=not srgb); i.colorspace_settings.name='Non-Color'
    i.pixels.foreach_set(np.dstack([a,np.ones((h,w))]).astype(np.float32).ravel()); i.update(); i.pack(); return i
def mat(n): m=bpy.data.materials.new(n); m.use_nodes=True; return m,m.node_tree,m.node_tree.nodes['Principled BSDF']
NIGHT=LIGHT in('night','dusk','dawn')
def wallmat(n,hh,col,gl,win):
    m,t,b=mat(n); uv=t.nodes.new('ShaderNodeUVMap')
    def tex(k,a): x=t.nodes.new('ShaderNodeTexImage'); x.image=img(n+k,a); x.extension='EXTEND'; t.links.new(uv.outputs[0],x.inputs[0]); return x
    t.links.new(tex('c',col).outputs[0],b.inputs['Base Color']); t.links.new(tex('r',.88-.66*gl).outputs[0],b.inputs['Roughness'])
    bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=1; t.links.new(tex('h',hh).outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Emission Color'].default_value=(1,.50,.16,1); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value={'night':5,'dusk':3.2,'dawn':2.2}.get(LIGHT,0); t.links.new(tex('w',win).outputs[0],mu.inputs[0]); t.links.new(mu.outputs[0],b.inputs['Emission Strength']); return m
def tower(W,H,z,plan,P,step,name):
    hh,col,gl,win=maps.wall(W,H,P,plan,*ST['wall']); m=wallmat(name,hh,col,gl,win); nx,nz=int(W/step)+1,int(H/step)+1
    import cv2; d=cv2.resize(cv2.GaussianBlur(hh,(0,0),step*P*.35),(nx,nz),interpolation=cv2.INTER_AREA); x=np.linspace(-W/2,W/2,nx); zz=np.linspace(0,H,nz); X,Z=np.meshgrid(x,zz); d[:,0]=d[:,-1]=0
    i=(np.arange(nz-1)[:,None]*nx+np.arange(nx-1)).ravel(); F=np.stack([i,i+1,i+nx+1,i+nx],1); V=np.stack([X.ravel(),-W/2-d.ravel(),Z.ravel()+z],1); U=np.stack([(X/W+.5).ravel(),(Z/H).ravel()],1)
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*4); me.polygons.foreach_set('loop_total',np.full(len(F),4)); me.update(calc_edges=True)
    u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',U[F.ravel()].ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.materials.append(m)
    for k in range(4): o=bpy.data.objects.new(f'{name}{k}',me); o.rotation_euler[2]=k*math.pi/2; C.objects.link(o)
    cube((0,0,z+H/2),(W-1.4,W-1.4,H-.02),DARK); cube((0,0,z+H-.06),(W-.02,W-.02,.1),PLAS)
BOX={}
def cube(p,s,m,bev=0,rz=0):
    # Built straight from data: going through operators gets slower with every box.
    k=(tuple(round(v,2) for v in s),m.name); me=BOX.get(k)
    if not me:
        x,y,z=[v/2 for v in k[0]]
        me=bpy.data.meshes.new('box'); me.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); me.materials.append(m); BOX[k]=me
    o=bpy.data.objects.new('box',me); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler[2]=rz
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def rough(n,c,r=.9,b=.25,sc=6,var=.35):
    m,t,p=mat(n); tc=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=sc*.12; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.62; t.links.new(tc.outputs['Object'],no.inputs['Vector'])
    ra=t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.3; ra.color_ramp.elements[1].position=.7; ra.color_ramp.elements[0].color=(*[x*(1-var) for x in c],1); ra.color_ramp.elements[1].color=(*[min(1,x*(1+var*.5)) for x in c],1); t.links.new(no.outputs[0],ra.inputs[0]); t.links.new(ra.outputs[0],p.inputs['Base Color'])
    n2=t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=sc; n2.inputs['Detail'].default_value=8; t.links.new(tc.outputs['Object'],n2.inputs['Vector']); bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=b; bp.inputs['Distance'].default_value=.05; t.links.new(n2.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],p.inputs['Normal']); p.inputs['Roughness'].default_value=r; return m
ar=lambda y:[('arch',0,y,2.3,4.0,7)]
STY={'red':dict(wall=((.60,.415,.275),(.72,.575,.42),1.),plas=(.66,.50,.345),dome=1,
 a=[('arch',0,3,2.3,4.0,7),('mould',8.2,.22,.10),('arch',-1.35,9.2,1.7,3.3,5),('arch',1.35,9.2,1.7,3.3,5),('mould',13.5,.22,.10),('sebka',14.5,7.6,.82,1.27),('mould',22.9,.2,.12),('zellige',23.2,2.16),('mould',25.45,.24,.16),('mould',26.55,.40,.24)],
 b=[('arch',0,.9,1.55,3.5,7),('mould',4.95,.14,.08),('zellige',5.15,1.2),('mould',6.40,.16,.10),('mould',7.08,.30,.18)]),
'white':dict(wall=((.80,.765,.69),(.83,.80,.73),.12),plas=(.82,.785,.71),dome=0,
 a=[('arch',0,3,2.3,4.0,7),('mould',9.2,.2,.10),('zellige',9.5,.72),('mould',10.3,.2,.10),('arch',-1.35,11.2,1.8,3.6,7),('arch',1.35,11.2,1.8,3.6,7),('mould',16.,.2,.10),('sebka',16.9,5.9,.98,1.48),('mould',23.5,.2,.12),('zellige',23.8,1.44),('mould',25.4,.24,.16),('mould',26.55,.40,.24)],
 b=[('arch',0,.9,1.55,3.5,7),('mould',4.95,.14,.08),('zellige',5.15,1.2),('mould',6.40,.16,.10),('mould',7.08,.30,.18)]),
'green':dict(wall=((.70,.60,.46),(.78,.70,.56),.8),plas=(.76,.68,.54),dome=0,
 a=[('tiles',3,8,5.0),('mould',12.1,.22,.12),('arch',0,13.0,2.5,4.3,7),('mould',18.5,.22,.12),('tiles',19.3,5.1,5.3),('mould',25.1,.24,.16),('mould',26.55,.40,.24)],
 b=[('arch',0,.9,1.55,3.5,7),('mould',4.95,.14,.08),('zellige',5.15,1.2),('mould',6.40,.16,.10),('mould',7.08,.30,.18)])}
ST=STY[STYLE]
DARK=rough('dark',(.02,.015,.01)); PLAS=rough('plaster',ST['plas'],b=.5,sc=9)
W1,H1=6.6,27.
tower(W1,H1,0,ST['a'],int(150*min(1,Q*1.2)),.02/min(1,Q*1.1),'shaft')
def merlons(W,z,n,s,th):
    for k in range(4):
        for i in range(n):
            x=-W/2+(i+.5)*W/n
            for l,(a,hh) in enumerate([(1,.34),(.66,.30),(.33,.30)]):
                zz=z+s*(sum([.34,.30,.30][:l])+hh/2); c,sn=math.cos(k*math.pi/2),math.sin(k*math.pi/2); px,py=x,-W/2+th/2; cube((px*c-py*sn,px*sn+py*c,zz),(W/n*.84*a,th,s*hh*1.01),PLAS,.02,k*math.pi/2)
merlons(W1+.3,H1,7,1.15,.42)
W2,H2=3.5,7.4; z2=H1-.05
tower(W2,H2,z2,ST['b'],int(190*min(1,Q*1.2)),.016/min(1,Q*1.1),'lantern')
merlons(W2+.24,z2+H2,5,.82,.28)
# The dome, with its ribs, and the three balls.
z3=z2+H2
if ST['dome']:
    nu,nv=192,64; V=[];F=[]
    for j in range(nv+1):
        a=j/nv*math.pi/2; r=1.34*math.cos(a)**.92; zz=1.75*math.sin(a)
        for i in range(nu): th=i/nu*2*math.pi; q=r*(1+.055*abs(math.cos(8*th))**.7-.03); V.append((q*math.cos(th),q*math.sin(th),z3+.25+zz))
    for j in range(nv):
        for i in range(nu): F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
    me=bpy.data.meshes.new('dome'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.materials.append(PLAS); C.objects.link(bpy.data.objects.new('dome',me)); cube((0,0,z3+.12),(2.9,2.9,.3),PLAS,.03)
else:
    # A roof of green tiles, in four slopes of rows.
    TI,_,tb=mat('tiles'); tb.inputs['Base Color'].default_value=(.012,.17,.10,1); tb.inputs['Roughness'].default_value=.22
    cube((0,0,z3+.12),(3.1,3.1,.3),PLAS,.03); V=[];F=[]; hw=1.5; hr=2.0; n=14; m=9
    for k in range(4):
        co,si=math.cos(k*math.pi/2),math.sin(k*math.pi/2); nu,nv=n*8,m*6; b0=len(V)
        for jj in range(nv+1):
            f=jj/nv; lift=.05*(1-(f*m)%1)
            for ii in range(nu+1):
                u=ii/nu*2-1; wv=abs(math.sin((u+1)*n*math.pi/2))*.075; px,py=u*hw*(1-f),-hw*(1-f)-(wv+lift)*.8*(1-.6*f); V.append((px*co-py*si,px*si+py*co,z3+.28+f*hr+(wv+lift)*.6*(1-.6*f)))
        F+=[(b0+a*(nu+1)+c_,b0+a*(nu+1)+c_+1,b0+(a+1)*(nu+1)+c_+1,b0+(a+1)*(nu+1)+c_) for a in range(nv) for c_ in range(nu)]
    me=bpy.data.meshes.new('roof'); me.from_pydata(V,[],F); me.materials.append(TI); C.objects.link(bpy.data.objects.new('roof',me))
GOLD,_,g=mat('gold'); g.inputs['Base Color'].default_value=(.83,.52,.16,1); g.inputs['Metallic'].default_value=1; g.inputs['Roughness'].default_value=.24
zt=z3+2.0
bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=3.6,location=(0,0,zt+1.6)); bpy.context.object.data.materials.append(GOLD)
for zz,r in((.42,.46),(1.32,.36),(2.05,.27),(2.62,.18)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(0,0,zt+zz),segments=64,ring_count=32); o=bpy.context.object; o.scale[2]=.94; bpy.ops.object.shade_smooth(); o.data.materials.append(GOLD)
bpy.ops.mesh.primitive_cone_add(radius1=.07,radius2=0,depth=.5,location=(0,0,zt+3.5)); bpy.context.object.data.materials.append(GOLD)
# The roofs of the old town round it.
AZ=math.radians(28); D=78.; cam=(D*math.sin(AZ),-D*math.cos(AZ),7.)
M=[rough(f'h{i}',c,b=.5,sc=3) for i,c in enumerate([(.62,.43,.30),(.68,.52,.38),(.55,.36,.25),(.72,.60,.47)])]; R=random.Random(11)
GLOW,gt,gb=mat('glow'); gb.inputs['Base Color'].default_value=(.05,.035,.025,1); gb.inputs['Emission Color'].default_value=(1,.50,.18,1); gb.inputs['Emission Strength'].default_value={'night':3.2,'dusk':2.2,'dawn':.8}.get(LIGHT,0)
GREEN=rough('shutter',(.05,.16,.12)); WOOD=rough('wood',(.16,.09,.05)); done=[]
for i in range(900):
    a=AZ+math.radians(R.uniform(-50,50)); d=R.uniform(-70,40); w=R.uniform(4.,8.); l=R.uniform(4.,8.); dist=D-d; x=cam[0]-dist*math.sin(a); y=cam[1]+dist*math.cos(a)
    if math.hypot(x,y)<8.5 or dist<46 or any(abs(x-p)<(w+q)/2*.86 and abs(y-r)<(l+t_)/2*.86 for p,r,q,t_ in done): continue
    done.append((x,y,w,l)); h=R.uniform(3.2,6.6)+(2.2 if R.random()<.10 else 0)
    if d>-40 and dist<78: h=min(h,5.6)
    m=R.choice(M); cube((x,y,h/2),(w,l,h),m,.05)
    for sx,sy,ww,ll in((0,-l/2+.12,w,.24),(0,l/2-.12,w,.24),(-w/2+.12,0,.24,l),(w/2-.12,0,.24,l)): cube((x+sx,y+sy,h+.35),(ww,ll,.75),m,.04)
    if R.random()<.5: cube((x+R.uniform(-1,1),y+R.uniform(-1,1),h+.9),(R.uniform(1.6,2.6),R.uniform(1.6,2.6),1.9),R.choice(M),.05)
    for lev in range(1,int(h//2.6)+1):
        z=h-1.5-(lev-1)*2.7
        for q in range(-1,2):
            if R.random()<.62:
                lit=GLOW if R.random()<.45 else R.choice([GREEN,WOOD,DARK]); cube((x+q*w*.29,y-l/2-.005,z),(.62,.10,1.05),lit); cube((x+q*w*.29,y-l/2-.06,z-.6),(.85,.16,.1),PLAS)
            if R.random()<.62:
                lit=GLOW if R.random()<.45 else R.choice([GREEN,WOOD,DARK]); cube((x+w/2+.005,y+q*l*.29,z),(.10,.62,1.05),lit); cube((x+w/2+.06,y+q*l*.29,z-.6),(.16,.85,.1),PLAS)
LEAF,_,lb=mat('leaf'); lb.inputs['Base Color'].default_value=(.055,.115,.030,1); lb.inputs['Roughness'].default_value=.55; BARK=rough('bark',(.20,.13,.08),b=.9,sc=9)
def palm(x,y,h,seed):
    q=random.Random(seed); V=[];F=[]
    lean=q.uniform(-.5,.5)
    for j in range(13):
        f=j/12; rr=.24-.07*f+(.035 if j%2 else 0)
        for i in range(10): th=i/10*2*math.pi; V.append((x+lean*f*f+rr*math.cos(th),y+rr*math.sin(th),h*f))
    for j in range(12):
        for i in range(10): F.append((j*10+i,j*10+(i+1)%10,(j+1)*10+(i+1)%10,(j+1)*10+i))
    me=bpy.data.meshes.new('trunk'); me.from_pydata(V,[],F); me.materials.append(BARK); C.objects.link(bpy.data.objects.new('trunk',me))
    V=[];F=[]; tx,ty=x+lean,y
    for n in range(54):
        th=q.uniform(0,2*math.pi); up_=q.uniform(-.35,1.15); ln=q.uniform(2.1,2.9); cx,cy=math.cos(th),math.sin(th); P=[]
        for j in range(15):
            f=j/14; e=up_-f*1.75; px=(P[-1][0] if P else .1)+ln/14*math.cos(e); pz=(P[-1][1] if P else 0)+ln/14*math.sin(e); P.append((px,pz))
        for j in range(1,15):
            f=j/14; wl=.52*math.sin(math.pi*min(1,f*.86+.10))+.05; px,pz=P[j]; qx,qz=P[j-1]
            for side in(-1,1):
                for t0 in(0,.33,.66):
                    bx=qx+(px-qx)*t0; bz=qz+(pz-qz)*t0; b0=len(V); a1=.55*wl; tipx=bx+a1; ox,oy=-cy*side,cx*side
                    V+= [(tx+cx*bx,ty+cy*bx,h+bz),(tx+cx*(bx+.075),ty+cy*(bx+.075),h+bz+.01),(tx+cx*tipx+ox*wl,ty+cy*tipx+oy*wl,h+bz-.16*wl-.05)]; F.append((b0,b0+1,b0+2))
    me=bpy.data.meshes.new('fronds'); me.from_pydata(V,[],F); me.materials.append(LEAF); C.objects.link(bpy.data.objects.new('fronds',me))
# Where they are seen: to the side of the tower, behind the first roofs. (across, depth, height)
for n,(ac,dp,hh_) in enumerate([(-7.6,-9,9.4),(-9.4,-5,8.0),(8.6,-6,8.8),(10.2,4,10.2),(19,2,9.2),(21.5,-4,8.2),(31,6,10.),(-16,8,9.),(41,0,9.4),(43.5,7,8.4)]):
    dx,dy=-math.sin(AZ),math.cos(AZ); ex,ey=math.cos(AZ),math.sin(AZ); palm(ex*ac+dx*dp,ey*ac+dy*dp,hh_,50+n)
bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(rough('soil',(.42,.30,.21)))
# ---- light
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; N=t.nodes; L=t.links; bg=N['Background']
def val(op,a,b=None,c=None):
    n=N.new('ShaderNodeMath'); n.operation=op
    for i,x in enumerate((a,b,c)):
        if x is None: continue
        if isinstance(x,(int,float)): n.inputs[i].default_value=x
        else: L.new(x,n.inputs[i])
    return n.outputs[0]
CFG={'noon':(44,-52,.066,.12,(1.0,1.0,1.02),13.,.43),'gold':(11,-62,.062,.45,(1.,.76,.52),11.,.43),'dusk':(1.5,64,.26,.35,(1.,.42,.33),3.0,.44),'dawn':(2.4,112,.24,.3,(1.,.60,.56),2.8,.44),'night':(None,0,1,0,(.05,.06,.10),.5,.42)}[LIGHT]
el,az,strg,expo,cc,cs,cov=CFG
tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sx.inputs[0]); up=val('ADD',val('MAXIMUM',sx.outputs[2],0.),.10)
cv=N.new('ShaderNodeCombineXYZ'); L.new(val('DIVIDE',sx.outputs[0],up),cv.inputs[0]); L.new(val('MULTIPLY',val('DIVIDE',sx.outputs[1],up),1.7),cv.inputs[1]); cv.inputs[2].default_value={'noon':3.1,'gold':5.4,'dusk':8.2,'dawn':1.7,'night':2.6}[LIGHT]
cn=N.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value=.95; cn.inputs['Detail'].default_value=12; cn.inputs['Roughness'].default_value=.60; cn.inputs['Distortion'].default_value=.55; L.new(cv.outputs[0],cn.inputs['Vector'])
mr=N.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; L.new(cn.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=cov+.06; mr.inputs[2].default_value=cov+.36; mr.inputs[4].default_value=.80
mx=N.new('ShaderNodeMixRGB'); L.new(mr.outputs[0],mx.inputs[0]); mx.inputs[2].default_value=(*[c*cs for c in cc],1)
if el is not None:
    sk=N.new('ShaderNodeTexSky'); sk.sky_type='NISHITA'; sk.sun_elevation=math.radians(el); sk.sun_rotation=math.radians(180)-AZ-math.radians(az); sk.sun_size=math.radians(.9); sk.sun_intensity=.5 if LIGHT=='noon' else 1.; sk.air_density=1.1; sk.dust_density=1.4 if LIGHT!='noon' else .5; sk.ozone_density=2.2 if LIGHT in('dusk','dawn') else 1.2; L.new(sk.outputs[0],mx.inputs[1])
else:
    ra=N.new('ShaderNodeValToRGB'); e=ra.color_ramp.elements; e[0].color=(.060,.085,.17,1); e[1].color=(.006,.012,.045,1); e[1].position=.75; L.new(sx.outputs[2],ra.inputs[0])
    vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=150; L.new(tc.outputs['Generated'],vo.inputs['Vector']); st=val('MULTIPLY',val('LESS_THAN',vo.outputs['Distance'],.075),val('POWER',N.new('ShaderNodeSeparateColor').outputs[0],1.)); sc=N.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'],sc.inputs[0]); st=val('MULTIPLY',val('LESS_THAN',vo.outputs['Distance'],.07),val('MULTIPLY',val('POWER',sc.outputs[0],5.),1.6))
    ad=N.new('ShaderNodeMixRGB'); ad.blend_type='ADD'; ad.inputs[0].default_value=1; L.new(ra.outputs[0],ad.inputs[1]); L.new(st,ad.inputs[2]); L.new(ad.outputs[0],mx.inputs[1])
hz=N.new('ShaderNodeMixRGB'); hf=val('MULTIPLY',val('POWER',val('SUBTRACT',1.,val('MAXIMUM',sx.outputs[2],0.)),5.),{'dusk':.72,'dawn':.60,'gold':.35}.get(LIGHT,0.)); L.new(hf,hz.inputs[0]); L.new(mx.outputs[0],hz.inputs[1]); hz.inputs[2].default_value=(*{'dusk':(2.6,.92,.62),'dawn':(2.0,1.12,1.0),'gold':(13,9.2,6.2)}.get(LIGHT,(0,0,0)),1)
L.new(hz.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strg
def spot(p,to,en,ang,col,sz=.5):
    from mathutils import Vector
    l=bpy.data.lights.new('s','SPOT'); l.energy=en; l.spot_size=math.radians(ang); l.spot_blend=.8; l.color=col; l.shadow_soft_size=sz; o=bpy.data.objects.new('s',l); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
k={'night':1.,'dusk':.34,'dawn':.16}.get(LIGHT,0)
if k:
    for a in(-90,0):
        r=math.radians(a); sx_,sy_=math.cos(r),math.sin(r)
        for off in(-2.2,2.2): spot((sx_*13-sy_*off,sy_*13+sx_*off,7.5),(sx_*3,sy_*3,21),9000*k,46,(1,.66,.34))
        spot((sx_*13,sy_*13,16),(0,0,z3+3.4),2600*k,15,(1,.72,.42))
        spot((sx_*3.0,sy_*3.0,H1+.5),(sx_*1.2,sy_*1.2,z3+1.5),520*k,100,(1,.62,.30),.2)
if k:
    from mathutils import Vector
    for p_,en in(((cam[0]*.16,cam[1]*.16,zt-3.0),420*k),((cam[0]*.10+5,cam[1]*.10+3,zt+1.),200*k)):
        l=bpy.data.lights.new('a','AREA'); l.energy=en; l.size=3.; l.color=(1,.74,.40); o=bpy.data.objects.new('a',l); o.location=p_; o.rotation_euler=(Vector((0,0,zt+1.2))-Vector(p_)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o); o.visible_camera=False
if LIGHT=='night':
    l=bpy.data.lights.new('moon','SUN'); l.energy=.16; l.color=(.62,.74,1); l.angle=.01; o=bpy.data.objects.new('moon',l); o.rotation_euler=(math.radians(52),0,math.radians(-30)); C.objects.link(o)
# ---- camera: it looks level, so that what is upright stays upright
c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=cam; o.rotation_euler=(math.pi/2,0,AZ); C.objects.link(o); S.camera=o; c.clip_end=5000
if SHAPE=='phone': RX,RY,view,lo=1440,3120,50.,2.; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*D/view; c.shift_y=(lo+view/2-cam[2])/view
else: RX,RY,view,lo=1920,1080,66.,5.5; hv=view*9/16; c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*D/view; c.shift_y=(lo+hv/2-cam[2])/view; c.shift_x=.27
S.render.resolution_x=int(RX*Q); S.render.resolution_y=int(RY*Q); S.render.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=int(40+80*Q); y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=6; y.sample_clamp_indirect=6
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=expo; S.view_settings.use_curve_mapping=False
S.render.filepath=os.path.abspath(OUT); S.render.image_settings.file_format='PNG'; print('built',time.time()-T0,flush=True); bpy.ops.render.render(write_still=True); print('done',time.time()-T0,flush=True)
