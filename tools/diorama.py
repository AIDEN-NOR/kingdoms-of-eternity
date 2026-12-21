"""Blender 5.3: blender -b -t 4 --factory-startup --python tools/diorama.py"""
import bpy, math, random, json, os
from math import sin, cos, pi
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'assets/blender'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(13)
stone='d8bf93'; trim='ffe2a5'; shade='897164'; wood='61392b'; oak='ae6231'
gold='ffb534'; sky='42cfe0'; lit='ffb448'; dark='281e32'; red='a42838'; blue='205176'; teal='16877f'; moss='568244'
team='327ddd'; slate='465268'; glass='265577'; iron='8494a2'
palette={}; models={}; objects={}
def material(c):
    if c not in palette:
        m=bpy.data.materials.new(c)
        rgb=tuple((v/255.)**2.2 for v in bytes.fromhex(c))+(1,)
        m.diffuse_color=rgb;m.use_nodes=True
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=rgb
        if c in (lit,sky):
            bs.inputs['Emission Color'].default_value=rgb
            bs.inputs['Emission Strength'].default_value=2.5
        palette[c]=m
    return palette[c]
def begin():
    global vs,fs,cs
    vs=[];fs=[];cs=[]
def face(ids,c):
    fs.append(ids);cs.append(c)
def solid(loops,c):
    n=len(loops[0]);i=len(vs)
    for row in loops:vs.extend(row)
    face(list(range(i+n-1,i-1,-1)),c)
    for _ in loops[1:]:
        for j in range(n):
            a=i+j;b=i+(j+1)%n
            face([a,b,b+n,a+n],c)
        i+=n
    face(list(range(i,i+n)),c)
def box(x,y,z,w,d,h,c,a=0):
    solid([[(x+u*cos(a)-v*sin(a),y+v*cos(a)+u*sin(a),q) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]] for q in (z,z+h)],c)
def cone(x,y,z,r,R,h,c,n=8):
    solid([[(x+rad*cos(2*pi*(i+.5)/n),y+rad*sin(2*pi*(i+.5)/n),Z) for i in range(n)] for rad,Z in [(r,z),(max(.003,R),z+h)]],c)
def roof(x,y,z,w,d,h,c):
    solid([[(x-u,y-v,Z),(x+u,y-v,Z),(x+u,y+v,Z),(x-u,y+v,Z)] for u,v,Z in [(w/2,d/2,z),(w*.32,.012,z+h)]],c)
    box(x,y,z+h,w*.69,.046,.032,gold)
def flag(x,y,z,s=1):
    cone(x,y,z,.014*s,.011*s,.48*s,gold,6)
    box(x+.13*s,y,z+.25*s,.26*s,.024*s,.18*s,team)
    box(x+.12*s,y-.014*s,z+.32*s,.14*s,.01*s,.035*s,gold)
def arch(x,y,z,w,h,c):
    box(x,y,z,w,.032,h-w*.35,c)
    for i in range(1,4): box(x,y,z+h-w*.36+(i-1)*w*.11,w*(1-i*.22),.032,w*.12,c)
def turret(x,y,h,r,cap=blue,body=stone):
    cone(x,y,0,r,r*.86,h,body)
    for z,b,c in [(0,1.1,shade),(h*.68,.95,trim),(h-.075,1.06,trim)]:cone(x,y,z,r*b,r*b,.08,c)
    for i in range(4):
        a=i*pi/2
        box(x+r*.815*sin(a),y-r*.815*cos(a),h*.39,r*.32,.027,h*.22,dark,a)
    if cap:
        cone(x,y,h,r*1.38,.014,r*2.35,cap)
        cone(x,y,h+r*2.2,.032,.008,.105,gold,6)
    else:
        for i in range(8):
            a=i*pi/4;box(x+.82*r*sin(a),y-.82*r*cos(a),h,.62*r,.4*r,.45*r,body,a)
