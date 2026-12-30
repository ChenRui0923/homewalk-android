"""导入室内模型，创建可编辑的 Cycles 工程，可选渲染一组实拍机位。
运行方法见 python bake/cycles.py 的参数定义。脚本由 Blender 执行。
"""
import bpy, sys, json, os, pathlib, argparse, math, time, subprocess, shutil
from mathutils import Vector
import numpy as np
import _cycles
P = pathlib.Path
p=argparse.ArgumentParser()
p.add_argument('--src',default='study')
p.add_argument('--out',default='study/cycles')
p.add_argument('--sizes',type=int,default=864)
p.add_argument('--samples',type=int,default=8)
p.add_argument('--exposure',type=float,default=-.345)
p.add_argument('--views',default='living')
p.add_argument('--night',action='store_true',help='Warm practical lights and blue hour exterior')
p.add_argument('--save',action='store_true')
p.add_argument('--tag',default='')
p.add_argument('--tall-cart',action='store_true',help='Show the three-tier cane cart in place of the two-tier one')
args=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
root=P(__file__).resolve().parents[1];base=root/args.src;out=root/args.out;out.mkdir(parents=True,exist_ok=True)
oidn=next((root/'study/cycles').glob('oidn*/bin/oidnDenoise'),shutil.which('oidnDenoise'))
denoise=bool(_cycles.with_openimagedenoise)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.render.threads_mode='FIXED';sc.render.threads=2
sc.cycles.device='CPU';sc.cycles.samples=args.samples
sc.cycles.use_denoising=denoise
sc.cycles.max_bounces=6;sc.cycles.transparent_max_bounces=10
sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=3
sc.cycles.blur_glossy=.86;sc.cycles.sample_clamp_indirect=6
sc.cycles.caustics_reflective=False;sc.cycles.caustics_refractive=False
sc.render.resolution_x=args.sizes;sc.render.resolution_y=round(args.sizes*2/3);sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.render.use_persistent_data=True
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=args.exposure+(.27 if args.night else 0)
world=bpy.data.worlds.new('间接天光');world.use_nodes=True;sc.world=world
world.node_tree.nodes.get('Background').inputs[0].default_value=(.78,.86,1,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.025 if args.night else .21
names={'quilt':'ticking.jpg','oak':'wood_floor_diff_2k.jpg','oakR':'wood_floor_rough_1k.jpg','oakN':'wood_floor_nor_gl_2k.jpg','veneer':'veneer.jpg','veneerN':'smoked_walnut_veneer_nor_gl_1k.jpg','hide':'brown_leather_nor_gl_1k.jpg','skyline':'sky.jpg','street':'road.jpg'}
outside=('skyline','avenue','hills','facade','district','foliage','street')
names.update({k:k+'.jpg' for k in outside[1:-1]})
names['mist']='mist.jpg'
names['city']='city.png'
names['tide']='tide.jpg'
patterns=('milkOpal','oliveLeaf','oliveClay','oliveBark','ushak','marl','wineNap','ecruPin','indigoFlax','flaxPile','flaxThrow','breccia','murano','madderWool','studies','cordWeave','cordWrap','thread','travertine','cane','pinePrint','stoneware','leafVeins','linenFold','washi','woolKilim','mossVelvet','tickingStripe','oatThrow')
def image(k):
    path=base/(k+'.png') if k in patterns or k in ('city','roadGlow') else root/'src/maps'/names[k]
    im=bpy.data.images.load(str(path),check_existing=True)
    if k.endswith(('N','R')) or k=='hide' or k in patterns:im.colorspace_settings.name='Non-Color'
    return im
def v(x,y,z):return Vector((x,-z,y))
def place(obj,key):
    if key not in bpy.data.collections:
        c=bpy.data.collections.new(key);sc.collection.children.link(c)
    bpy.data.collections[key].objects.link(obj)
cache={}
def material(r,role):
    col=list(r['color']);t=r['tex'];rough=r['rough'];metal=r['metal'];alpha=r['opacity']
    key=(tuple(col),t,rough,metal,alpha,role,tuple(r.get('emission',[])),r.get('finish'))
    if key in cache:return cache[key]
    mat=bpy.data.materials.new(role or t or r['name'])
    cache[key]=mat
    mat.use_nodes=True
    nodes=mat.node_tree.nodes;link=mat.node_tree.links.new;nodes.clear()
    def node(kind,x,y):
        n=nodes.new('ShaderNode'+kind);n.location=(x,y);return n
    def texture(k,y=300,x=-900):
        a=node('TexImage',x,y);a.image=image(k)
        if k in outside:a.extension='EXTEND'
        return a.outputs[0]
    def mix(a,b,f):
        n=node('MixShader',385,300);n.inputs[0].default_value=f;link(a,n.inputs[1]);link(b,n.inputs[2]);return n.outputs[0]
    output=node('OutputMaterial',630,300)
    if role=='窗外' or role=='灯带':
        n=node('Emission',200,300)
        mat.cycles.emission_sampling='NONE' if role=='窗外' else 'AUTO'
        if role=='窗外':
            outcolor=texture(t)
            if t in ('facade','district','foliage'):
                scale=node('MapRange',-530,120);scale.inputs[1].default_value=55;scale.inputs[2].default_value=295
                scale.inputs[4].default_value=.29 if t=='district' else .55;scale.interpolation_type='SMOOTHSTEP'
                link(node('CameraData',-825,20).outputs['View Distance'],scale.inputs[0])
                blend=node('MixRGB',-240,270)
                link(scale.outputs[0],blend.inputs[0]);link(outcolor,blend.inputs[1])
                blend.inputs[2].default_value=(.48,.57,.65,1)
                outcolor=blend.outputs[0]
            if args.night:
                # Twilight tint is applied to the outside alone. The residential
                # windows sit on the actual building UVs and retain parallax.
                tint=node('MixRGB',-50,280);tint.blend_type='MULTIPLY'
                tint.inputs[0].default_value=1;tint.inputs[2].default_value=(.011,.024,.052,1)
                link(outcolor,tint.inputs[1]);outcolor=tint.outputs[0]
                if t in ('facade','avenue'):
                    add=node('MixRGB',90,460);add.blend_type='ADD';add.inputs[0].default_value=1
                    link(outcolor,add.inputs[1]);link(texture('city' if t=='facade' else 'roadGlow',620),add.inputs[2]);outcolor=add.outputs[0]
            link(outcolor,n.inputs[0]);n.inputs[1].default_value=col[0]*(1 if args.night else 1.37)
        else:
            n.inputs[0].default_value=(1,.56,.247,1);n.inputs[1].default_value=(10 if args.night else 4.5) if col[0]>.9 else 1
            if col[0]<.9:n.inputs[0].default_value=(*col,1)
        if t in ('avenue','skyline'):
            xy=node('SeparateXYZ',-760,0);link(node('TexCoord',-1050,-170).outputs['UV'],xy.inputs[0])
            def op(kind,a,b,x,y):
                f=node('Math',x,y);f.operation=kind
                for i,k in enumerate((a,b)):
                    if type(k)==float:f.inputs[i].default_value=k
                    else:link(k,f.inputs[i])
                return f.outputs[0]
            def edge(a,b,r,y):
                right=op('SUBTRACT',b,a,-520,y)
                dist=op('MINIMUM',a,right,-340,y)
                smooth=node('MapRange',-120,y);smooth.interpolation_type='SMOOTHSTEP'
                smooth.inputs['From Max'].default_value=r
                link(dist,smooth.inputs[0]);return smooth.outputs[0]
            fx=edge(xy.outputs[0],1. if t=='avenue' else .42,.095 if t=='avenue' else .117,-10)
            fy=edge(xy.outputs[1],1.,.145,-350)
            alpha=op('MULTIPLY',fx,fy,90,-140)
            q=node('MixShader',430,110);link(alpha,q.inputs[0]);link(node('BsdfTransparent',180,80).outputs[0],q.inputs[1]);link(n.outputs[0],q.inputs[2])
            link(q.outputs[0],output.inputs[0])
        else:link(n.outputs[0],output.inputs[0])
        return mat
    if role=='纱帘':
        a=node('BsdfTranslucent',0,530);a.inputs[0].default_value=(.72,.67,.56,1)
        b=node('BsdfTransparent',0,275)
        # Grazing folds and the double hem transmit less light than the
        # broad flats. The weave is also visible against a dark exterior.
        q=mix(a.outputs[0],b.outputs[0],.22)
        if r.get('finish')=='茶区细纱':
            uv=node('SeparateXYZ',-760,270)
            link(node('TexCoord',-950,260).outputs['UV'],uv.inputs[0])
            hem=node('Math',-480,270);hem.operation='GREATER_THAN'
            link(uv.outputs[1],hem.inputs[0]);hem.inputs[1].default_value=.03
            slope=node('MapRange',-475,495)
            link(node('LayerWeight',-790,500).outputs['Facing'],slope.inputs[0])
            slope.inputs[3].default_value=.48;slope.inputs[4].default_value=.11
            opacity=node('Math',-210,430);opacity.operation='MULTIPLY_ADD'
            link(slope.outputs[0],opacity.inputs[0]);link(hem.outputs[0],opacity.inputs[1])
            opacity.inputs[2].default_value=.075
            link(opacity.outputs[0],q.node.inputs[0])
        link(q,output.inputs[0]);return mat
    shader=node('BsdfPrincipled',0,300);s=shader.inputs
    if t in ('mist','tide'):link(texture(t),s['Base Color'])
    def normal(k,strength):
        n=node('NormalMap',-330,-270);link(texture(k,-260),n.inputs['Color'])
        n.inputs['Strength'].default_value=strength
        link(n.outputs[0],s['Normal'])
    if t in patterns:
        grain=texture(t)
        f=node('MixRGB',-490,300);f.blend_type='MULTIPLY';f.inputs[0].default_value=1
        link(grain,f.inputs[1]);f.inputs[2].default_value=(*col,1)
        link(f.outputs[0],s['Base Color'])
        if t not in ('travertine','pinePrint','breccia','murano','studies','milkOpal'):
            b=node('Bump',-365,0);b.inputs['Strength'].default_value=.38
            b.inputs['Distance'].default_value=.0004 if t=='oliveLeaf' else .0005 if t in ('marl','ecruPin','wineNap','thread','flaxPile','flaxThrow','indigoFlax') else .0022
            link(grain,b.inputs['Height']);link(b.outputs[0],s['Normal'])
    if t in ('ecruPin','wineNap','marl','ushak','mossVelvet'):
        s['Sheen Weight'].default_value=.19
        s['Sheen Roughness'].default_value=.58
    if 'emission' in r:
        e=node('MixRGB',-420,-380);e.blend_type='MULTIPLY';e.inputs[0].default_value=1
        e.inputs[1].default_value=(*r['emission'],1)
        if t in patterns:link(grain,e.inputs[2])
        else:e.inputs[2].default_value=(1,1,1,1)
        link(e.outputs[0],s['Emission Color']);s['Emission Strength'].default_value=(3.2 if args.night else .92)
        if r.get('finish')=='盆内洗树灯' and not args.night:s['Emission Strength'].default_value=.06
    if role=='橄榄绿油蜡皮':
        normal('hide',.18)
        s['Coat Weight'].default_value=.29;s['Coat Roughness'].default_value=.16
    if role=='深灰床垫':
        weave=texture('quilt')
        link(weave,s['Base Color'])
        bump=node('Bump',-365,0);bump.inputs['Strength'].default_value=.21;bump.inputs['Distance'].default_value=.0016
        link(weave,bump.inputs['Height']);link(bump.outputs[0],s['Normal'])
    if abs(rough-.283)<.0001 and metal==.34:
        col=[.48,.47,.43];rough=.235;metal=.51
    if role=='镜面':
        col=[.84,.845,.85];metal=1;rough=.026
    if role=='压花玻璃':
        a=node('TexNoise',-760,-36);a.inputs['Scale'].default_value=111
        link(node('TexCoord',-1030,-20).outputs['Object'],a.inputs['Vector'])
        a.inputs['Detail'].default_value=2.1
        a.inputs['Roughness'].default_value=.57
        mat_pattern=node('ValToRGB',-530,310)
        mat_pattern.color_ramp.elements[0].position=.28
        mat_pattern.color_ramp.elements[0].color=(.095,.089,.081,1)
        mat_pattern.color_ramp.elements[1].position=.69
        mat_pattern.color_ramp.elements[1].color=(.78,.73,.69,1)
        link(a.outputs[0],mat_pattern.inputs[0])
        link(mat_pattern.outputs[0],s['Base Color'])
        b=node('Bump',-365,0);b.inputs['Strength'].default_value=.44;b.inputs['Distance'].default_value=.009
        link(a.outputs[0],b.inputs['Height']);link(b.outputs[0],s['Normal']);s['Transmission Weight'].default_value=.61
        rough=.133;metal=.128
    if role=='黑晶屏':
        col=[.044,.047,.052];metal=1;rough=.042
    if role=='皮革':
        col=[.137,.052,.026];rough=.336;normal('hide',.19)
        # Variegated colour and roughness follow the same waxed hide.
        grain=node('TexNoise',-740,650);grain.inputs['Scale'].default_value=10
        grain.inputs['Detail'].default_value=5;grain.inputs['Roughness'].default_value=.59
        link(node('TexCoord',-995,660).outputs['Object'],grain.inputs['Vector'])
        shade=node('ValToRGB',-490,596)
        for e,at,c in zip(shade.color_ramp.elements,(.25,.75),((.106,.04,.018,1),(.173,.066,.032,1))):
            e.position=at;e.color=c
        link(grain.outputs[0],shade.inputs[0]);link(shade.outputs[0],s['Base Color'])
        gloss=node('Math',-240,650);gloss.operation='MULTIPLY_ADD'
        gloss.inputs[1].default_value=-.16;gloss.inputs[2].default_value=.416
        link(grain.outputs[0],gloss.inputs[0]);link(gloss.outputs[0],s['Roughness'])
        s['Coat Weight'].default_value=.18;s["Coat Roughness"].default_value=.245
    if r['kind']==1 and r['name'] in ('扶手外板','后框','承托底框'):
        normal('hide',.12)
        rough=.395
    if role=='灯芯':
        s['Emission Color'].default_value=(1,.67,.37,1);s['Emission Strength'].default_value=9 if args.night else .47
    if t=='veneer':col=[col[0]*.776,col[1]*.942,col[2]*1.117]
    if t in ('oak','veneer'):
        f=node('MixRGB',-490,300);f.blend_type='MULTIPLY';f.inputs[0].default_value=1
        link(texture(t),f.inputs[1]);f.inputs[2].default_value=(*col,1)
        link(f.outputs[0],s['Base Color'])
        normal(t+'N',.245 if t=='oak' else .166)
        if t=='oak':
            m=node('Math',-470,15);m.operation='MULTIPLY_ADD';m.inputs[1].default_value=.34;m.inputs[2].default_value=.165
            link(texture('oakR',30),m.inputs[0]);link(m.outputs[0],s['Roughness'])
            s['Coat Weight'].default_value=.09;s['Coat Roughness'].default_value=.275
    if role=='玻璃':
        rough=.074;metal=.29
    if role=='烟色玻璃':
        col=[.14,.084,.039];rough=.102;metal=.37
    if role=='乳胶漆':
        # Diffuse pigments absorb roughly twenty percent per bounce.
        col=[i*.815 for i in col]
        fine=node('TexNoise',-700,-30);fine.inputs['Scale'].default_value=430
        fine.inputs['Detail'].default_value=2
        link(node('TexCoord',-995,-30).outputs['Object'],fine.inputs[0])
        tooth=node('Bump',-365,0);tooth.inputs['Strength'].default_value=.21
        tooth.inputs['Distance'].default_value=.00023
        link(fine.outputs[0],tooth.inputs['Height']);link(tooth.outputs[0],s['Normal'])
    s['Base Color'].default_value=(*col,1);s['Roughness'].default_value=rough;s['Metallic'].default_value=metal
    mat.diffuse_color=(*col,1)
    if t=='oliveLeaf':
        # Thin pigments transmit a little warm light from the window.
        leaf=node('BsdfTranslucent',0,645)
        link(f.outputs[0],leaf.inputs[0])
        q=mix(shader.outputs[0],leaf.outputs[0],.11)
    elif role=='黑晶屏':
        q=mix(shader.outputs[0],node('BsdfDiffuse',100,565).outputs[0],.003)
    elif role in ('玻璃','烟色玻璃'):
        glass=node('BsdfTransparent',50,555)
        glass.inputs[0].default_value=(.94,.977,.96,1) if role=='玻璃' else (.98,.84,.68,1)
        q=mix(shader.outputs[0],glass.outputs[0],.88 if role=='玻璃' else .76)
    else:q=shader.outputs[0]
    link(q,output.inputs[0]);return mat
def region(r,mid):
    if r['kind'] in (6,10):return '暮林 · '+r['piece']
    if r['kind']==1:return '活动家具 · 皮沙发'
    if r['kind'] in (2,4,5):return '活动家具 · '+r.get('piece','窗边')
    if mid[1]>2.84 and mid[2]<1.08:return '二层 · 主卧'
    if mid[0]<-2.2 and mid[2]>4.04:return '一层 · 北卧'
    if mid[0]<-2.2 and mid[2]<-2.3:return '一层 · 洗衣阳台'
    if mid[0]<-2.2 and mid[2]<1.08:return '一层 · 次卧'
    if mid[0]<-4.1 and mid[2]>1.08:return '二层 · 卫浴' if mid[1]>2.85 else '一层 · 卫浴'
    if mid[0]<-2.21 and mid[2]>1.08:return '楼梯间'
    if mid[2]>5.24 and mid[0]<2.72:return '一层 · 厨房'
    if mid[0]>2.1:return '一层 · 玄关'
    if mid[2]>4.9:return '一层 · 厨房'
    if mid[2]<-2.39:return '一层 · 观景窗'
    return '一层 · 起居室'
door_parts=[]
with (base/'blender.bin').open('rb') as f:
 for i,r in enumerate(json.loads((base/'model.json').read_text())):
    nn=r['count'];nf=r['tris'];verts=np.fromfile(f,np.float32,nn*8).reshape((-1,8));idx=np.fromfile(f,np.uint32,nf*3)
    if r['kind'] in (3,7,8,9) or nn==0 or nf==0:continue
    isbg=r['tex'] in outside
    if r.get('light') and nn==4 and not isbg:continue
    if r['name'].startswith('圆茶几'):continue
    role=''
    if r['screen']:role='镜面' if '卫' in r['name'] or '镜' in r['name'] else '黑晶屏'
    elif isbg:role='窗外'
    elif r['opacity']<1:
        if r['opacity']==.813:role='压花玻璃'
        elif r['opacity']==.8:role='绿玻璃'
        elif r['opacity'] in (.52,.54):role='烟色玻璃'
        elif r['opacity']>=.58:role='纱帘'
        elif r['opacity']==.44:role='烟色玻璃'
        else:role='玻璃'
    elif r.get('light'):role='灯带'
    elif r.get('finish')=='橄榄绿油蜡皮':role=r['finish']
    elif r['name'] in ('翻卷扶手','绗缝座垫','绗缝靠背'):role='皮革'
    elif abs(r['color'][0]-1)<.01 and r['rough']==.2 and r['metal']==.05:role='灯芯'
    elif r['rough']==.91 and abs(r['color'][0]-.29177)<.0001:role='深灰床垫'
    elif min(r['color'])>.71 and r['rough']>.58:role='乳胶漆'
    pos=verts[:,[0,2,1]].copy(order='C');pos[:,1]*=-1
    center=(pos.min(axis=0)+pos.max(axis=0))*.5
    pos-=center
    mid=(center[0],center[2],-center[1])
    name=r['name'] if isbg else role or r['name'] or '构件'
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(nn)
    mesh.vertices.foreach_set('co',pos.ravel())
    mesh.loops.add(nf*3);mesh.loops.foreach_set('vertex_index',idx.view(np.int32))
    mesh.polygons.add(nf);mesh.polygons.foreach_set('loop_start',np.arange(0,nf*3,3,dtype=np.int32))
    mesh.update(calc_edges=True)
    uv=mesh.uv_layers.new()
    uv.data.foreach_set('uv',np.ascontiguousarray(verts[idx,6:8]).ravel())
    normals=verts[:,[3,5,4]].copy(order='C');normals[:,1]*=-1
    mesh.polygons.foreach_set('use_smooth',np.ones(nf,np.bool_))
    mesh.normals_split_custom_set_from_vertices(normals)
    ob=bpy.data.objects.new(name,mesh);ob.location=center
    if args.tall_cart and r.get('piece')=='玻璃杯与杯垫':ob.location.z+=.396
    if r['name']=='主卧房门':
        place(ob,'二层 · 卧室门扇')
        ob.hide_render=ob.hide_viewport=True;door_parts.append(ob)
    else:place(ob,'窗景' if isbg else region(r,mid))
    if r['kind']==10:
        layer=bpy.data.collections[region(r,mid)]
        layer.hide_render=layer.hide_viewport=True
    # Both carts are available as complete collections. Only one is on by default.
    if r['kind'] in (4,5):
        layer=bpy.data.collections[region(r,mid)]
        layer.hide_render=layer.hide_viewport=(r['kind']==4) != args.tall_cart
    mesh.materials.append(material(r,role))
    if isbg:ob.visible_shadow=False;ob.visible_diffuse=False
    if role in ('纱帘','玻璃','烟色玻璃'):ob.visible_shadow=False
print('Objects:',len(bpy.data.objects),flush=True)
def orient(ob,from_xyz,to_xyz):
    ob.location=v(*from_xyz);ob.rotation_euler=(v(*to_xyz)-ob.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,target,width,height,power,col=(.814,.918,1)):
    lamp=bpy.data.lights.new(name,'AREA');lamp.shape='RECTANGLE';lamp.size=width;lamp.size_y=height
    if args.night and name in ('南窗','洗衣区','厨房窗外日光','吧台窗','灶台窗','主卧景观窗','一层卧室窗','公卫右侧小窗','主卫采光','书桌窄窗'):
        power*=.022 if name!='厨房窗外日光' else 0
        col=(.27,.47,1)
    lamp.energy=power;lamp.color=col
    o=bpy.data.objects.new(name,lamp);place(o,'照明');orient(o,pos,target);o.visible_glossy=name in ('南窗','吊灯漫反射','茶桌灯','阅读灯');lamp.specular_factor=.71 if name in ('南窗','吊灯漫反射','茶桌灯','阅读灯','南窗斜阳') else 0
def bulb(name,pos,power,radius,col=(1,.54,.232)):
    lamp=bpy.data.lights.new(name,'POINT')
    lamp.energy=power;lamp.color=col;lamp.shadow_soft_size=radius
    obj=bpy.data.objects.new(name,lamp);obj.location=v(*pos);place(obj,'照明')
warm=(1,.595,.316) if args.night else (1,.802,.635)
# Light outside the diffuser, split by shade opening to prevent a glowing
# ring on the wood. A second source under the foliage casts branch shadows.
power=1.65 if args.night else .58
bulb('褶罩下口',(1.718,1.265,-1.89),4.1*power,.126)
bulb('褶罩上口',(1.718,1.652,-1.89),2.5*power,.095)
bulb('柜灯反照',(1.855,.688,1.529),2.3*power,.11)
bulb('乳玻璃下口',(1.66,.646,1.567),1.16*power,.104)
if args.night:
    # Small sources within the amber shades. Keep the ceiling bounce
    # distinct from the downward pool and soften the light on the plaster.
    for i in range(6):
        a=math.pi*i/3+.15
        bulb('琥珀灯芯',(math.cos(a)*.34,2.433,-.54+math.sin(a)*.34),.34,.054,(1,.49,.199))
    area('树下灯',(-1.18,.468,-1.60),(-1.215,1.47,-1.648),.085,.085,3.5,(1,.57,.20))
    area('叶影',(-.347,1.268,-1.014),(-1.34,1.705,-1.60),.16,.15,10.1,(1,.72,.41))
    area('茶区回光',(-.55,1.97,-2.067),(.325,.86,-2.85),.82,.38,9.9,warm)
    area('阅读灯',(1.47,1.44,-1.737),(1.48,.79,-.501),.34,.29,5.1,warm)
    area('柜面漫反射',(1.53,.825,1.528),(1.37,.74,.96),.24,.19,1.76,warm)
    area('茶桌灯',(.62,2.48,-2.77),(.4,.785,-3.09),.32,.24,9.8,warm)
    area('茶桌上方',(-.64,2.487,-2.85),(.19,.744,-2.926),.126,.126,4.0,warm)
    area('吊灯漫反射',(0,2.253,-.54),(1.47,.73,-.48),.9,.83,12.9,warm)
else:
    # Late afternoon sun, projected through the actual balcony and window.
    area('南窗斜阳',(2.01,4.86,-10),(-.23,0,0),.161,.161,3120,(1,.733,.454))
area('茶水柜暗槽',(1.818,1.455,-3.255),(1.672,.88,-3.255),.061,.723,.68 if args.night else .45,warm)
area('南窗',(-.04,1.39,-3.977),(-.04,1.13,-1),2.76,2.12,116)
area('洗衣区',(-3.67,1.32,-4.08),(-3.67,1.14,-2),2.95,2.15,226)
area('灶台窗',(1.635,1.63,8.14),(1.635,1.12,5),.98,1.30,138)
area('吧台窗',(-.4875,1.54,8.59),(-.4875,1.18,5),1.31,1.48,207)
# 窄角度日光从窗外射入，窗间墙与窗扇决定光斑的落点。
area('厨房窗外日光',(3.94,5.594,14.38),(-1.36,1.01,7.30),.19,.19,1630,(1,.837,.664))
area('吊顶反射',(0,2.49,.43),(0,.06,.44),2.5,4.3,15 if args.night else 13,warm)
area('餐厅反射',(0,2.28,3.92),(0,.06,3.93),3.33,1.61,11 if args.night else 23,warm)
area('主卧景观窗',(-4.13,4.19,-4.88),(-4.13,4.12,-2),2.63,2.16,265)
area('一层卧室窗',(-4.22,1.46,9.15),(-4.22,1.13,6),2.21,1.57,204)
for x,y,z,powr in [(-4.03,2.36,-.55,26),(-4.1,2.34,6.1,25),(-4.1,5.31,-1.28,33),(-3.2,5.40,2.7,62),(-4.95,2.44,1.86,10),(-5.08,2.44,3.11,14),(-5.105,5.276,2.51,16),(3.08,2.29,4.46,13)]:
    area('顶灯',(x,y,z),(x,y-1,z+.01),.97,.92,powr,warm)
area('梯间反射',(-3.69,2.53,1.325),(-3.68,.8,3.11),.76,.49,18,(1,.948,.907))
area('踏步反射',(-3.58,1.62,1.29),(-3.64,.65,2.47),.46,.46,8.0,(.88,.925,1))
area('转角反射',(-3.621,3.69,2.62),(-3.68,1.2,3.01),.8,1.15,21,warm)
area('楼梯下反射',(-2.74,2.03,2.08),(-2.74,.71,2.46),.54,.50,5,warm)
area('公卫右侧小窗',(-6.12,1.674,2.643),(-4.68,1.60,2.643),.43,.973,38)
area('主卫采光',(-6.12,4.504,2.643),(-4.68,4.43,2.643),.43,.973,38)
area('梯厅筒灯反射',(-4.16,5.26,.42),(-4.16,4.23,.43),.76,.5,10,warm)
area('书桌窄窗',(-6.05,1.58,5.20),(-5.15,1.47,5.20),.44,1.22,14)
positions={
 'living':((-1.60,1.23,2.35),(.844,1.075,-.345),17.7),
 'cabinet':((.16,.91,2.33),(1.681,.437,1.715),30.5),
 'teasink':((.766,1.567,-2.771),(1.727,1.018,-3.263),31),
 'olive':((-.029,1.445,-.81),(-1.287,1.338,-1.66),45),
 'hide':((.053,1.07,-1.698),(1.422,.634,-.556),45),
 'kitchen':((-.84,1.414,.42),(.235,.748,3.643),21.6),
 'table':((-1.232,1.315,-2.48),(.272,.866,-2.975),25.8),
 'tea':((-.744,1.195,-2.479),(.234,.785,-2.894),31.7),
 'sink':((1.193,1.49,5.325),(2.047,1.022,7.514),18.8),
 'sofa':((-1.745,1.17,.055),(1.28,.872,.04),21.9),
 'drum':((-.27,.857,-1.24),(1.27,.503,-1.603),29.4),
 'side':((-.73,1.042,.258),(1.265,.878,1.039),25.5),
 'media':((.848,1.201,.50),(-1.29,.84,-.456),18.3),
 'wc':((-4.45,1.54,2.482),(-5.77,1.358,3.19),15.4),
 'under':((-2.818,1.365,1.203),(-2.984,1.09,2.765),16.8),
 'pegboard':((-3.875,1.41,8.044),(-4.036,1.149,4.575),23.2),
 'stairs':((-2.41,1.37,1.16),(-3.975,1.04,2.236),14.4),
 'entry':((1.32,1.4,4.17),(3.58,1.16,4.59),16.5),
 'master':((-3.32,4.4,-.18),(-4.26,3.96,-3.5),16.6),
 'laundry':((-1.69,1.47,-3.17),(-5.6,1.13,-3.14),17.4),
 'view':((-.76,1.46,-3.53),(.19,1.18,1.05),18.8),
 'bed1':((-3.06,1.41,.77),(-4.30,1.08,-1.94),15.4),
 'bed2':((-2.67,1.409,4.855),(-4.45,1.038,6.568),16.8),
 'desk':((-3.208,1.31,7.15),(-5.185,.926,5.235),20.3),
 'landing':((-3.43,4.43,-.98),(-4.79,4.21,.875),18.4),
 'reverse':((-5.04,4.32,.548),(-3.28,3.954,.473),19.5),
 'door':((-3.32,4.37,.53),(-5.45,3.42,.29),20.4),
 'fridge':((.82,1.44,4.54),(-1.64,1.22,6.257),15.62),
 'corner':((.412,1.393,4.744),(-1.44,1.183,6.171),23.2),
 'avenue':((-.54,1.49,-2.38),(-.23,1.13,-5.52),26.5)}
cameras={}
for name,(pos,target,lens) in positions.items():
    d=bpy.data.cameras.new(name);d.lens=lens;d.clip_start=.015;d.clip_end=1800
    cam=bpy.data.objects.new(name,d);orient(cam,pos,(target[0],pos[1],target[2]));d.shift_y=(target[1]-pos[1])/math.hypot(target[0]-pos[0],target[2]-pos[2])*d.lens/36;place(cam,'机位');cameras[name]=cam
sc.camera=cameras['living']
if args.save:
    bpy.context.preferences.filepaths.save_version=0
    sc.render.threads_mode='AUTO';sc.cycles.samples=128;sc.cycles.use_denoising=True
    sc.render.resolution_x=1920;sc.render.resolution_y=1280
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Residence.blend'),compress=True)
    sc.render.threads_mode='FIXED';sc.render.threads=2;sc.cycles.use_denoising=denoise;sc.cycles.samples=args.samples
    sc.render.resolution_x=args.sizes;sc.render.resolution_y=round(args.sizes*2/3)
if oidn and not denoise:
    sc.view_layers[0].cycles.denoising_store_passes=True
    sc.use_nodes=True;tree=sc.node_tree;tree.nodes.clear();layers=tree.nodes.new('CompositorNodeRLayers')
    comp=tree.nodes.new('CompositorNodeComposite');tree.links.new(layers.outputs[0],comp.inputs[0])
    outputs=tree.nodes.new('CompositorNodeOutputFile');outputs.format.file_format='OPEN_EXR'
    outputs.format.color_mode='RGB';outputs.format.color_depth='16';outputs.file_slots.clear()
    for key,identifier in [('hdr','Image'),('alb','Denoising Albedo'),('nrm','Denoising Normal')]:
        outputs.file_slots.new(key);tree.links.new(layers.outputs[identifier],outputs.inputs[key])
def filter_render(dest,tmp):
    app=[str(oidn),'--threads','1','-d','cpu']
    for k in ('hdr','alb','nrm'):
        src=tmp/(k+'0001.exr');img=bpy.data.images.load(str(src));img.colorspace_settings.name='Non-Color'
        w,h=img.size;buf=np.empty(w*h*4,dtype='f');img.pixels.foreach_get(buf)
        bpy.data.images.remove(img)
        n=tmp/(k+'.pfm')
        with n.open('wb') as file:
            file.write(('PF\n%d %d\n-1.0\n'%(w,h)).encode())
            buf.reshape(-1,4)[:,:3].tofile(file)
        app+=['--'+k,str(n)]
    pfm=tmp/'result.pfm'
    subprocess.run(app+['-o',str(pfm)],check=True)
    with pfm.open('rb') as file:
        for _ in range(3):file.readline()
        data=np.fromfile(file,np.float32).reshape(-1,3)
    rgba=np.ones((w*h,4),np.float32);rgba[:,:3]=data
    pic=bpy.data.images.new('Cycles',width=w,height=h,float_buffer=True)
    pic.pixels.foreach_set(rgba.ravel());pic.update();pic.save_render(str(dest),scene=sc)
    bpy.data.images.remove(pic)
for name in filter(bool,args.views.split(',')):
    cam=cameras[name];sc.camera=cam
    for ob in door_parts:ob.hide_viewport=ob.hide_render=name!='reverse'
    outfile=out/(args.tag+name+'.png');sc.render.filepath=str(outfile)
    if oidn and not denoise:
        temp=out/('render_'+str(os.getpid()));temp.mkdir(exist_ok=True)
        outputs.base_path=str(temp)
        bpy.ops.render.render()
        filter_render(outfile,temp)
        shutil.rmtree(temp)
    else:bpy.ops.render.render(write_still=True)
    print('Finished:',outfile,flush=True)
