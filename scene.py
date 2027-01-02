import bpy, math, sys, os, numpy as np, random, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import maps
LIGHT,SHAPE,Q,OUT=sys.argv[-4:]; Q=float(Q); random.seed(4); T0=time.time()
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
    hh,col,gl,win=maps.wall(W,H,P,plan); m=wallmat(name,hh,col,gl,win); nx,nz=int(W/step)+1,int(H/step)+1
    import cv2; d=cv2.resize(cv2.GaussianBlur(hh,(0,0),step*P*.35),(nx,nz),interpolation=cv2.INTER_AREA); x=np.linspace(-W/2,W/2,nx); zz=np.linspace(0,H,nz); X,Z=np.meshgrid(x,zz); d[:,0]=d[:,-1]=0
    i=(np.arange(nz-1)[:,None]*nx+np.arange(nx-1)).ravel(); F=np.stack([i,i+1,i+nx+1,i+nx],1); V=np.stack([X.ravel(),-W/2-d.ravel(),Z.ravel()+z],1); U=np.stack([(X/W+.5).ravel(),(Z/H).ravel()],1)
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*4); me.polygons.foreach_set('loop_total',np.full(len(F),4)); me.update(calc_edges=True)
    u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',U[F.ravel()].ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.materials.append(m)
    for k in range(4): o=bpy.data.objects.new(f'{name}{k}',me); o.rotation_euler[2]=k*math.pi/2; C.objects.link(o)
    cube((0,0,z+H/2),(W-1.4,W-1.4,H-.02),DARK); cube((0,0,z+H-.06),(W-.02,W-.02,.1),PLAS)
def cube(p,s,m,bev=0,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p); o=bpy.context.object; o.scale=s; o.rotation_euler[2]=rz; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def rough(n,c,r=.9,b=.25,sc=6,var=.35):
    m,t,p=mat(n); tc=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=sc*.12; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.62; t.links.new(tc.outputs['Object'],no.inputs['Vector'])
    ra=t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.3; ra.color_ramp.elements[1].position=.7; ra.color_ramp.elements[0].color=(*[x*(1-var) for x in c],1); ra.color_ramp.elements[1].color=(*[min(1,x*(1+var*.5)) for x in c],1); t.links.new(no.outputs[0],ra.inputs[0]); t.links.new(ra.outputs[0],p.inputs['Base Color'])
    n2=t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=sc; n2.inputs['Detail'].default_value=8; t.links.new(tc.outputs['Object'],n2.inputs['Vector']); bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=b; bp.inputs['Distance'].default_value=.05; t.links.new(n2.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],p.inputs['Normal']); p.inputs['Roughness'].default_value=r; return m
DARK=rough('dark',(.02,.015,.01)); PLAS=rough('plaster',(.66,.50,.345),b=.5,sc=9)
W1,H1=6.6,27.
tower(W1,H1,0,[('arch',0,3,2.3,4.0,7),('mould',8.2,.22,.10),('arch',-1.35,9.2,1.7,3.3,5),('arch',1.35,9.2,1.7,3.3,5),('mould',13.5,.22,.10),('sebka',14.5,7.6,1.22,1.9),('mould',22.9,.2,.12),('zellige',23.2,2.16),('mould',25.45,.24,.16),('mould',26.55,.40,.24)],int(150*min(1,Q*1.2)),.02/min(1,Q*1.1),'shaft')
def merlons(W,z,n,s,th):
    for k in range(4):
        for i in range(n):
            x=-W/2+(i+.5)*W/n
            for l,(a,hh) in enumerate([(1,.34),(.66,.30),(.33,.30)]):
                zz=z+s*(sum([.34,.30,.30][:l])+hh/2); c,sn=math.cos(k*math.pi/2),math.sin(k*math.pi/2); px,py=x,-W/2+th/2; cube((px*c-py*sn,px*sn+py*c,zz),(W/n*.84*a,th,s*hh*1.01),PLAS,.02,k*math.pi/2)
merlons(W1+.3,H1,7,1.15,.42)
W2,H2=3.5,7.4; z2=H1-.05
tower(W2,H2,z2,[('arch',0,.9,1.55,3.5,7),('mould',4.95,.14,.08),('zellige',5.15,1.2),('mould',6.40,.16,.10),('mould',7.08,.30,.18)],int(190*min(1,Q*1.2)),.016/min(1,Q*1.1),'lantern')
merlons(W2+.24,z2+H2,5,.82,.28)
# The dome, with its ribs, and the three balls.
z3=z2+H2; nu,nv=192,64; V=[];F=[]
for j in range(nv+1):
    a=j/nv*math.pi/2; r=1.34*math.cos(a)**.92; zz=1.75*math.sin(a)
    for i in range(nu): th=i/nu*2*math.pi; q=r*(1+.055*abs(math.cos(8*th))**.7-.03); V.append((q*math.cos(th),q*math.sin(th),z3+.25+zz))