def wall(x,y,width,h=.45,body=stone):
    box(x,y,0,width,.13,h,body)
    box(x,y,h-.05,width+.02,.17,.05,trim)
    n=max(2,round(width/.19))
    for j in range(n):box(x+width*((j+.5)/n-.5),y,h,width/n*.6,.14,.091,body)
def keep(style):
    c=[blue,red,teal][style];b=[stone,'706680','e0d6b7'][style]
    box(0,0,0,1.54,1.32,.11,shade)
    box(0,.1,.1,.86,.72,.92,b)
    for z in (.19,.58,.98):box(0,.1,z,.91,.77,.053,trim)
    roof(0,.1,1.03,1.09,.94,.46,c)
    for j in [-1,0,1]:
        arch(j*.23,-.27,.68,.122,.22,dark);arch(j*.23,-.294,.7,.066,.15,lit)
    for s in (-1,1):
        wall(.46*s,-.55,.5,.5,b)
        box(s*.65,0,0,.115,1.12,.51,b)
        for i in range(6):box(s*.65,i*.18-.45,.5,.14,.1,.09,b)
        turret(s*.64,-.52,.83,.174,c if style!=1 else None,b)
        turret(s*.61,.48,1.2+(.18 if s>0 else 0),.192,c,b)
    turret(-.14,.36,1.56,.248,c,b)
    flag(-.14,.36,2.1,1.12)
    box(0,-.565,0,.5,.24,.63,b)
    arch(0,-.699,.04,.32,.49,dark);arch(0,-.721,.04,.24,.39,wood)
    for x in [-.07,0,.07]:box(x,-.745,.05,.012,.02,.31,gold)
    roof(0,-.565,.63,.61,.41,.19,c)
    for s in [-1,1]:box(s*.34,-.635,.24,.11,.027,.275,team)
def finish(name,export=True):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    colors=list(dict.fromkeys(cs))
    for c in colors:mesh.materials.append(material(c))
    for p,c in zip(mesh.polygons,cs):p.material_index=colors.index(c)
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
    obj.hide_render=True;obj.hide_set(True);objects[name]=obj
    if export:
        mesh.calc_loop_triangles()
        models[name]=[colors,[round(v*1000) for xyz in mesh.vertices for v in xyz.co],
                      [v for tri in mesh.loop_triangles for v in (*tri.vertices,tri.material_index)]]
def place(name,x,y,z=0,s=1,angle=0):
    obj=objects[name].copy();scene.collection.objects.link(obj);obj.hide_render=False;obj.hide_set(False)
    obj.location=(x,y,z);obj.scale=(s,s,s);obj.rotation_euler[2]=angle
for i in range(3):
    begin();keep(i);finish('citadel'+str(i))
begin()
for i in [-1,0,1]:
    h=2.52 if not i else 1.53
    box(i*.42,0,0,.38,.69,h,glass)
    for j in range(1,int(h*6)):box(i*.42,0,j/6,.39,.7,.054,sky if j%3==0 else iron)
    box(i*.42,0,h,.41,.72,.081,team)
cone(0,0,2.6,.06,.008,.45,gold);finish('skykeep')
def pine(x,y,h,c):
    cone(x,y,0,h*.057,h*.04,h*.42,wood,5)
    for i in range(3):cone(x,y,h*(.2+.22*i),h*(.27-.048*i),.003,h*.39,c[i],6)
for i in range(3):
    begin()
    for x,y,h in [(-.33,.16,1.03),(.18,.26,1.32),(.39,-.18,.74),(-.14,-.27,.73)]:
        pine(x,y,h,[['124036','20604b','4a8960'],['873326','c65c23','ffc050'],['1c444f','276862','639867']][i])
    finish('grove'+str(i))
for i in range(2):
    begin()
    for x,y,h,r in [(-.33,.14,1.08,.49),(.15,.16,1.85-i*.4,.65),(.27,-.32,.78,.46)]:
        cone(x,y,-.09,r,r*.34,h*.74,slate if i==0 else '82675c',6)
        cone(x,y,h*.74-.09,r*.345,.005,h*.3,'f0f3ff',6)
    finish('ridge'+str(i))
