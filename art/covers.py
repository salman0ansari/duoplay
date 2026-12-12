import bpy as b, math,sys
from mathutils import Vector
from math import sin,cos,pi
o=b.ops
o.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=32
s.cycles.use_denoising=False
s.render.resolution_x=1050
s.render.resolution_y=700
s.render.film_transparent=True
s.view_settings.view_transform='Khronos PBR Neutral'
s.world=b.data.worlds.new('sky')
s.world.color=(.52,.49,.7)
def color(h):return tuple((n/255)**2.2 for n in bytes.fromhex(h))+(1,)
def mat(h):
 if h not in b.data.materials:
  m=b.data.materials.new(h);m.use_nodes=True
  p=m.node_tree.nodes['Principled BSDF']
  p.inputs['Base Color'].default_value=color(h)
  p.inputs['Roughness'].default_value=.25
 return b.data.materials[h]
def obj(h):
 a=b.context.object;a.data.materials.append(mat(h));return a
def ball(pos,r,h):
 o.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=pos)
 a=obj(h);a.scale=(r,r,r) if type(r)!=tuple else r;o.object.shade_smooth();return a
def box(pos,size,h,r=.08):
 o.mesh.primitive_cube_add(size=1,location=pos)
 a=obj(h);a.dimensions=size;o.object.transform_apply(location=False,rotation=False,scale=True)
 m=a.modifiers.new('edge','BEVEL');m.width=r;m.segments=6;m.harden_normals=True
 a.modifiers.new('norm','WEIGHTED_NORMAL');return a
def tube(points,r,h):
 c=b.data.curves.new('curve','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;c.resolution_u=20
 q=c.splines.new('BEZIER');q.bezier_points.add(len(points)-1)
 for p,v in zip(q.bezier_points,points):
  p.co=v[:3];p.handle_left_type=p.handle_right_type='AUTO';p.radius=v[3] if len(v)>3 else 1
 a=b.data.objects.new('tube',c);s.collection.objects.link(a);c.materials.append(mat(h));return a
def group():
 a=b.data.objects.new('root',None);s.collection.objects.link(a);return a
def light(pos,e,size):
 o.object.light_add(type='AREA',location=pos);a=b.context.object;a.data.energy=e;a.data.shape='DISK';a.data.size=size;a.rotation_euler=Vector(pos).to_track_quat('Z','Y').to_euler()
light((-4,-5,8),850,5);light((3,4,5),1100,4)
o.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=9
def camera(z,angle):
 cam.location=(0,-15*cos(angle),z+15*sin(angle));cam.rotation_euler=(pi/2-angle,0,0)
red,blue,gold,green,white,ink='ff3358','3865ff','ffad14','15ce91','fffaff','231639'
game=sys.argv[-1]
if game=='ludo':
 camera(.75,.54)
 root=group()
 def board(p,d,h,r):box(p,d,h,r).parent=root
 board((0,0,-.24),(5.55,5.55,.4),'5123ac',.18)
 board((0,0,-.08),(5.5,5.5,.26),white,.13)
 for i in range(4):
  h=[red,blue,green,gold][i]
  x=[-1,1,1,-1][i];y=[-1,-1,1,1][i]
  board((x*1.64,y*1.64,.055),(1.99,1.99,.09),h,.045)
  for u in [-1,1]:
   for v in [-1,1]:ball((x*1.64+.405*u,y*1.64+.405*v,.102),(.31,.31,.02),white).parent=root
  for j in range(5):
   for k in [-1,0,1]:
    a,b1=.83+.406*j,k*.406
    board(([-a,b1,a,-b1][i],[b1,-a,-b1,a][i],.064),(.38,.38,.07),h if k==0 or (k==1 and j==3) else 'dfdaff',.028)
 root.rotation_euler.z=-.35
 def pawn(x,y,h,scale,lean):
  g=group()
  ball((0,0,1.64),.64,h).parent=g
  tube([(0,0,.12,1),(0,0,.28,1),(0,0,.93,.55),(0,0,1.27,.65)],.7,h).parent=g
  ball((0,0,.18),(.73,.73,.19),h).parent=g
  ball((0,0,1.06),(.445,.445,.09),h).parent=g
  g.location=x,y,.13;g.scale=(scale,)*3;g.rotation_euler.y=lean
 pawn(-1.45,-.33,red,1.25,-.17);pawn(.35,-1.45,blue,1.05,.15);pawn(.65,1.35,gold,.9,.21)
 g=group();box((0,0,0),(1.33,)*3,white,.21).parent=g
 for x,y in [(0,0),(-1,-1),(1,1),(-1,1),(1,-1)]:
  ball((x*.345,-.662,y*.345),(.11,.018,.11),ink).parent=g
 for k in [-1,1]:
  ball((k*.24,k*.24,.662),(.12,.12,.018),ink).parent=g
  for t in [-1,0,1]:ball((.662,k*.32,t*.33),(.018,.108,.108),ink).parent=g
 g.rotation_euler=(.16,-.29,-.52);g.location=(2.68,.25,2.07)
else:
 camera(0,.09)
 g=group()
 for x in [-.77,.77]:box((x,0,0),(.26,.34,6.7),'ff9527',.12).parent=g
 for j in range(-4,5):box((0,0,j*.71),(1.53,.25,.19),'ffbc43',.08).parent=g
 g.rotation_euler.y=.46;g.location=(.65,.3,0)
 h='33de79'
 tube([(-3.6,0,-1.2,.03),(-3.1,-.2,-1.87,.4),(-2,-.4,-2.15,.75),(.64,-.8,-1.71,.95),(1.45,.12,-1.18),(1,.95,-.67),(-1,.8,-.42),(-1.42,0,-.27),(-.81,-.71,-.14),(2.35,-.72,.05),(2.84,.25,.67),(2.1,1,.98),(-.74,.7,.7),(-1.39,-.25,1.39)],.43,h)
 ball((-1.47,-.5,1.49),(1.29,.97,1.04),h)
 ball((-1.47,-1,1.19),(1,.535,.617),'c2f56e')
 for x in [-2.06,-.88]:
  ball((x,-1.24,1.82),(.315,.22,.39),white)
  ball((x+.04,-1.446,1.83),(.187,.098,.256),ink)
  ball((x,-1.54,1.95),.059,white)
  ball((x,-1.45,1.3),(.145,.054,.085),'ff8897')
 for x in [-1.58,-1.36]:ball((x,-1.544,1.45),(.04,.025,.054),'237358')
 tube([(-1.8,-1.51,1.23),(-1.49,-1.55,1.08),(-1.15,-1.51,1.23)],.036,ink)
 for i in range(5):ball((.23+i*.39,-1.147,-.12+i*.03),(.09,.021,.119),'a8fc58')
 for side in [-1,1]:
  for i in range(5):
   a=ball((side*(3.12+.4*i),1,-2.42+i*.43),(.46,.18,1.48),['0ca697','04c59b','188f83','64dc74','00ae93'][i]);a.rotation_euler.y=side*(.95-i*.27)
s.render.filepath='/tmp/'+game+'.png';o.render.render(write_still=True)