for j in range(nv):
    for i in range(nu): F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
me=bpy.data.meshes.new('dome'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.materials.append(PLAS); C.objects.link(bpy.data.objects.new('dome',me)); cube((0,0,z3+.12),(2.9,2.9,.3),PLAS,.03)
GOLD,_,g=mat('gold'); g.inputs['Base Color'].default_value=(.83,.52,.16,1); g.inputs['Metallic'].default_value=1; g.inputs['Roughness'].default_value=.24
zt=z3+2.0
bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=3.6,location=(0,0,zt+1.6)); bpy.context.object.data.materials.append(GOLD)
for zz,r in((.42,.46),(1.32,.36),(2.05,.27),(2.62,.18)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(0,0,zt+zz),segments=64,ring_count=32); o=bpy.context.object; o.scale[2]=.94; bpy.ops.object.shade_smooth(); o.data.materials.append(GOLD)
bpy.ops.mesh.primitive_cone_add(radius1=.07,radius2=0,depth=.5,location=(0,0,zt+3.5)); bpy.context.object.data.materials.append(GOLD)
# The roofs of the old town round it.
AZ=math.radians(28); D=78.; cam=(D*math.sin(AZ),-D*math.cos(AZ),7.)
M=[rough(f'h{i}',c,b=.5,sc=3) for i,c in enumerate([(.62,.43,.30),(.68,.52,.38),(.55,.36,.25),(.72,.60,.47)])]; R=random.Random(11)
for i in range(190):
    a=AZ+math.radians(R.uniform(-58,58)); d=R.uniform(-60,38); w=R.uniform(6,12); dist=D-d; x=cam[0]-dist*math.sin(a); y=cam[1]+dist*math.cos(a)
    if math.hypot(x,y)<10 or dist<34: continue
    h=R.uniform(5,9.5)+(3 if R.random()<.12 else 0); rz=R.choice([0,.06,-.08,.5]); m=R.choice(M); cube((x,y,h/2),(w,R.uniform(6,11),h),m,.06,rz)
    for s in range(R.randint(0,2)): cube((x+R.uniform(-2,2),y+R.uniform(-2,2),h+.6),(R.uniform(1.5,3),R.uniform(1.5,3),R.uniform(1.2,2.4)),m,.05,rz)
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
CFG={'noon':(44,-52,.085,.0,(1.0,1.0,1.02),11.,.42),'gold':(9,-58,.115,.55,(1.,.72,.46),8.,.50),'dusk':(1.2,62,.30,.4,(1.,.40,.26),3.2,.55),'dawn':(2.2,128,.28,.3,(1.,.58,.48),2.6,.50),'night':(None,0,1,0,(.05,.06,.10),.5,.42)}[LIGHT]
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
L.new(mx.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strg
def spot(p,to,en,ang,col,sz=.5):
    from mathutils import Vector
    l=bpy.data.lights.new('s','SPOT'); l.energy=en; l.spot_size=math.radians(ang); l.spot_blend=.8; l.color=col; l.shadow_soft_size=sz; o=bpy.data.objects.new('s',l); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
k={'night':1.,'dusk':.34,'dawn':.16}.get(LIGHT,0)
if k:
    for a in(-90,0):
        r=math.radians(a); sx_,sy_=math.cos(r),math.sin(r)
        for off in(-2.2,2.2): spot((sx_*13-sy_*off,sy_*13+sx_*off,7.5),(sx_*3,sy_*3,21),9000*k,46,(1,.66,.34))
        spot((sx_*3.0,sy_*3.0,H1+.5),(sx_*1.2,sy_*1.2,z3+1.5),520*k,100,(1,.62,.30),.2)
if LIGHT=='night':
    l=bpy.data.lights.new('moon','SUN'); l.energy=.16; l.color=(.62,.74,1); l.angle=.01; o=bpy.data.objects.new('moon',l); o.rotation_euler=(math.radians(52),0,math.radians(-30)); C.objects.link(o)
# ---- camera: it looks level, so that what is upright stays upright
c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=cam; o.rotation_euler=(math.pi/2,0,AZ); C.objects.link(o); S.camera=o; c.clip_end=5000
if SHAPE=='phone': RX,RY,view,lo=1080,2340,50.,2.; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*D/view; c.shift_y=(lo+view/2-cam[2])/view
else: RX,RY,view,lo=1920,1080,76.,5.; hv=view*9/16; c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*D/view; c.shift_y=(lo+hv/2-cam[2])/view; c.shift_x=.27
S.render.resolution_x=int(RX*Q); S.render.resolution_y=int(RY*Q); S.render.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=int(40+150*Q); y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=6; y.sample_clamp_indirect=6
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=expo
S.render.filepath=os.path.abspath(OUT); S.render.image_settings.file_format='PNG'; print('built',time.time()-T0,flush=True); bpy.ops.render.render(write_still=True); print('done',time.time()-T0,flush=True)