begin()
for i in [-1,1]:
    box(i*.37,0,0,.28,.36,.82,shade);box(i*.37,0,.78,.33,.41,.12,stone)
box(0,0,.9,1.12,.37,.16,stone);cone(0,0,.09,.16,.012,.57,sky,5)
finish('sanctuary')
def cottage(x=0,y=0,c=red,w=.82,d=.68,h=.56):
    box(x,y,0,w,d,h,stone)
    for z in [0,h*.68,h-.05]:box(x,y,z,w+.035,d+.035,.052,wood)
    for i in [-1,1]:
        box(x+i*w*.47,y,0,.06,d+.044,h,wood)
        box(x+i*w*.3,y-d/2-.022,h*.31,.125,.038,h*.26,lit)
        box(x+i*w*.5,y,h*.29,.034,d*.38,h*.3,dark)
    arch(x,y-d/2-.03,0,w*.215,h*.59,wood)
    roof(x,y,h,w+.19,d+.18,.36,c)
    box(x+w*.27,y+.12,h,.108,.13,.39,shade)
    box(x+w*.27,y+.12,h+.34,.139,.15,.06,stone)
for name,c in [('hut','b37a2b'),('tavern',red),('barracks',blue),('smithy',slate),('manor',teal),('stables',wood),('library','683765')]:
    begin();cottage(c=c)
    if name=='barracks':flag(.4,-.48,.5);box(.4,-.48,0,.035,.035,.55,wood)
    if name=='smithy':cone(-.43,-.44,0,.19,.16,.28,iron);cone(-.43,-.44,.27,.15,.08,.105,lit)
    if name=='stables':
        for i in range(5):box(-.49+i*.24,-.56,0,.044,.04,.32,oak)
        box(0,-.56,.19,1.08,.04,.05,wood)
    if name=='manor':turret(.34,.26,.88,.17,teal)
    if name=='library':turret(-.32,-.24,.8,.165,'683765')
    finish(name)
begin();turret(0,0,1.14,.42,None);flag(0,0,1.14);finish('tower')
begin();wall(0,0,1.35,.72);turret(-.46,0,.9,.16,None);finish('wall')
begin()
box(0,0,0,1.22,1.16,.045,wood)
for j in range(8):box(-.5+j*.145,-.1,.04,.095,.85,.11,'e4ad38' if j%2 else 'b59b38')
cottage(-.19,.28,red,.58,.41,.38);finish('farm')
begin()
for i in [-1,1]:
    box(i*.38,.12,0,.08,.65,.59,wood)
for j in range(7):box(-.42+j*.14,0,.6,.14,.95,.07,red if j%2 else trim)
box(0,-.37,0,.85,.25,.24,oak)
for i in range(9):cone(-.33+i*.083,-.36,.24,.065,.044,.08,[gold,red,moss][i%3],6)
finish('market')
begin()
for i in range(4):box(.32,-.33+i*.2,.04,.43,.115,.41,oak)
pine(-.27,.23,1.14,['245348','326049','537d36']);pine(-.44,-.17,.82,['245348','326049','537d36'])
box(.21,-.37,.46,.54,.04,.04,wood);finish('lumber')
begin()
for j in range(3):
    for i in range(3-j):box((i-1+j*.5)*.32,.1,j*.22,.31,.52,.225,iron)
for i in [-1,1]:box(i*.31,-.23,0,.07,.07,.61,wood)
box(0,-.23,.59,.79,.13,.08,wood);box(0,-.18,.01,.46,.11,.5,dark);finish('mine')
begin()
for i in [-1,1]:
    cone(i*.27,.12,0,.261,.261,.75,stone);cone(i*.27,.12,.75,.29,.02,.22,red)
    for j in [.15,.63]:cone(i*.27,.12,j,.27,.27,.045,wood)
finish('granary')
begin();cone(0,0,0,.41,.253,1.11,stone);cone(0,0,1.11,.36,.02,.38,red);arch(0,-.38,0,.165,.31,wood);finish('windmill')
begin()
for x in [-.42,.42]:
    for y in [-.42,.42]:box(x,y,0,.073,.073,.76,wood)
for i in range(3):box(0,0,.2*i,.91,.91,.057,oak)
finish('site')
for name,h,c in [('office',1.25,stone),('factory',.7,'995544'),('lab',.86,iron),('city',1.95,glass),('data',.9,slate)]:
    begin();box(0,0,0,.97,.77,h,c)
    for j in range(1,int(h*6)):box(0,0,j*.16,1,.8,.075,sky if name=='data' else glass)
    box(0,0,h,1,.8,.09,iron)
    if name=='factory':
        for x in [-.24,.24]:
            cone(x,.16,h,.122,.091,.87,shade)
            for z in [.45,.71]:cone(x,.16,h+z,.108,.105,.069,red)
    elif name=='lab':cone(0,0,h+.08,.31,.11,.28,sky)
    else:box(.14,0,h+.075,.44,.49,.21,slate)
    finish(name)
begin()
for i in [-1,0,1]:
    box(0,i*.36,.16,1.12,.33,.06,glass)
    for x in range(5):box(x*.22-.44,i*.36,.222,.014,.33,.01,sky)
finish('solar')
begin()
for i in range(3):pine(-.32+i*.33,.12-.25*(i%2),.86,[moss,teal,'9aca40'])
finish('park')
begin();cone(0,0,0,.5,.5,.62,iron);cone(0,0,.61,.53,.42,.23,teal);cone(0,0,.84,.42,.15,.18,sky);flag(0,0,1);finish('dome')
begin()
for x in [-.32,.33]:
    cone(x,0,0,.25,.25,1.19,trim)
    cone(x,0,1.18,.25,.02,.45,red)
    cone(x,0,.4,.26,.26,.18,slate)
finish('rockets')
# Units, small biome clusters and a river crossing.
begin()
for side in [-1,1]:
    for y in [-.24,.23]:
        box(side*.122,y,0,.089,.092,.48,wood)
        box(side*.122,y,0,.098,.104,.09,dark)
box(0,0,.34,.344,.74,.34,'8d4526')
box(0,.01,.46,.39,.45,.24,team)
box(0,-.335,.54,.278,.26,.45,'8d4526')
box(0,-.458,.78,.28,.42,.239,'9f5733')
box(0,-.62,.75,.264,.17,.14,wood)
box(0,-.302,.78,.31,.064,.24,dark)
for x in [-.112,.112]:
    cone(x,-.38,1,.05,.01,.112,wood,4)
    box(x,-.52,.91,.072,.054,.04,dark)
box(0,-.49,.847,.069,.37,.185,trim)
for x in [-.196,.196]:
    box(x,.02,.46,.118,.165,.31,slate)
    box(x,-.04,.45,.133,.23,.118,dark)
cone(0,.03,.65,.195,.23,.395,team)
cone(0,.03,1.02,.16,.16,.235,iron)
cone(0,.03,1.26,.161,.027,.12,trim)
box(0,-.112,1.13,.221,.048,.077,dark)
for x in [-.204,.204]:cone(x,0,.94,.096,.073,.117,gold)
box(.286,0,.29,.033,.033,1.4,wood)
box(.294,.2,1.37,.042,.41,.286,team)
box(.291,.2,1.365,.044,.41,.035,gold)
cone(.286,0,1.66,.054,.005,.14,gold,6)
finish('rider')
begin()
for x,y in [(-.36,.33),(.27,-.32),(.47,.25)]:
    for n in range(3):cone(x+n*.058,y+n*.033,0,.053,.001,.1+.053*(n%2),'b9cf57',3)
    box(x,y,.111,.063,.058,.048,trim)
finish('meadow')
begin()
for x,y,h in [(-.32,.16,.38),(.03,.24,.245),(.32,.33,.15)]:
    cone(x,y,0,h*.72,h*.42,h,'a39986',5)
finish('rocks')
begin()
for x,y,w in [(-.26,.27,.39),(.31,-.23,.29),(.21,-.35,.13)]:
    box(x,y,.008,w,.035,.01,'65b3c2')
finish('ripples')
begin()
for j in range(9):box(j*.156-.624,0,.035,.148,1.12,.069,oak)
for i in [-1,1]:
    box(0,.46*i,.11,1.35,.084,.085,wood)
    for x in [-.53,.53]:box(x,.46*i,0,.114,.11,.44,wood)
finish('bridge')
# Capital landmarks and traffic. North is positive Y; vehicles face -Y.
begin()
for j in range(10):
    x=(j-4.5)*.135
    box(x,0,0,.123,.114,.48,oak if j%2 else wood)
    cone(x,0,.48,.083,.002,.15,oak,4)
for z in [.08,.32]:box(0,-.071,z,1.35,.04,.063,wood)
finish('pickets')
begin()
for x in [-.23,.23]:
    for y in [-.23,.23]:box(x,y,0,.095,.095,.91,wood)
for j in range(4):box(0,-.281,.11+j*.19,.39,.048,.045,oak)
box(0,0,.74,.72,.72,.21,oak);roof(0,0,1.28,.88,.79,.43,'a34721')
for x in [-.25,.25]:
    for y in [-.25,.25]:box(x,y,.9,.071,.071,.4,wood)
flag(0,0,1.69,.75)
finish('watch')
begin()
cottage(0,.1,'a55328',1.22,.93,.84)
for x in [-.52,.52]:
    box(x,-.51,0,.075,.09,.62,wood)
    box(x,-.53,.39,.17,.04,.23,team)
for i in range(3):box(0,-.6+i*.08,.05*i,.69,.22,.059,oak)
flag(.06,0,1.22,1.09)
finish('longhouse')
begin()
for x in [-.43,.43]:turret(x,0,.93,.225,None)
wall(0,0,.68,.675)
arch(0,-.092,0,.37,.59,dark)
for x in [-.12,-.06,0,.06,.12]:box(x,-.124,0,.022,.03,.45,oak)
flag(.43,0,.98)
finish('gatehouse')
begin()
box(0,0,.36,2.4,.64,.14,stone)
for x in [-1.12,-.6,.6,1.12]:
    box(x,0,0,.17,.61,.41,shade)
    for y in [-.27,.27]:
        box(x,y,.49,.11,.11,.27,trim)
        cone(x,y,.76,.092,0,.139,gold,6)
for y in [-.266,.266]:
    box(0,y,.565,2.4,.054,.06,trim)
    for i in range(16):box(-1.125+.15*i,y,.48,.044,.048,.12,stone)
finish('gallery')
begin()
cone(0,0,0,.57,.53,.2,shade,12)
cone(0,0,.18,.46,.46,.73,stone,12)
for i in range(12):
    a=pi*i/6
    box(.445*sin(a),-.445*cos(a),.3,.121,.046,.48,glass,a)
cone(0,0,.9,.54,.54,.094,trim,12)
for i in range(5):cone(0,0,1+i*.086,.5*cos(i*.27),.5*cos((i+1)*.27),.086,teal,12)
box(.12,-.31,1.24,.15,.69,.125,wood,-.22)
box(.191,-.632,1.21,.2,.08,.2,gold,-.22)
cone(0,0,1.42,.09,.01,.23,gold)
finish('academy')
begin()
for i in range(3):
    s=1.18-i*.275
    box(0,0,i*.47,s,s,.49,'be8053')
    for j in range(3):
        box((j-1)*s*.28,-s*.5,i*.47+.08,.075,.03,.31,glass)
    box(0,0,i*.47+.4,s+.049,s+.045,.069,trim)
cone(0,0,1.41,.2,0,.65,iron,4)
finish('deco')
begin()
for i in [-1,1]:
    box(i*.38,0,0,.32,.6,1.58,slate)
    for d in [-.1,0,.1]:box(i*.38+d,-.31,.1,.036,.035,1.42,sky)
    cone(i*.38,0,1.58,.15,.04,.39,iron)
for z in [.26,.84,1.38]:box(0,0,z,1,.48,.15,glass)
box(0,-.26,.79,.4,.06,.28,sky)
finish('relay')
begin()
for j in range(3):
    cone(0,0,j*.141,.71-.1*j,.62-.1*j,.135,iron,12)
    cone(0,0,j*.141+.12,.63-.1*j,.63-.1*j,.033,sky,12)
for j in range(6):
    a=pi*j/3
    x=.48*sin(a);y=.48*cos(a)
    cone(x,y,.35,.135,.062,.77,glass)
    cone(x,y,1.12,.069,0,.37,gold)
cone(0,0,.57,.012,.342,.46,sky)
cone(0,0,1.03,.342,.01,.56,sky)
finish('mind')
# Citizens have separate legs animated in Three.js.
for kind in ['citizen','guard','worker']:
    begin()
    coat=team if kind=='guard' else ('b24d28' if kind=='worker' else teal)
    cone(0,0,.164,.113,.091,.224,coat,6)
    box(0,-.014,.381,.139,.142,.135,'eeb583')
    cone(0,0,.48,.125 if kind!='guard' else .107,.061,.099,gold if kind=='worker' else iron if kind=='guard' else wood,6)
    for d in [-1,1]:box(d*.103,0,.212,.049,.067,.153,coat)
    if kind=='guard':
        box(.158,0,.09,.022,.023,.55,wood)
        cone(.158,0,.632,.039,.001,.109,iron,4)
    if kind=='worker':
        box(0,-.1,.23,.297,.165,.161,oak)
        box(0,-.19,.32,.294,.015,.025,wood)
    finish(kind)
begin();box(0,0,-.17,.063,.078,.18,slate);box(0,-.026,-.175,.072,.118,.053,wood);finish('boot')
for kind in ['wagon','motor','electric','locomotive']:
    begin()
    body=oak if kind=='wagon' else red if kind=='motor' else teal if kind=='electric' else slate
    box(0,0,.13,.454,.79,.17,body)
    for x in [-.231,.231]:
        for y in [-.25,.25]:
            box(x,y,.034,.09,.189,.199,dark)
            box(x*1.17,y,.084,.026,.097,.097,iron)
    if kind=='wagon':
        for x in [-.216,.216]:box(x,0,.273,.045,.8,.146,wood)
        for i in range(3):box(0,i*.198-.16,.319,.35,.182,.172,'d79745')
        for d in [-1,1]:box(d*.12,-.57,.14,.032,.46,.039,wood)
    else:
        box(0,.073,.3,.401,.403,.19,glass)
        box(0,.067,.481,.42,.42,.045,body)
        for d in [-1,1]:box(d*.13,-.402,.195,.087,.02,.063,lit)
        if kind=='locomotive':
            cone(0,-.26,.3,.057,.085,.364,wood)
            box(0,.116,.48,.45,.44,.207,red)
        if kind=='electric':box(0,-.414,.178,.43,.018,.038,sky)
    finish(kind)
begin()
box(0,0,0,1,.16,.13,trim);box(0,0,0,.146,.96,.155,glass)
box(0,.39,.14,.089,.2,.197,red);box(0,.412,.11,.39,.115,.041,trim)
cone(0,-.49,0,.071,.02,.152,sky)
finish('plane')
begin()
box(0,0,0,.98,.145,.12,slate);box(0,0,0,.12,.96,.156,slate)
for j in range(4):
    a=j*pi*.5
    cone(.44*sin(a),.44*cos(a),.122,.204,.207,.04,sky)
box(0,0,-.1,.262,.248,.291,glass)
finish('drone')
begin()
box(0,0,.057,.68,1.33,.22,wood)
box(0,0,.256,.574,1.21,.056,oak)
box(0,0,.29,.034,.056,.941,wood)
box(.042,0,.572,.564,.038,.538,trim)
box(.051,-.026,.627,.071,.029,.44,team)
flag(.002,0,1.19,.59)
finish('cutter')
begin()
box(0,0,.06,.77,1.62,.24,slate)
box(0,.372,.3,.637,.532,.35,trim)
box(0,.367,.49,.652,.55,.084,glass)
for x in [-.16,.16]:box(x,-.298,.313,.29,.62,.246,red if x>0 else teal)
finish('freighter')
begin();cone(0,0,0,.043,.033,.83,wood);cone(0,0,.8,.104,.104,.18,lit);cone(0,0,.98,.16,.016,.143,slate);finish('lamp')

(out/'meshes.js').write_text('// Generated by Blender: palette, vertex positions in millimetres, indexed triangles with colour.\nexport const meshes = {\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in models.items())+'\n};\n')
if os.getenv('MESH_ONLY'):
    # Headless rebuild without changing the existing promotional stills.
    bpy.ops.wm.quit_blender()
    raise SystemExit(0)

# Cutaway: west archive, central throne dais, eastern armoury.
def room(x,w,back):
    for i in range(8):
        for j in range(7):
            box(x+w*((i+.5)/8-.5),back-(j+.5)*.49,-.13,w/8-.012,.48,.13,random.choice(['978778','b7a08a','c8af97','978778']))
    for j in range(10):
        for i in range(7):box(x+w*((i+.5)/7-.5),back,j*.26,w/7-.009,.25,.253,random.choice(['768199','797783','8b8494']))
    for z in [.1,2.38,2.6]:box(x,back,z,w+.1,.42,.094,trim)
    for dx in [-w*.48,w*.48]:
        box(x+dx,back-.11,0,.29,.45,2.86,shade)
        for z in [.06,2.31,2.76]:box(x+dx,back-.11,z,.41,.53,.112,trim)
    for xx in [-.29,0,.29]:
        X=x+w*xx
        arch(X,back-.16,.73,.68,1.52,dark)
        arch(X,back-.19,.78,.535,1.34,sky)
        box(X,back-.22,.78,.04,.055,1.23,gold);box(X,back-.22,1.39,.58,.055,.048,gold)
    box(x,back-1.715,-.38,w,3.43,.25,'413550')
    box(x,back-3.42,-.19,w,.07,.092,gold)
    for dx in [-w*.455,w*.455]:
        box(x+dx,back-1.72,.01,.16,3.43,.31,shade)
        for dy in [1.32,3.25]:
            X=x+dx;Y=back-dy
            cone(X,Y,.26,.18,.13,.61,trim)
            cone(X,Y,.87,.13,.225,.13,gold)
            cone(X,Y,1,.145,.01,.34,lit)
def interior():
    for x in [-4,0,4]:room(x,4,1 if x else 1.5)
    for x in [-4,0,4]:
        y=1 if x else 1.5
        for sign in [-1,1]:
            X=x+sign*.59;box(X,y-.23,1.23,.38,.04,1.2,blue if x else red)
            box(X,y-.26,1.31,.38,.019,.053,gold)
            cone(X,y-.32,1.78,.09,.0,.22,gold,5)
    for j in range(3):box(0,.29+j*.2,j*.11,2.44-j*.33,1.8-j*.32,.11,trim)
    box(0,-1.27,.005,1.18,1.29,.018,red)
    for i in [-1,1]:
        box(i*.52,-1.27,.026,.046,1.29,.013,gold)
        box(i*.45,.67,.33,.13,.78,.63,gold)
        box(i*.45,.99,.33,.13,.12,1.41,gold)
        cone(i*.45,.99,1.74,.116,.005,.29,gold)
    box(0,.7,.33,.82,.68,.39,wood);box(0,.65,.71,.83,.68,.13,red)
    arch(0,.96,.8,.83,1.23,gold);arch(0,.93,.8,.72,1.09,red)
    for X in [-5.24,-4,-2.76]:
        box(X,.56,0,1.05,.42,1.58,wood)
        for j in range(4):
            box(X,.38,j*.389,1.07,.42,.048,oak)
            for i in range(9):box(X-.421+i*.106,.29,.055+j*.389,.091,.245,random.uniform(.212,.32),random.choice([blue,red,trim,teal,oak]))
    for X in [-4.78,-3.22]:
        for y in [-1.57,-1.01]:box(X,y,0,.105,.1,.69,wood)
    box(-4,-1.29,.68,1.97,.94,.11,oak)
    for x in [-4.51,-4.09]:box(x,-1.29,.8,.39,.61,.039,trim)
    cone(-3.36,-1.23,.8,.06,.06,.32,trim);cone(-3.36,-1.23,1.12,.06,.01,.14,lit)
    for x in [2.78,4,5.22]:
        for dx in [-.39,.39]:box(x+dx,.26,0,.079,.12,1.49,wood)
        box(x,.26,1.02,.92,.16,.154,oak)
        for dx in [-.26,0,.26]:
            box(x+dx,.13,0,.064,.071,1.2,wood)
            cone(x+dx,.13,1.2,.098,0,.5,iron,4)
        box(x,-.1,.13,.42,.13,.66,red);box(x,-.18,.17,.07,.04,.59,gold);box(x,-.18,.52,.42,.04,.079,gold)
    for x in [3.1,4.87]:
        box(x,-1.18,0,1.23,.67,.48,oak)
        for dx in [-.45,0,.45]:box(x+dx,-1.18,0,.079,.71,.53,gold)
        box(x,-1.18,.49,1.26,.71,.12,wood)
begin();interior();finish('hall',False)
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=93
scene.world=bpy.data.worlds.new('Dusk');scene.world.color=(.38,.43,.62)
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
def point(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();camera=scene.camera=bpy.context.object;camera.data.type='ORTHO'
def render(name,eye,target,width,w,h):
    camera.location=eye;point(camera,target);camera.data.ortho_scale=width
    scene.render.resolution_percentage=100;scene.render.resolution_x=w;scene.render.resolution_y=h
    scene.render.filepath=str(out/(name+'.jpg'))
    if os.getenv('BLEND_DIR'):
        for o in scene.objects:
            if o.type=='MESH':o.hide_set(o.hide_render)
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(os.environ['BLEND_DIR'])/(name+'.blend')),copy=True,compress=True)
    bpy.ops.render.render(write_still=True)
bpy.ops.object.light_add(type='SUN',location=(-4,-5,9))
sun=bpy.context.object;sun.data.energy=3.1;sun.data.color=(1,.79,.53);sun.data.angle=.14;point(sun,(0,0,0))
objects['hall'].hide_render=False
for x in [-4,0,4]:
    bpy.ops.object.light_add(type='POINT',location=(x,-.69,2.19))
    l=bpy.context.object;l.data.energy=85;l.data.color=(1,.46,.13);l.data.shadow_soft_size=.76
scene.world.color=(.42,.51,.73)
scene.render.film_transparent=True
render('halls',(2,-18,12),(0,-.38,1),13.3,1600,760)
objects['hall'].hide_render=True
for obj in scene.objects:
    if obj.type=='LIGHT' and obj!=sun:obj.hide_render=True
scene.render.film_transparent=False
begin()
box(0,0,-.44,64,64,.1,'206e86')
for j in range(16):
    for i in range(32):
        x=i-15;y=j-6
        if abs(x+2*sin(y*.7))<1.53 or (x<1 and y<-2):continue
        cone(x,y,-.4,.84,.82,.4,random.choice(['66894e','719e56','89a858']),6)
        if y>=6:place('ridge'+str(i%2),x,y,0,random.uniform(1.45,2.7))
        elif abs(x-3)<2.8 and abs(y)<2.4:continue
        elif random.random()<.54:place('grove'+str(random.choice([0,0,1,2])),x,y,0,random.uniform(.64,1.43))
        elif random.random()<.35:place(random.choice(['hut','manor','market','farm']),x,y)
for i in range(25):box(-1+i*.205,-.7,.09,.195,.92,.096,oak)
finish('valley',False);objects['valley'].hide_render=False
place('citadel0',3,0,0,2.55,-.24);place('citadel1',-5,2,0,1.66)
for x in range(3,8):place('hut' if x%2 else 'barracks',x,-2.45)
render('valley',(3,-22,14),(0,0,2.52),18.6,1800,760)
