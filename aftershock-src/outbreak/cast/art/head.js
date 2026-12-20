// Last Ride Out, head. Original pigment, detail and surface response.
// No @diagnostic stands on a function here: Safari 26 refuses the program for
// it, and Spawn's own word over each text says the same for all browsers.
import {maps} from './outfit.js';
export const textures={castFiber:maps.castFiber,castInfected:maps.castInfected,castMakeup:maps.castMakeup,castMakeupMask:maps.castMakeupMask,castUnderstudy:maps.castUnderstudy,castUnderstudyMask:maps.castUnderstudyMask};
export const surface=`
fn portraitfiberField(uv:vec2f)->vec4f{
 let x=dpdx(uv)+dpdyFine(dpdxFine(uv)-dpdx(uv));
 let y=dpdy(uv);
 return vec4f(textureSampleGrad(castFiber,repeatSampler,uv,0,x,y).a,
              textureSampleGrad(castFiber,repeatSampler,uv,1,x,y).a,
              textureSampleGrad(castFiber,repeatSampler,uv,2,x,y).a,
              textureSampleGrad(castFiber,repeatSampler,uv,3,x,y).a);
}
fn portraitinjuryMap(uv:vec2f)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleGrad(castMakeup,repeatSampler,p,dpdx(p)+dpdyFine(dpdxFine(p)-dpdx(p)),dpdy(p));return vec4f(ink.rgb,textureSampleGrad(castMakeupMask,repeatSampler,p,dpdx(p)+dpdyFine(dpdxFine(p)-dpdx(p)),dpdy(p)).r);}
fn portraitmap(uv:vec2f)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleGrad(castInfected,repeatSampler,p,dpdx(p)+dpdyFine(dpdxFine(p)-dpdx(p)),dpdy(p));return ink;}
fn portraitmapGrad(uv:vec2f,dx:vec2f,dy:vec2f)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleGrad(castInfected,repeatSampler,p,dx*flip,dy*flip);return ink;}
fn portraitunderstudyGrad(uv:vec2f,dx:vec2f,dy:vec2f)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleGrad(castUnderstudy,repeatSampler,p,dx*flip,dy*flip);return vec4f(ink.rgb,textureSampleGrad(castUnderstudyMask,repeatSampler,p,dx*flip,dy*flip).r);}
// The brow uses the first two planes. The skin and iris only need the
// last two, the adjacent slices of Last Light's tissue noise.
fn portraitFiberPair(uv:vec2f,level:f32,first:i32)->vec2f{
 return vec2f(textureSampleLevel(castFiber,repeatSampler,uv,first,level).a,
              textureSampleLevel(castFiber,repeatSampler,uv,first+1,level).a);
}
fn portraitmapLevel(uv:vec2f,level:f32)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleLevel(castInfected,repeatSampler,p,level);return ink;}
fn portraitunderstudyLevel(uv:vec2f,level:f32)->vec4f{let p=vec2f(uv.x,1.-uv.y);let flip=vec2f(1.,-1.);let ink=textureSampleLevel(castUnderstudy,repeatSampler,p,level);return vec4f(ink.rgb,textureSampleLevel(castUnderstudyMask,repeatSampler,p,level).r);}
var<private> bodyFaceplate_1: vec4<f32>;
var<private> bodyFacetintSkin_1: vec4<f32>;
var<private> bodyFacerecovery_1: vec4<f32>;
var<private> bodyFaceskinTravel_1: vec3<f32>;
var<private> bodyFaceheadPoint_1: vec4<f32>;

var<private> bodyFacevMapUv_1: vec2<f32>;
var<private> bodyFacevColor_1: vec3<f32>;

var<private> bodyFacevViewPosition_1: vec3<f32>;

var<private> bodyFacefibers_1: vec3<f32>;
var<private> bodyFaceskyPoint_1: vec3<f32>;
var<private> bodyFacesurfaceN_1: vec3<f32>;
var<private> bodyFacesunView_1: vec3<f32>;
var<private> bodyFacesunBeam_1: vec3<f32>;
var<private> bodyFaceworldY_1: vec3<f32>;
var<private> bodyFacepigment_4: vec4<f32>;
var<private> bodyFacereliefN: vec4<f32>;
var<private> bodyFaceplane_1: vec4<f32>;
var<private> bodyFaceresponse: vec4<f32>;
var<private> bodyFaceemission: vec4<f32>;
var<private> bodyFaceglint_1: vec4<f32>;

fn bodyFaceskinNormalvf3vf3f1f1vf3_(n: ptr<function, vec3<f32>>, p: ptr<function, vec3<f32>>, height: ptr<function, f32>, region: ptr<function, f32>, plane: ptr<function, vec3<f32>>) -> vec3<f32> {
    var gradient: vec3<f32>;
    var scale: f32;
    let _e976 = (*p);
    let _e977 = (dpdx(_e976)+dpdyFine(dpdxFine(_e976)-dpdx(_e976)));
    let dx: vec3<f32> = _e977;
    let _e979 = -dpdy((*p));
    let dy: vec3<f32> = _e979;
    let r: vec3<f32> = cross(dy, (*n));
    let s: vec3<f32> = cross((*n), dx);
    let det: f32 = dot(dx, r);
    let _e989 = r;
    let _e990 = (*height);
    let _e991 = (dpdx(_e990)+dpdyFine(dpdxFine(_e990)-dpdx(_e990)));
    let _e993 = s;
    let _e995 = -dpdy((*height));
    gradient = ((_e989 * _e991) + (_e993 * _e995));
    scale = (sign(det) / max(0.0000000001f, abs(det)));
    let _e1004 = (*n);
    (*plane) = _e1004;
    let _e1005 = r;
    let _e1006 = (*n);
    let _e1007 = bodyFaceskinTravel_1;
    let _e1008 = (dpdx(_e1007)+dpdyFine(dpdxFine(_e1007)-dpdx(_e1007)));
    let _e1011 = s;
    let _e1012 = (*n);
    let _e1014 = -dpdy(bodyFaceskinTravel_1);
    let shift: vec3<f32> = ((_e1005 * dot(_e1006, _e1008)) + (_e1011 * dot(_e1012, _e1014)));
    let front: f32 = (smoothstep(0.013f, 0.061f, bodyFaceheadPoint_1[2u]) * (1f - smoothstep(0.022f, 0.061f, bodyFaceheadPoint_1[1u])));
    let eye: f32 = ((1f - smoothstep(0.006f, 0.02f, abs(bodyFaceheadPoint_1[1u]))) * (1f - smoothstep(0.012f, 0.022f, abs((abs(bodyFaceheadPoint_1[0u]) - 0.034f)))));
    let face: f32 = (((front * (1f - (0.93f * eye))) * smoothstep(-0.41f, 0f, (*region))) * (1f - smoothstep(0.1f, 0.7f, (*region))));
    let span: f32 = (dot(shift, shift) + (det * det));
    let _e1058 = (*n);
    let _e1059 = face;
    let _e1061 = shift;
    let _e1063 = det;
    let _e1065 = span;
    (*plane) = normalize((_e1058 - ((_e1061 * (0.589f * _e1059)) * (sign(_e1063) * inverseSqrt(max(_e1065, 0.000000000000000000000001f))))));
    return normalize(((*plane) - (gradient * (0.00047f * scale))));
}

fn bodyFacehairPartvf3f1f1_(h: ptr<function, vec3<f32>>, side: ptr<function, f32>, tone: ptr<function, f32>) -> f32 {
    return (((((*h)[0u] * (*side)) - (0.022f + (0.014f * (*tone)))) - (0.133f * (*h)[2u])) + (0.0029f * sin(((*h)[2u] * 72f))));
}

fn bodyFacefringeDirectionvf3_(h_1: ptr<function, vec3<f32>>) -> vec2<f32> {
    var x: f32;
    var lift: f32;
    x = abs(((*h_1)[0u] + 0.014f));
    lift = (0.012f * smoothstep(0f, 0.023f, x));
    return vec2<f32>((((((*h_1)[1u] + (0.53f * x)) - lift) - (0.28f * (*h_1)[2u])) + (0.0014f * sin(((x * 114f) + (39f * (*h_1)[1u]))))), (x + (0.36f * (*h_1)[2u])));
}

fn bodyFacecombDirectionvf3f1f1_(h_2: ptr<function, vec3<f32>>, side_1: ptr<function, f32>, tone_1: ptr<function, f32>) -> vec2<f32> {
    var x_1: f32;
    var param: vec3<f32>;
    var param_1: f32;
    var param_2: f32;
    var rear: f32;
    var layer: f32;
    var nape: f32;
    x_1 = ((*h_2)[0u] * (*side_1));
    param = (*h_2);
    param_1 = (*side_1);
    param_2 = (*tone_1);
    let _e980 = bodyFacehairPartvf3f1f1_((&param), (&param_1), (&param_2));
    let pole: f32 = _e980;
    let arch: f32 = sqrt(((pole * pole) + 0.000033f));
    let wave: f32 = ((0.0017f * sin((((51f * x_1) + (21f * (*h_2)[2u])) + (31f * (*h_2)[1u])))) + (0.0009f * sin((((101f * (*h_2)[2u]) - (36f * (*h_2)[1u])) + (29f * x_1)))));
    rear = smoothstep(0.031f, 0.104f, -((*h_2)[2u]));
    let roll: f32 = smoothstep(0.038f, 0.128f, (*h_2)[1u]);
    layer = (((((0.89f * arch) - ((0.22f + (0.24f * roll)) * (*h_2)[1u])) + (0.4f * (*h_2)[2u])) + wave) + (((0.122f * x_1) * roll) * (1f - rear)));
    nape = (((((0.96f * abs(((x_1 - 0.01f) + (0.15f * (*h_2)[1u])))) - (0.19f * (*h_2)[1u])) + (0.23f * (*h_2)[2u])) + wave) + (0.002f * sin(((48f * (*h_2)[1u]) - (21f * x_1)))));
    return vec2<f32>(mix(layer, nape, rear), (((*h_2)[1u] - (0.78f * (*h_2)[2u])) - (0.36f * x_1)));
}

fn bodyFacetissueNoisevf3_(p_1: ptr<function, vec3<f32>>) -> f32 {
    var f: vec3<f32>;
    var layers: vec2<f32>;
    f = fract((*p_1));
    f = ((f * f) * (vec3(3f) - (f * 2f)));
    let cell: vec3<f32> = floor((*p_1));
    let at: vec2<f32> = ((cell.xy + (vec2<f32>(37f, 17f) * cell[2u])) + f.xy);
    let _e985 = at;
    layers = portraitFiberPair((_e985 + .5)/256.,0.,2);
    return (mix(layers[0u], layers[1u], f[2u]) - 0.5f);
}

fn bodyFacelongLocksvf2f1f1f1f1_(chart: ptr<function, vec2<f32>>, pigment: ptr<function, f32>, shade: ptr<function, f32>, section: ptr<function, f32>, height_1: ptr<function, f32>) -> vec3<f32> {
    var q: vec2<f32>;
    var light: f32;
    var uv: vec2<f32>;
    var scalp: f32;
    var tone_2: f32;
    var phi_507_: bool;
    if ((*section) < 2.14f) {
        q = vec2<f32>(((*chart)[0u] + (0.031f * sin(((*chart)[1u] * 12.56637f)))), (*chart)[1u]);
        let _e996 = q;
        let _e998 = portraitfiberField((_e996 * vec2<f32>(1f, 1f)));
        let knot: vec2<f32> = _e998.xy;
        q[0u] = (q[0u] + ((0.014f * (knot[0u] - 0.47f)) + (0.028f * sin((6.283185f * (q[1u] + q[0u]))))));
        let _e1017 = q;
        let _e1019 = portraitfiberField((_e1017 * vec2<f32>(3f, 1f)));
        let lock: vec2<f32> = _e1019.xy;
        let _e1022 = lock[0u];
        let _e1027 = knot[0u];
        (*height_1) = ((0.503f + (0.21f * (_e1022 - 0.47f))) + (0.18f * (_e1027 - 0.47f)));
        light = (((1.36f + (0.97f * (lock[0u] - 0.47f))) + (0.76f * (knot[0u] - 0.47f))) + (0.3f * (knot[1u] - 0.39f)));
        return ((vec3<f32>(1f, 0.853f, 0.746f) * ((*pigment) * (*shade))) * max(0.48f, light));
    }
    uv = ((*chart) * vec2<f32>(5.73f, 1.87f));
    let _e1055 = uv;
    let _e1057 = portraitfiberField((_e1055 * vec2<f32>(0.244f, 0.44f)));
    let clump: vec4<f32> = _e1057;
    uv[0u] = (uv[0u] + ((0.011f * (clump[0u] - 0.48f)) + (0.008f * sin(((11f * (*chart)[1u]) + (39f * (*chart)[0u]))))));
    let _e1076 = uv;
    let _e1077 = portraitfiberField(_e1076);
    let fine: vec4<f32> = _e1077;
    let bunch: f32 = (clump[0u] - 0.48f);
    let shaft: f32 = (fine[0u] - 0.47f);
    let fringe: f32 = (abs(((*section) - 2.32f)) * 6.45f);
    let contour: f32 = ((((*chart)[1u] + (0.097f * bunch)) + (0.214f * shaft)) + (0.081f * (clump[1u] - 0.41f)));
    let fray: f32 = (((fringe + (0.134f * (fine[1u] - 0.39f))) - (0.46f * shaft)) - (0.26f * bunch));
    let _e1114 = (contour < 0.048f);
    phi_507_ = _e1114;
    if !(_e1114) {
        phi_507_ = (fray > (0.91f - (0.21f * (1f - smoothstep(0.09f, 0.26f, (*chart)[1u])))));
    }
    let _e1125 = phi_507_;
    if _e1125 {
        discard;
    }
    let part: f32 = (1f - (*chart)[1u]);
    let edge: f32 = abs(((*chart)[0u] - 0.5f));
    if ((((edge + (0.016f * shaft)) + (0.009f * bunch)) + (0.008f * (fine[1u] - 0.4f))) < (0.008f - (0.006f * smoothstep(0.41f, 0.72f, part)))) {
        discard;
    }
    let seam: f32 = (1f - smoothstep(0.108f, 0.252f, edge));
    let ridge: f32 = ((1f - smoothstep(0.001f, 0.086f, ((part + (0.046f * bunch)) + (0.031f * shaft)))) * seam);
    scalp = ((1f - smoothstep(0f, 0.011f, ((((part + (0.017f * shaft)) + (0.042f * bunch)) + (0.021f * (fine[1u] - 0.39f))) + 0.003f))) * seam);
    let roots: f32 = (1f - smoothstep(0.047f, 0.375f, part));
    tone_2 = (((1.355f + (1.83f * shaft)) + (1.41f * bunch)) + (0.42f * (fine[1u] - 0.38f)));
    let _e1195 = (*pigment);
    let _e1199 = (*pigment);
    (*pigment) = (_e1199 + (0.047f * (1f - smoothstep(0.095f, 0.273f, _e1195))));
    tone_2 = (tone_2 * (((1f - (0.169f * roots)) - (0.169f * ridge)) - (0.23f * fringe)));
    let _e1212 = shaft;
    let _e1215 = bunch;
    let _e1218 = scalp;
    (*height_1) = (((0.54f + (0.289f * _e1212)) + (0.154f * _e1215)) + (0.031f * _e1218));
    return ((vec3<f32>(1f, 0.864f, 0.753f) * ((max(0.48f, tone_2) * (*pigment)) * (*shade))) + (vec3<f32>(0.091f, 0.066f, 0.056f) * scalp));
}

fn bodyFacecomplexionvf3vf4vf3vf3vf2f1f1vf3f1f1f1_(source: ptr<function, vec3<f32>>, mask: ptr<function, vec4<f32>>, regions: ptr<function, vec3<f32>>, localPoint: ptr<function, vec3<f32>>, atlas: ptr<function, vec2<f32>>, cover: ptr<function, f32>, closure: ptr<function, f32>, light_1: ptr<function, vec3<f32>>, wet: ptr<function, f32>, relief: ptr<function, f32>, thin: ptr<function, f32>) -> vec3<f32> {
    var shade_1: f32;
    var albedo: vec3<f32>;
    var param_3: vec2<f32>;
    var param_4: f32;
    var param_5: f32;
    var param_6: f32;
    var param_7: f32;
    var flesh: vec3<f32>;
    var rim: f32;
    var q_1: vec2<f32>;
    var bed: vec3<f32>;
    var param_8: vec3<f32>;
    var stipple: f32;
    var local: f32;
    var param_9: vec3<f32>;
    var local_1: f32;
    var param_10: vec3<f32>;
    var param_11: vec3<f32>;
    var param_12: vec3<f32>;
    var param_13: vec3<f32>;
    var param_14: vec3<f32>;
    var param_15: vec3<f32>;
    var param_16: vec3<f32>;
    var local_2: f32;
    var param_17: vec3<f32>;
    var local_3: f32;
    var param_18: vec3<f32>;
    var phi_814_: bool;
    var phi_977_: bool;
    var phi_1540_: bool;
    if ((*regions)[0u] > 4f) {
        let value: f32 = ((*source)[1u] / max(0.05f, (*source)[0u]));
        shade_1 = (((*regions)[1u] * (*regions)[2u]) * (0.798f + (0.914f * value)));
        let _e1077 = (*atlas)[0u];
        let _e1078 = (abs(dpdx(_e1077)+dpdyFine(dpdxFine(_e1077)-dpdx(_e1077)))+abs(dpdy(_e1077)));
        let comb: f32 = clamp((1f - (95f * _e1078)), 0f, 1f);
        let shaft_1: f32 = sin(((4523f * (*atlas)[0u]) + (2.2f * sin((81f * (*atlas)[1u])))));
        let ribbon: f32 = sin((((618f * (*atlas)[0u]) + (3.1f * sin((21f * (*atlas)[1u])))) + ((*regions)[1u] * 16f)));
        shade_1 = (shade_1 * (0.987f + (((0.21f * shaft_1) + (0.132f * ribbon)) * comb)));
        (*light_1) = vec3<f32>(0f, 0f, 0f);
        (*thin) = 0f;
        (*wet) = 0.058f;
        let _e1116 = value;
        (*relief) = (0.48f + (0.063f * _e1116));
        return pow((vec3<f32>(1f, 0.913f, 0.835f) * shade_1), vec3<f32>(2.2f, 2.2f, 2.2f));
    }
    let _e1124 = ((*regions)[0u] > 1.95f);
    phi_814_ = _e1124;
    if _e1124 {
        phi_814_ = ((*regions)[0u] < 2.5f);
    }
    let _e1129 = phi_814_;
    if _e1129 {
        param_3 = (*atlas);
        param_4 = (*regions)[1u];
        param_5 = (*regions)[2u];
        param_6 = (*regions)[0u];
        let _e1137 = bodyFacelongLocksvf2f1f1f1f1_((&param_3), (&param_4), (&param_5), (&param_6), (&param_7));
        let _e1138 = param_7;
        (*relief) = _e1138;
        albedo = _e1137;
        (*light_1) = vec3<f32>(0f, 0f, 0f);
        let _e1139 = (*relief);
        (*wet) = (0.163f + (0.197f * (_e1139 - 0.54f)));
        (*thin) = 0f;
        return pow(albedo, vec3<f32>(2.2f, 2.2f, 2.2f));
    }
    let back: f32 = clamp((*regions)[0u], 0f, 1f);
    let film: f32 = ((*mask)[2u] * (1f - back));
    let melanin: f32 = (step((*atlas)[1u], 0.5f) * (1f - step(0.5f, (*atlas)[0u])));
    let grey: f32 = (step(0.5f, (*atlas)[1u]) * (1f - step(0.5f, (*atlas)[0u])));
    let scalp_1: vec3<f32> = mix(vec3<f32>(0.647f, 0.523f, 0.476f), vec3<f32>(0.466f, 0.351f, 0.303f), vec3(melanin));
    let hair: vec3<f32> = mix(vec3<f32>(0.107f, 0.083f, 0.072f), vec3<f32>(0.415f, 0.384f, 0.356f), vec3(grey));
    flesh = mix((*source), mix(scalp_1, hair, vec3(clamp((*regions)[1u], 0f, 1f))), vec3(back));
    flesh = max(vec3<f32>(0.009f, 0.009f, 0.009f), (flesh * (*regions)[2u]));
    let _e1192 = (*mask)[1u];
    let _e1193 = back;
    (*wet) = (_e1192 * (1f - _e1193));
    let _e1197 = (*mask)[0u];
    let _e1198 = back;
    let _e1200 = film;
    (*thin) = (mix(_e1197, 0.32f, _e1198) - (_e1200 * 1.48f));
    let _e1203 = (*localPoint);
    let _e1204 = (abs(dpdx(_e1203)+dpdyFine(dpdxFine(_e1203)-dpdx(_e1203)))+abs(dpdy(_e1203)));
    let footprint: f32 = length(_e1204);
    let farEye: f32 = smoothstep(0.00084f, 0.004f, footprint);
    let _e1208 = film;
    let _e1210 = (*mask)[0u];
    let _e1212 = (*source);
    let _e1213 = (*source);
    let _e1217 = farEye;
    (*light_1) = (((vec3<f32>(0.014f, 0.019f, 0.021f) + ((_e1212 * _e1213) * 0.061f)) + (vec3<f32>(0.031f, 0.044f, 0.048f) * _e1217)) * (_e1208 * _e1210));
    flesh = mix(flesh, (flesh * vec3<f32>(0.99f, 1.04f, 1.061f)), vec3(film));
    let _e1228 = (*mask)[3u];
    let _e1229 = back;
    (*relief) = mix(_e1228, 0.5f, _e1229);
    let _e1233 = ((*regions)[1u] > 1.1f);
    phi_977_ = _e1233;
    if _e1233 {
        phi_977_ = ((*regions)[0u] < 0.1f);
    }
    let _e1238 = phi_977_;
    if _e1238 {
        rim = clamp((((*regions)[1u] - 1.15f) * 1.695f), 0f, 1f);
        let _e1244 = rim;
        (*thin) = (0.37f + (0.62f * _e1244));
        let _e1247 = rim;
        (*wet) = (0.037f + (0.117f * _e1247));
        flesh = (flesh * mix(vec3<f32>(0.954f, 0.983f, 1f), vec3<f32>(1.099f, 0.965f, 0.917f), vec3(rim)));
    } else {
        if (abs((*localPoint)[0u]) > 0.046f) {
            q_1 = (((*localPoint).zy + vec2<f32>(0.012f, 0.019f)) * vec2<f32>(58f, 31f));
            q_1[0u] = (q_1[0u] + (0.23f * q_1[1u]));
            flesh = (flesh * (0.826f + (0.174f * smoothstep(0.31f, 1.27f, dot(q_1, q_1)))));
        }
    }
    let dry: f32 = (((1f - film) * (1f - (*wet))) * (1f - back));
    let h_3: vec3<f32> = (*localPoint);
    let x_2: f32 = abs(h_3[0u]);
    let face_1: f32 = smoothstep(0.012f, 0.064f, h_3[2u]);
    let temple: f32 = (1f - smoothstep(0.018f, 0.078f, x_2));
    let bridge: f32 = ((temple * face_1) * (1f - smoothstep(0.018f, 0.062f, abs((h_3[1u] + 0.011f)))));
    let cheek: f32 = ((face_1 * (1f - smoothstep(0.002f, 0.041f, abs((h_3[1u] + 0.025f))))) * smoothstep(0.012f, 0.042f, x_2));
    let brow: f32 = (face_1 * smoothstep(0.008f, 0.052f, h_3[1u]));
    let wash: f32 = ((dry * (1f - smoothstep(0.12f, 0.26f, ((*source)[0u] - (1.19f * (*source)[1u]))))) * (1f - smoothstep(0.32f, 0.79f, (*cover))));
    let shadow: f32 = (smoothstep(0.12f, 0.41f, (*source)[0u]) * (1f - smoothstep(0.43f, 0.76f, (*source)[0u])));
    let side_2: f32 = (clamp((h_3[0u] * 24f), -1f, 1f) * ((2f * bodyFacerecovery_1[1u]) - 1f));
    let cheekbone: f32 = (cheek * smoothstep(-0.043f, -0.017f, (h_3[1u] + (0.005f * side_2))));
    // Raised, waxy planes catch the key. Shade the individual hollows
    // once, in portraitHollows, where the actual eye and jaw fits are known.
    flesh *= 1. + wash * (vec3f(.176,.198,.164)*shadow +
        vec3f(.046,.071,.024)*brow + .055*bridge + .064*cheekbone);
    let _e1445 = (*wet);
    let _e1446 = wash;
    let _e1447 = brow;
    let _e1450 = bridge;
    let _e1453 = cheekbone;
    (*wet) = clamp((_e1445 + (_e1446 * (((0.009f + (0.142f * _e1447)) + (0.136f * _e1450)) + (0.067f * _e1453)))), 0f, 1f);
    let _e1459 = footprint;
    let _e1461 = dry;
    let _e1464 = (*cover);
    if (((_e1459 < 0.0068f) && (_e1461 > 0.08f)) && (_e1464 < 0.83f)) {
        let area: f32 = ((((1f - smoothstep(0.0022f, 0.0068f, footprint)) * (1f - smoothstep(0.49f, 0.83f, (*cover)))) * (1f - back)) * (1f - film));
        bed = ((*localPoint) * 61f);
        bed = (bed + vec3<f32>((11f * bodyFaceplate_1[3u]), (7f * bodyFacetintSkin_1[3u]), (3f * bodyFaceplate_1[3u])));
        param_8 = bed;
        let _e1495 = bodyFacetissueNoisevf3_((&param_8));
        let patches: f32 = _e1495;
        if (footprint < 0.0041f) {
            param_9 = (bed * 4.31f);
            let _e1500 = bodyFacetissueNoisevf3_((&param_9));
            local = _e1500;
        } else {
            local = 0f;
        }
        stipple = local;
        stipple = (stipple * (1f - smoothstep(0.0021f, 0.0041f, footprint)));
        let grain: f32 = (1f - smoothstep(0.00056f, 0.00185f, footprint));
        if (grain > 0f) {
            param_10 = ((*localPoint) * 1229f);
            let _e1514 = bodyFacetissueNoisevf3_((&param_10));
            local_1 = _e1514;
        } else {
            local_1 = 0f;
        }
        let pores: f32 = local_1;
        // Break the borders of the bruises with the filtered pore field.
        let blood = patches + .48*stipple;
        let pooling = 1. - smoothstep(-.38,-.15,blood);
        flesh *= 1. + area*dry*(vec3f(.11,.23,.16)*blood +
            vec3f(.14,.19,.21)*stipple + .12*grain*pores - vec3f(.23,.34,.18)*pooling);
        let _e1545 = area;
        let _e1546 = pores;
        let _e1548 = grain;
        let _e1550 = stipple;
        let _e1553 = patches;
        let _e1557 = (*relief);
        (*relief) = (_e1557 + (_e1545 * ((((0.118f * _e1546) * _e1548) + (0.118f * _e1550)) + (0.048f * _e1553))));
        let _e1559 = (*wet);
        let _e1560 = area;
        let _e1561 = dry;
        let _e1563 = patches;
        let _e1566 = stipple;
        let _e1569 = grain;
        let _e1571 = pores;
        (*wet) = clamp((_e1559 + ((_e1560 * _e1561) * (((0.027f + (0.19f * _e1563)) + (0.177f * _e1566)) - ((0.146f * _e1569) * _e1571)))), 0f, 1f);
    }
    let damaged: f32 = ((smoothstep(0.27f, 0.6f, (*wet)) * smoothstep(0.045f, 0.15f, ((*source)[0u] - (*source)[1u]))) * (1f - film));
    flesh *= 1. + vec3f(.08,-.29,-.23)*damaged;
    let _e1589 = damaged;
    let _e1591 = footprint;
    if ((_e1589 > 0.01f) && (_e1591 < 0.0018f)) {
        param_11 = ((*localPoint) * 752f);
        let _e1596 = bodyFacetissueNoisevf3_((&param_11));
        param_12 = ((*localPoint) * 1710f);
        let _e1599 = bodyFacetissueNoisevf3_((&param_12));
        let detail: f32 = (_e1596 + (0.54f * _e1599));
        let amount: f32 = (damaged * (1f - smoothstep(0.00056f, 0.0018f, footprint)));
        flesh *= 1. + amount*detail*.35;
        let _e1614 = amount;
        let _e1615 = detail;
        let _e1617 = (*wet);
        let _e1620 = (*relief);
        (*relief) = (_e1620 + ((_e1614 * _e1615) * mix(0.079f, 0.023f, _e1617)));
        let _e1622 = amount;
        let _e1623 = detail;
        let _e1628 = (*wet);
        (*wet) = (_e1628 * (1f - (_e1622 * (0.073f + (0.13f * _e1623)))));
    } else {
        let _e1631 = (back > 0.05f);
        phi_1540_ = _e1631;
        if _e1631 {
            phi_1540_ = ((*regions)[0u] < 1.5f);
        }
        let _e1636 = phi_1540_;
        let _e1637 = footprint;
        let _e1640 = (*cover);
        if ((_e1636 && (_e1637 < 0.002f)) && (_e1640 < 0.61f)) {
            param_13 = ((*localPoint) * 121f);
            let _e1645 = bodyFacetissueNoisevf3_((&param_13));
            param_14 = ((*localPoint) * 506f);
            let _e1648 = bodyFacetissueNoisevf3_((&param_14));
            let tone_3: f32 = (_e1645 + (0.62f * _e1648));
            param_15 = ((*localPoint) * vec3<f32>(1712f, 559f, 1351f));
            let _e1653 = bodyFacetissueNoisevf3_((&param_15));
            let grain_1: f32 = _e1653;
            let whiskers: f32 = (((melanin * back) * smoothstep(0.026f, 0.091f, -((*localPoint)[1u]))) * smoothstep(-0.02f, 0.026f, (*localPoint)[2u]));
            let fiber: f32 = (back * (*regions)[1u]);
            let ripple: f32 = (((*localPoint)[1u] - (0.35f * (*localPoint)[2u])) + ((7f * (*localPoint)[2u]) * (*localPoint)[2u]));
            param_16 = vec3<f32>(((*localPoint)[0u] * 74f), (ripple * 1137f), ((*localPoint)[2u] * 67f));
            let _e1692 = bodyFacetissueNoisevf3_((&param_16));
            let comb_1: f32 = _e1692;
            let clipper: f32 = (melanin * fiber);
            flesh = (flesh * ((((1f + ((0.21f * back) * tone_3)) + ((0.31f * fiber) * grain_1)) - (0.32f * whiskers)) + (fiber * ((((1f - melanin) * 0.34f) * comb_1) + ((clipper * 0.32f) * grain_1)))));
            flesh = (flesh + ((vec3<f32>(0.131f, 0.127f, 0.122f) * whiskers) * smoothstep(0.18f, 0.49f, grain_1)));
            let _e1731 = back;
            let _e1732 = tone_3;
            let _e1735 = fiber;
            let _e1737 = whiskers;
            let _e1740 = grain_1;
            let _e1743 = (*relief);
            (*relief) = (_e1743 + (((_e1731 * _e1732) * 0.043f) + (((_e1735 * 0.079f) + (_e1737 * 0.19f)) * _e1740)));
        }
    }
    if ((*regions)[0u] < -0.5f) {
        let depth: f32 = (*regions)[1u];
        if ((*regions)[0u] < -2.5f) {
            flesh = mix(flesh, (vec3<f32>(0.72f, 0.438f, 0.337f) * (*regions)[2u]), vec3((depth * (0.19f + (0.49f * (*source)[0u])))));
            let _e1765 = depth;
            (*thin) = (0.41f + (0.53f * _e1765));
            let _e1768 = (*wet);
            let _e1769 = depth;
            (*wet) = max(_e1768, (0.58f * _e1769));
        } else {
            if ((*regions)[0u] < -1.84f) {
                flesh = mix(flesh, (vec3<f32>(0.532f, 0.314f, 0.289f) * (*regions)[2u]), vec3(0.57f));
                let _e1781 = depth;
                let _e1784 = footprint;
                (*wet) = ((0.392f + (0.43f * _e1781)) - (0.18f * smoothstep(0.0006f, 0.0022f, _e1784)));
                let _e1788 = depth;
                (*thin) = (-0.23f - (0.21f * _e1788));
                (*relief) = 0.5f;
                let skim: f32 = (depth * (1f - smoothstep(0.00061f, 0.00167f, footprint)));
                let _e1796 = (*light_1);
                let _e1798 = skim;
                let _e1800 = skim;
                (*light_1) = ((_e1796 * 0.14f) + ((vec3<f32>(0.012f, 0.018f, 0.022f) * _e1798) * _e1800));
            } else {
                if ((*regions)[0u] < -1.5f) {
                    let upper: f32 = (1f - step(-1.66f, (*regions)[0u]));
                    if (upper > 0.5f) {
                        local_2 = (((*regions)[0u] + 1.82f) / 0.14f);
                    } else {
                        local_2 = (((*regions)[0u] + 1.62f) / 0.087f);
                    }
                    let across: f32 = local_2;
                    let arch_1: f32 = (1f - smoothstep(0.012f, 0.39f, abs((across - 0.37f))));
                    let root: f32 = (1f - smoothstep(0.032f, 0.236f, across));
                    let fold: f32 = (1f - smoothstep(0.01f, 0.276f, abs((across - 0.723f))));
                    let shut: f32 = smoothstep(0.31f, 0.94f, (*closure));
                    let blush: vec3<f32> = (mix(vec3<f32>(0.56f, 0.391f, 0.344f), vec3<f32>(0.423f, 0.283f, 0.26f), vec3(melanin)) * (*regions)[2u]);
                    let lining: f32 = (root * (1f - upper));
                    flesh = mix(flesh, blush, vec3((((0.132f + (upper * (0.291f + (0.182f * shut)))) + (0.32f * lining)) * (1f - smoothstep(0.44f, 0.93f, across)))));
                    param_17 = vec3<f32>(((*localPoint)[0u] * 2147f), ((*localPoint)[1u] * 332f), ((*localPoint)[2u] * 537f));
                    let _e1873 = bodyFacetissueNoisevf3_((&param_17));
                    let fibre: f32 = _e1873;
                    let lash: f32 = ((upper * root) * (0.519f + ((0.29f * fibre) * (1f - farEye))));
                    flesh = (flesh * (((1f + (upper * ((0.103f * arch_1) - (0.11f * fold)))) - lash) + ((1f - upper) * (((0.054f * arch_1) - (0.045f * fold)) - (0.198f * root)))));
                    flesh = (flesh * ((1f + (((0.143f * fibre) * (1f - farEye)) * arch_1)) - ((0.246f * shut) * lining)));
                    let _e1923 = arch_1;
                    (*thin) = (0.39f + (0.13f * _e1923));
                    let _e1926 = arch_1;
                    let _e1929 = lining;
                    let _e1931 = shut;
                    (*wet) = ((0.121f + (0.118f * _e1926)) + ((0.104f * _e1929) * (1f - _e1931)));
                    (*light_1) = vec3<f32>(0f, 0f, 0f);
                    let _e1935 = (*relief);
                    (*relief) = mix(0.521f, _e1935, 0.43f);
                } else {
                    flesh = mix(flesh, (vec3<f32>((0.43f - (0.154f * depth)), 0.024f, 0.029f) * (*regions)[2u]), vec3((0.35f + (0.57f * depth))));
                    let _e1950 = depth;
                    (*wet) = (0.86f + (0.14f * _e1950));
                    (*thin) = 0.083f;
                    (*relief) = 0.5f;
                }
            }
        }
    } else {
        if ((*regions)[1u] < -2.1f) {
            if (footprint < 0.002f) {
                param_18 = ((*localPoint) * 953f);
                let _e1960 = bodyFacetissueNoisevf3_((&param_18));
                local_3 = (_e1960 * (1f - smoothstep(0.00067f, 0.002f, footprint)));
            } else {
                local_3 = 0f;
            }
            let grain_2: f32 = local_3;
            flesh = (((*source) * (*regions)[2u]) * (1f + (0.285f * grain_2)));
            let _e1975 = (*regions)[2u];
            (*thin) = (0.37f * _e1975);
            let _e1978 = (*regions)[2u];
            (*wet) = (0.29f * _e1978);
            let _e1980 = grain_2;
            (*relief) = (0.52f + (0.125f * _e1980));
        } else {
            if ((*regions)[1u] < -0.5f) {
                let enamel: f32 = smoothstep(0.024f, 0.39f, (-1f - (*regions)[1u]));
                let _e1990 = enamel;
                let _e1993 = (*regions)[2u];
                (*wet) = (mix(0.24f, 0.34f, _e1990) * min(1f, (1.36f * _e1993)));
                let _e1997 = enamel;
                (*thin) = (0.075f + (0.102f * _e1997));
            } else {
                if ((*regions)[0u] < -0.001f) {
                    let wall: f32 = (-2.1f * (*regions)[0u]);
                    let _e2006 = wall;
                    let _e2009 = (*wet);
                    (*wet) = (_e2009 * (1f - (0.84f * _e2006)));
                    let _e2011 = wall;
                    let _e2014 = (*thin);
                    (*thin) = (_e2014 * (1f - (0.79f * _e2011)));
                } else {
                    if ((*regions)[0u] > 1.5f) {
                        let fiber_1: f32 = (0.96f + (0.056f * cos(((((*regions)[0u] - 2f) * 11f) + ((*source)[1u] * 4f)))));
                        flesh = ((((vec3<f32>(1f, 0.917f, 0.851f) * (*regions)[1u]) * (*regions)[2u]) * (0.93f + (0.54f * (*source)[1u]))) * fiber_1);
                        if ((*regions)[0u] > 2.5f) {
                            flesh = mix(flesh, ((*source) * (*regions)[2u]), vec3(clamp(((*regions)[0u] - 3f), 0f, 0.9f)));
                        }
                        let _e2058 = (*regions)[2u];
                        (*wet) = (0.084f * _e2058);
                        (*light_1) = vec3<f32>(0f, 0f, 0f);
                        (*relief) = 0.5f;
                        (*thin) = 0f;
                    }
                }
            }
        }
    }
    let bare: f32 = (((((1f - film) * (1f - (back * clamp((*regions)[1u], 0f, 1f)))) * (1f - (smoothstep(0.32f, 0.83f, (*mask)[1u]) * (1f - back)))) * step(-0.5f, (*regions)[1u])) * (1f - step(1.5f, (*regions)[0u])));
    flesh = (flesh * (1f - ((film * 0.33f) * max(0f, (1f - bodyFacetintSkin_1[1u])))));
    flesh = (flesh * mix(vec3<f32>(1f, 1f, 1f), bodyFacetintSkin_1.xyz, vec3(bare)));
    return pow(max(flesh, vec3<f32>(0f, 0f, 0f)), vec3<f32>(2.2f, 2.2f, 2.2f));
}

// Match outfit.feverRow and leave headroom for actorView's additive
// halo before the film curve. W tilts the dark socket out from the nose,
// a larger cue when the iris is subpixel.
fn portraitIris(row:f32)->vec4f{
 switch i32(row){
  case  1:{return vec4f(1.,.243,.012,.16);} // Walker, amber
  case  2:{return vec4f(1.01,.86,.012,.46);} // Sprinter, raked gold
  case  3:{return vec4f(1.32,.014,.025,.28);} // Brute, crimson
  case -1:{return vec4f(.011,.72,1.4,-.13);} // Crawler, ice blue
  case -2:{return vec4f(.043,.973,.006,.02);} // Bloater, acid green
  case -3:{return vec4f(1.,.17,.42,.16);}
  case -4:{return vec4f(.13,1.,.59,.16);}
  default:{return vec4f(0.,0.,0.,.16);}
 }
}

fn bodyFacemain_1(irisLight:vec3f) {
    var diffuseColor: vec4<f32>;
    var totalEmissiveRadiance: vec3<f32>;
    var hairAlpha: f32;
    var tissue: vec4<f32>;
    var cell_1: vec2<f32>;
    var local_4: vec2<f32>;
    var margin: vec2<f32>;
    var blend: f32;
    var index: f32;
    var at_1: vec2<f32>;
    var dx_1: vec2<f32>;
    var dy_1: vec2<f32>;
    var layer_1: vec4<f32>;
    var liquid: f32;
    var cut: f32;
    var torn: f32;
    var fresh: f32;
    var poreLift: f32;
    var cell_2: vec2<f32>;
    var local_5: vec2<f32>;
    var border: vec2<f32>;
    var gate: f32;
    var index_1: f32;
    var at_2: vec2<f32>;
    var lod: f32;
    var smoothTone: vec3<f32>;
    var local_6: vec3<f32>;
    var fit: f32;
    var local_7: f32;
    var detail_1: f32;
    var keep: f32;
    var cell_3: vec2<f32>;
    var side_3: f32;
    var tile: vec2<f32>;
    var index_2: i32;
    var socket: vec4<f32>;
    var indexable: array<vec4<f32>, 8>;
    var d: vec2<f32>;
    var u: f32;
    var arc: f32;
    var above: f32;
    var below: f32;
    var close: f32;
    var aperture: f32;
    var oldContact: f32;
    var duct: f32;
    var tuck: f32;
    var drop: f32;
    var contact: f32;
    var footprint_2: f32;
    var distant: f32;
    var shut_1: f32;
    var mask_1: f32;
    var sideLight: f32;
    var shadow_1: f32;
    var span_2: f32;
    var fit_1: f32;
    var stretch: f32;
    var gradients: vec2<f32>;
    var aspect: f32;
    var fitEye: f32;
    var cornea: vec2<f32>;
    var iris: vec2<f32>;
    var distanceToPupil: f32;
    var radius: f32;
    var edge_1: f32;
    var limbus: f32;
    var castEye: f32;
    var pupilSize: f32;
    var pupil: f32;
    var pigment_1: f32;
    var clouded: f32;
    var haze: f32;
    var white: vec3<f32>;
    var pink: f32;
    var stroma: vec3<f32>;
    var ray: vec2<f32>;
    var speck: vec2<f32>;
    var branch: f32;
    var vessels: f32;
    var band: vec3<f32>;
    var collar: f32;
    var lens: vec3<f32>;
    var cloud: f32;
    var globe: vec3<f32>;
    var roof: f32;
    var axis: vec2<f32>;
    var spot: vec2<f32>;
    var open: f32;
    var light_2: f32;
    var field: f32;
    var sheen: f32;
    var blur: f32;
    var rim_1: f32;
    var glint: f32;
    var skyTint: vec3<f32>;
    var covered: f32;
    var lid: f32;
    var skin: vec3<f32>;
    var lash_1: f32;
    var roll_1: f32;
    var cover_1: vec3<f32>;
    var orbitalCover: f32;
    var roll_2: f32;
    var cavity: f32;
    var cell_4: vec2<f32>;
    var p_2: vec2<f32>;
    var mouth: vec4<f32>;
    var local_8: vec4<f32>;
    var uv_1: vec2<f32>;
    var interior: f32;
    var base: vec3<f32>;
    var tint: vec3<f32>;
    var seal: f32;
    var arch_2: f32;
    var rim_2: f32;
    var separation: f32;
    var crease: f32;
    var pad: f32;
    var bounce: f32;
    var inner: vec3<f32>;
    var turn: f32;
    var red: f32;
    var closed: f32;
    var flank: f32;
    var lip: vec3<f32>;
    var lower: f32;
    var bed_1: f32;
    var returnLight: f32;
    var wall_1: f32;
    var edge_2: f32;
    var span_3: f32;
    var film_1: f32;
    var fan: f32;
    var split: f32;
    var grain_3: f32;
    var furrow: f32;
    var enamel_1: vec3<f32>;
    var chart_1: vec2<f32>;
    var p_3: vec2<f32>;
    var fit_2: vec4<f32>;
    var local_9: vec4<f32>;
    var pigment_2: vec3<f32>;
    var local_10: vec3<f32>;
    var delta: vec2<f32>;
    var dx_2: f32;
    var dy_2: f32;
    var browY: f32;
    var compression: f32;
    var blood_1: f32;
    var dry_1: f32;
    var valley: f32;
    var span_4: f32;
    var recess: f32;
    var hollow_1: f32;
    var cheek_1: f32;
    var ground: vec3<f32>;
    var shade_2: vec3<f32>;
    var width: f32;
    var nose: f32;
    var tip_1: f32;
    var key: f32;
    var neutral: vec3<f32>;
    var septum: f32;
    var returnLight_1: f32;
    var bridge_1: f32;
    var side_4: f32;
    var notch: f32;
    var ease: f32;
    var root_1: vec3<f32>;
    var furrow_1: f32;
    var gather: f32;
    var line: f32;
    var bank: f32;
    var cell_5: vec2<f32>;
    var p_4: vec2<f32>;
    var side_5: f32;
    var old: bool;
    var fit_3: vec4<f32>;
    var local_11: vec4<f32>;
    var pigment_3: vec3<f32>;
    var local_12: vec3<f32>;
    var x_3: f32;
    var y: f32;
    var outer: f32;
    var cut_1: f32;
    var dry_2: f32;
    var brow_1: f32;
    var arch_3: f32;
    var hood: f32;
    var skin_1: vec3<f32>;
    var tone_4: f32;
    var pad_1: f32;
    var rim_3: f32;
    var arc_1: f32;
    var eyeFloor: f32;
    var clear: f32;
    var inside: f32;
    var shade_3: f32;
    var cell_6: vec2<f32>;
    var p_5: vec2<f32>;
    var old_1: bool;
    var dark: bool;
    var fit_4: vec4<f32>;
    var local_13: vec4<f32>;
    var side_6: f32;
    var x_4: f32;
    var y_1: f32;
    var d_1: f32;
    var q_2: f32;
    var clear_1: f32;
    var age: f32;
    var sweep: f32;
    var arch_4: f32;
    var center: f32;
    var b: f32;
    var toe: f32;
    var root_2: f32;
    var width_1: f32;
    var across_1: f32;
    var lod_1: f32;
    var bundle: vec2<f32>;
    var grain_4: f32;
    var body: f32;
    var hair_1: f32;
    var cut_2: f32;
    var grey_1: f32;
    var strand_1: f32;
    var regions_1: vec3<f32>;
    var upper_1: f32;
    var p_6: vec2<f32>;
    var strip: f32;
    var intact: f32;
    var clearUv: vec2<f32>;
    var healed: vec3<f32>;
    var age_1: f32;
    var jaw: f32;
    var scab: f32;
    var stage: f32;
    var wet_1: f32;
    var relief_1: f32;
    var param_19: vec3<f32>;
    var param_20: vec4<f32>;
    var param_21: vec3<f32>;
    var param_22: vec3<f32>;
    var param_23: vec2<f32>;
    var param_24: f32;
    var param_25: f32;
    var param_26: vec3<f32>;
    var param_27: f32;
    var param_28: f32;
    var param_29: f32;
    var hairCover: f32;
    var brushing: f32;
    var band_1: f32;
    var h_4: vec3<f32>;
    var cap: vec2<f32>;
    var coil: f32;
    var tied: f32;
    var swept: f32;
    var field_1: vec2<f32>;
    var tufts: vec4<f32>;
    var lay: vec2<f32>;
    var param_30: vec3<f32>;
    var param_31: f32;
    var param_32: f32;
    var param_33: vec3<f32>;
    var clump_1: vec2<f32>;
    var scale_1: vec2<f32>;
    var shaft_2: vec2<f32>;
    var lay_1: vec2<f32>;
    var param_34: vec3<f32>;
    var param_35: f32;
    var param_36: f32;
    var value_1: f32;
    var fleck: f32;
    var color: vec3<f32>;
    var patches_1: vec2<f32>;
    var density_1: f32;
    var beard: f32;
    var local_14: f32;
    var thinSweep: f32;
    var part_1: f32;
    var param_37: vec3<f32>;
    var param_38: f32;
    var param_39: f32;
    var speckle: f32;
    var group_1: f32;
    var trace: f32;
    var cover_2: f32;
    var roughnessFactor: f32;
    var skinSurface: f32;
    var normal: vec3<f32>;
    var param_40: vec3<f32>;
    var param_41: vec3<f32>;
    var param_42: f32;
    var param_43: f32;
    var param_44: vec3<f32>;
    var specLoss: f32;
    var hairGain: vec3<f32>;
    var gain: vec3<f32>;
    var axis_1: vec3<f32>;
    var sky: f32;
    var rim_4: f32;
    var alpha: f32;
    var phi_2393_: bool;
    var phi_2399_: bool;
    var phi_2496_: bool;
    var phi_2635_: bool;
    var phi_2642_: bool;
    var phi_2648_: bool;
    var phi_2654_: bool;
    var phi_2661_: bool;
    var phi_2669_: bool;
    var phi_2839_: bool;
    var phi_2845_: bool;
    var phi_2851_: bool;
    var phi_3883_: bool;
    var phi_3889_: bool;
    var phi_3895_: bool;
    var phi_3901_: bool;
    var phi_4510_: bool;
    var phi_4517_: bool;
    var phi_4523_: bool;
    var phi_4529_: bool;
    var phi_4536_: bool;
    var phi_4542_: bool;
    var phi_4548_: bool;
    var phi_4690_: bool;
    var phi_5025_: bool;
    var phi_5041_: bool;
    var phi_5051_: bool;
    var phi_5052_: bool;
    var phi_5058_: bool;
    var phi_5086_: bool;
    var phi_5360_: bool;
    var phi_5367_: bool;
    var phi_5373_: bool;
    var phi_5379_: bool;
    var phi_5386_: bool;
    var phi_5392_: bool;
    var phi_5416_: bool;
    var phi_5426_: bool;
    var phi_5765_: bool;
    var phi_5772_: bool;
    var phi_5778_: bool;
    var phi_5797_: bool;
    var phi_5803_: bool;
    var phi_5993_: bool;
    var phi_5999_: bool;
    var phi_6018_: bool;
    var phi_6024_: bool;
    var phi_6541_: bool;
    var phi_7191_: bool;
    var phi_7298_: bool;
    var phi_7317_: bool;
    var phi_7402_: bool;
    var phi_7459_: bool;
    let _e1314 = bodyFacevMapUv_1;
    let _e1315 = portraitmap(_e1314);
    diffuseColor = _e1315;
    totalEmissiveRadiance = vec3<f32>(0f, 0f, 0f);
    hairAlpha = 1f;
    if (bodyFacevColor_1[0u] > 4f) {
        let crossCard: f32 = (abs(((bodyFacevMapUv_1[0u] * 1254f) - 666f)) / 34f);
        let _e1326 = bodyFacevMapUv_1[0u];
        let _e1327 = (abs(dpdx(_e1326)+dpdyFine(dpdxFine(_e1326)-dpdx(_e1326)))+abs(dpdy(_e1326)));
        let span_1: f32 = _e1327;
        let core: f32 = (1f - smoothstep(0.096f, 0.836f, crossCard));
        let minify: f32 = smoothstep(0.001f, 0.015f, span_1);
        let density: f32 = smoothstep(0.249f, 0.869f, diffuseColor[0u]);
        let strand: f32 = max(density, ((minify * core) * (0.483f + (0.57f * diffuseColor[0u]))));
        hairAlpha = (((0.37f + (0.63f * core)) * strand) * clamp((1.09f * (bodyFacevColor_1[0u] - 4f)), 0f, 1f));
        hairAlpha = (hairAlpha * (1f - smoothstep(0.027f, 0.083f, span_1)));
        if (hairAlpha < 0.312f) {
            discard;
        }
    }
    let _e1364 = bodyFacevMapUv_1;
    let _e1365 = portraitinjuryMap(_e1364);
    tissue = _e1365;
    let magnification: f32 = (1f - smoothstep(6.25f, 11.56f, dot(bodyFacevViewPosition_1, bodyFacevViewPosition_1)));
    let _e1373 = (bodyFaceplate_1[0u] > 0.5f);
    phi_2393_ = _e1373;
    if _e1373 {
        phi_2393_ = (bodyFacevColor_1[0u] < 0.87f);
    }
    let _e1378 = phi_2393_;
    phi_2399_ = _e1378;
    if _e1378 {
        phi_2399_ = (bodyFaceheadPoint_1[2u] > 0.01f);
    }
    let _e1383 = phi_2399_;
    if _e1383 {
        cell_1 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        local_4 = ((fract(cell_1) * 627f) - vec2<f32>(128f, 80f));
        margin = min(local_4, (vec2<f32>(400f, 512f) - local_4));
        blend = (smoothstep(1f, 23f, min(margin[0u], margin[1u])) * smoothstep(0.01f, 0.034f, bodyFaceheadPoint_1[2u]));
        if (blend > 0f) {
            index = (floor(cell_1[0u]) + (2f * floor(cell_1[1u])));
            at_1 = ((local_4 + vec2<f32>((400f * index), 0f)) / vec2<f32>(1600f, 1024f));
            at_1[1u] = (1f - at_1[1u]);
            let _e1429 = at_1;
            let _e1430 = (dpdx(_e1429)+dpdyFine(dpdxFine(_e1429)-dpdx(_e1429)));
            dx_1 = _e1430;
            let _e1432 = -dpdy(at_1);
            dy_1 = _e1432;
            let _e1433 = at_1;
            let _e1435 = bodyFaceplate_1[1u];
            let _e1440 = dx_1;
            let _e1441 = dy_1;
            let _e1442 = portraitunderstudyGrad((_e1433 - vec2<f32>(0f, (0.5f * step(0.999f, _e1435)))), _e1440, _e1441);
            layer_1 = _e1442;
            let _e1445 = (bodyFaceplate_1[1u] > 0.001f);
            phi_2496_ = _e1445;
            if _e1445 {
                phi_2496_ = (bodyFaceplate_1[1u] < 0.999f);
            }
            let _e1450 = phi_2496_;
            if _e1450 {
                let _e1451 = layer_1;
                let _e1452 = at_1;
                let _e1454 = dx_1;
                let _e1455 = dy_1;
                let _e1456 = portraitunderstudyGrad((_e1452 - vec2<f32>(0f, 0.5f)), _e1454, _e1455);
                layer_1 = mix(_e1451, _e1456, vec4(bodyFaceplate_1[1u]));
            }
            liquid = clamp(((layer_1[3u] - 0.1255f) * 1.181f), 0f, 1f);
            cut = (smoothstep(0.087f, 0.192f, (layer_1[0u] - (1.43f * layer_1[1u]))) * (1f - tissue[2u]));
            torn = (cut * smoothstep(0.23f, 0.73f, liquid));
            fresh = clamp(((0.37f * bodyFacerecovery_1[0u]) + (0.33f * bodyFacerecovery_1[1u])), 0f, 1f);
            liquid = mix(liquid, min(1f, ((0.21f + (0.47f * fresh)) + (0.41f * liquid))), torn);
            let _e1508 = (layer_1.xyz * (vec3(1f) + (((vec3<f32>(0.272f, 0.099f, 0.074f) * fresh) - vec3<f32>(0.097f, 0.017f, 0.006f)) * torn)));
            layer_1 = vec4<f32>(_e1508.x, _e1508.y, _e1508.z, layer_1.w);
            tissue[1u] = mix(tissue[1u], liquid, blend);
            tissue[0u] = mix(tissue[0u], mix(0.43f, 0.094f, tissue[2u]), (blend * 0.79f));
            tissue[3u] = mix(tissue[3u], (((0.453f + (0.142f * liquid)) + (0.109f * layer_1[1u])) + (torn * (0.086f + (0.27f * layer_1[0u])))), blend);
            let _e1555 = mix(diffuseColor.xyz, layer_1.xyz, vec3(blend));
            diffuseColor = vec4<f32>(_e1555.x, _e1555.y, _e1555.z, diffuseColor.w);
        }
    }
    poreLift = 0f;
    let _e1562 = bodyFacevMapUv_1;
    let _e1563 = (abs(dpdx(_e1562)+dpdyFine(dpdxFine(_e1562)-dpdx(_e1562)))+abs(dpdy(_e1562)));
    let footprint_1: vec2<f32> = (_e1563 * 1254f);
    let _e1566 = (magnification > 0f);
    phi_2635_ = _e1566;
    if _e1566 {
        phi_2635_ = (bodyFacevColor_1[0u] >= 0f);
    }
    let _e1571 = phi_2635_;
    phi_2642_ = _e1571;
    if _e1571 {
        phi_2642_ = (bodyFacevColor_1[0u] < 0.67f);
    }
    let _e1576 = phi_2642_;
    phi_2648_ = _e1576;
    if _e1576 {
        phi_2648_ = (bodyFaceheadPoint_1[2u] > 0.024f);
    }
    let _e1581 = phi_2648_;
    phi_2654_ = _e1581;
    if _e1581 {
        phi_2654_ = (tissue[2u] < 0.1f);
    }
    let _e1586 = phi_2654_;
    phi_2661_ = _e1586;
    if _e1586 {
        phi_2661_ = (tissue[1u] < 0.64f);
    }
    let _e1591 = phi_2661_;
    phi_2669_ = _e1591;
    if _e1591 {
        phi_2669_ = (abs(bodyFacefibers_1[0u]) < 0.52f);
    }
    let _e1597 = phi_2669_;
    if _e1597 {
        cell_2 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        local_5 = ((fract(cell_2) * 627f) - vec2<f32>(128f, 80f));
        border = min(local_5, (vec2<f32>(400f, 512f) - local_5));
        gate = (smoothstep(15f, 38f, min(border[0u], border[1u])) * smoothstep(0.025f, 0.051f, bodyFaceheadPoint_1[2u]));
        if (gate > 0f) {
            index_1 = (floor(cell_2[0u]) + (2f * floor(cell_2[1u])));
            at_2 = ((local_5 + vec2<f32>((400f * index_1), 0f)) / vec2<f32>(1600f, 1024f));
            at_2[1u] = ((1f - at_2[1u]) - (0.5f * step(0.5f, bodyFaceplate_1[1u])));
            lod = clamp((log2(max(0.125f, length(footprint_1))) + 1.12f), 2.25f, 4.76f);
            if (bodyFaceplate_1[0u] > 0.5f) {
                let _e1657 = at_2;
                let _e1658 = lod;
                let _e1659 = portraitunderstudyLevel(_e1657, _e1658);
                local_6 = _e1659.xyz;
            } else {
                let _e1661 = bodyFacevMapUv_1;
                let _e1662 = lod;
                let _e1663 = portraitmapLevel(_e1661, _e1662);
                local_6 = _e1663.xyz;
            }
            smoothTone = local_6;
            if (bodyFaceplate_1[0u] > 0.5f) {
                local_7 = (1f - ((3.85f * bodyFaceplate_1[1u]) * (1f - bodyFaceplate_1[1u])));
            } else {
                local_7 = 1f;
            }
            fit = local_7;
            detail_1 = dot((diffuseColor.xyz - smoothTone), vec3<f32>(0.36f, 0.48f, 0.16f));
            keep = ((((gate * fit) * magnification) * (1f - smoothstep(0.061f, 0.185f, abs(detail_1)))) * (1f - tissue[1u]));
            poreLift = (detail_1 * keep);
            let _e1704 = (diffuseColor.xyz - (vec3<f32>(0.271f, 0.116f, -0.079f) * poreLift));
            diffuseColor = vec4<f32>(_e1704.x, _e1704.y, _e1704.z, diffuseColor.w);
        }
    }
    let _e1711 = bodyFacevMapUv_1;
    let _e1712 = (dpdx(_e1711)+dpdyFine(dpdxFine(_e1711)-dpdx(_e1711)));
    let eyeDx: vec2<f32> = (_e1712 * 1254f);
    let _e1715 = -dpdy(bodyFacevMapUv_1);
    let eyeDy: vec2<f32> = (_e1715 * 1254f);
    let _e1719 = (tissue[2u] > 0.06f);
    phi_2839_ = _e1719;
    if _e1719 {
        phi_2839_ = (bodyFacevColor_1[0u] > -0.5f);
    }
    let _e1724 = phi_2839_;
    phi_2845_ = _e1724;
    if _e1724 {
        phi_2845_ = (bodyFacevColor_1[0u] < 0.05f);
    }
    let _e1729 = phi_2845_;
    phi_2851_ = _e1729;
    if _e1729 {
        phi_2851_ = (bodyFaceheadPoint_1[2u] > 0.025f);
    }
    let _e1734 = phi_2851_;
    if _e1734 {
        cell_3 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        side_3 = sign(bodyFaceheadPoint_1[0u]);
        tile = step(vec2<f32>(1f, 1f), cell_3);
        index_2 = i32((((2f * tile[0u]) + (4f * tile[1u])) + step(0f, side_3)));
        let _e1758 = index_2;
        indexable = array<vec4<f32>, 8>(vec4<f32>(246f, 264f, 4f, 8f), vec4<f32>(415f, 261f, 9f, 12f), vec4<f32>(242f, 279f, 14f, 14f), vec4<f32>(405f, 281f, 6f, 10f), vec4<f32>(243f, 244f, 7f, 12f), vec4<f32>(420f, 244f, 8f, 12f), vec4<f32>(243f, 255f, 3f, 7f), vec4<f32>(417f, 257f, 11f, 13f));
        let _e1760 = indexable[_e1758];
        socket = _e1760;
        d = (((cell_3 - tile) * 627f) - socket.xy);
        u = ((side_3 * d[0u]) / 37f);
        arc = max(0f, (1f - (u * u)));
        above = (((d[1u] + (3.5f * u)) - ((3f * u) * u)) + (((socket[2u] + (1.9f * u)) + ((0.58f * side_3) * sin((5f * u)))) * arc));
        below = (((socket[2u] + socket[3u]) * arc) - above);
        close = bodyFaceskyPoint_1[2u];
        aperture = (above + below);
        oldContact = min(above, below);
        duct = (1f - smoothstep(-0.89f, -0.51f, u));
        tuck = (arc * ((1.04f + (1.72f * duct)) + (0.19f * bodyFaceplate_1[2u])));
        drop = (0.814f - (0.046f * u));
        above = (above - (((drop * close) * aperture) + tuck));
        below = (below - ((((1f - drop) * close) * aperture) + (0.53f * arc)));
        contact = min(above, below);
        footprint_2 = sqrt((0.5f * (dot(eyeDx, eyeDx) + dot(eyeDy, eyeDy))));
        distant = smoothstep(1.58f, 6.4f, footprint_2);
        shut_1 = smoothstep(0.65f, 0.936f, close);
        // Filtered cornea coverage falls away before the lids at range.
        // Restore the aperture while keeping the animated lid occlusion.
        mask_1 = smoothstep(.062,.83-.46*distant,tissue.z) *
            smoothstep(-.84-.32*footprint_2,.71+.24*footprint_2,contact) * (1.-shut_1);
        sideLight = smoothstep(0.243f, 0.947f, (abs(u) - (0.072f * u)));
        shadow_1 = ((0.55f + (0.45f * smoothstep(-0.18f, 7.79f, above))) * (0.85f + (0.15f * smoothstep(-0.5f, 3.7f, below))));
        shadow_1 = (shadow_1 * (1f - (0.145f * sideLight)));
        span_2 = (socket[2u] + socket[3u]);
        fit_1 = (max(0.959f, (1.04f + (0.024f * (19f - span_2)))) + (0.433f * (1f - smoothstep(10f, 16f, span_2))));
        stretch = clamp((((fit_1 + bodyFaceheadPoint_1[3u]) + (0.076f * tile[0u])) - (0.25f * smoothstep(23f, 28f, span_2))), 0.62f, 1.94f);
        gradients = ((eyeDx * eyeDx) + (eyeDy * eyeDy));
        aspect = sqrt((gradients[0u] / max(0.0001f, gradients[1u])));
        fitEye = (0.852f * (1f - distant));
        stretch = mix(stretch, clamp(aspect, (0.57f * stretch), (1.34f * stretch)), fitEye);
        cornea = vec2<f32>(d[0u], ((d[1u] + 0.35f) * stretch));
        iris = (cornea - bodyFacerecovery_1.zw);
        distanceToPupil = length(iris);
        radius = (distanceToPupil / ((15.11f + (0.47f * tile[0u])) + (0.49f * bodyFaceplate_1[3u])));
        edge_1 = clamp((0.041f * footprint_2), 0.043f, 0.36f);
        limbus = smoothstep((0.705f - edge_1), (1.015f + edge_1), radius);
        castEye = step(1.5f, bodyFaceplate_1[0u]);
        pupilSize = .433 + .058*bodyFacerecovery_1.y + .042*castEye + .024*bodyFaceplate_1.z - .12*distant;
        pupil = (1f - smoothstep((pupilSize - edge_1), ((pupilSize + 0.046f) + edge_1), radius));
        pigment_1 = smoothstep(0.394f, 1.064f, ((((0.247f * bodyFacerecovery_1[0u]) + (0.26f * bodyFacerecovery_1[1u])) + (0.187f * castEye)) + (0.046f * tile[0u])));
        clouded = (step(0f, (side_3 * (bodyFacerecovery_1[1u] - 0.5f))) * step(0.5f, bodyFacerecovery_1[0u]));
        haze = (0.024f + (clouded * (((0.166f + (0.102f * (bodyFacerecovery_1[0u] - 1f))) + (0.068f * castEye)) - (0.063f * bodyFaceplate_1[2u]))));
        white = mix(vec3f(.53,.46,.378),vec3f(.47,.207,.174),sideLight);
        pink = ((1f - smoothstep(0.4f, 6.4f, below)) * (0.51f + (0.49f * sideLight)));
        white = (white * (vec3(1f) - (vec3<f32>(0.043f, 0.286f, 0.249f) * pink)));
        stroma = mix(vec3<f32>(0.392f, 0.301f, 0.228f), vec3<f32>(0.386f, 0.437f, 0.389f), vec3(pigment_1));
        ray = (iris / vec2(max(2f, distanceToPupil)));
        if (magnification > 0.) {
            speck = portraitFiberPair(ray*.098 + vec2f(.45,.671) + iris*.0015,5.6*edge_1,2) - .5;
        }
        stroma = (stroma * (1f + (magnification * ((0.57f * speck[0u]) + (0.32f * speck[1u])))));
        haze = (haze + (((0.23f * speck[1u]) * magnification) * clouded));
        branch = abs(((((0.68f * iris[1u]) + (0.124f * iris[0u])) + (speck[1u] * 2.1f)) + (side_3 * 1.75f)));
        vessels = (((1f - smoothstep(0.14f, 1.24f, branch)) * sideLight) * (1f - distant));
        white = (white * (vec3(1f) + ((((vec3<f32>(0.06f, 0.16f, 0.189f) * speck[1u]) * sideLight) - (vec3<f32>(0.031f, 0.249f, 0.237f) * vessels)) * magnification)));
        stroma = (stroma * (0.92f + (0.26f * clamp((iris[1u] / 10f), -0.8f, 1f))));
        band = mix(stroma, vec3<f32>(0.148f, 0.124f, 0.109f), vec3(limbus));
        collar = (1f - smoothstep(0.012f, (0.112f + edge_1), abs(((radius - pupilSize) - 0.125f))));
        band = (band + ((vec3<f32>(0.089f, 0.064f, 0.029f) * collar) * (1f - distant)));
        lens = mix(band, vec3<f32>(0.035f, 0.027f, 0.024f), vec3(pupil));
        cloud = clamp((0.81f + (0.031f * (iris[1u] + (iris[0u] * side_3)))), 0.33f, 1.06f);
        lens = mix(lens, (vec3<f32>(0.598f, 0.611f, 0.593f) * ((0.914f - (0.748f * pupil)) - (0.351f * limbus))), vec3((haze * cloud)));
        globe = mix(lens, white, vec3(smoothstep((0.931f - edge_1), (1.14f + edge_1), radius)));
        globe = mix(globe, vec3<f32>(0.591f, 0.267f, 0.22f), vec3((duct * 0.91f)));
        globe = (globe * clamp(((0.831f + (0.061f * distant)) / max(0.474f, bodyFacevColor_1[2u])), 0.874f, 1.32f));
        roof = (1f - smoothstep(0.08f, (4.28f + (0.23f * footprint_2)), above));
        globe = (globe * (1f - ((0.264f - (0.143f * distant)) * roof)));
        globe = (globe * ((1f + ((0.153f * (1f - pupil)) * (1f - roof))) - (0.147f * sideLight)));
        globe = (globe + (((vec3<f32>(0.054f, 0.043f, 0.029f) * smoothstep(1f, 12f, iris[1u])) * (1f - limbus)) * (1f - pupil)));
        axis = (cornea - (bodyFacerecovery_1.zw * 0.41f));
        spot = (axis - (bodyFaceskyPoint_1.xy * 0.83f));
        spot[1u] = (spot[1u] - (1.87f + (0.98f * close)));
        open = (smoothstep(-0.29f, 2.83f, (above + (0.24f * distant))) * (1f - (0.64f * sideLight)));
        light_2 = ((mask_1 * open) * clamp((0.42f + (0.69f * bodyFacevColor_1[2u])), 0.51f, 1.03f));
        field = ((spot[1u] + (0.213f * spot[0u])) - ((0.014f * spot[0u]) * spot[0u]));
        sheen = ((1f - smoothstep(0.16f, (2.68f + (0.28f * footprint_2)), abs((field - 0.51f)))) * (1f - smoothstep(3.2f, 13.7f, abs(spot[0u]))));
        blur = (1.91f + ((0.13f * footprint_2) * footprint_2));
        rim_1 = ((1f - smoothstep(0.09f, (1.37f + (0.17f * footprint_2)), abs((below - 1.63f)))) * (1f - smoothstep(0.8f, 8.4f, abs((spot[0u] + 3.82f)))));
        spot[1u] = (field * 1.18f);
        glint = (exp2(((-1.12f * dot(spot, spot)) / blur)) * ((0.91f + (0.23f * distant)) / blur));
        skyTint = vec3<f32>(0.878f, 0.923f, 0.963f);
        skyTint = vec3<f32>(0.793078f, 0.9417108f, 1.08f);
        totalEmissiveRadiance = (totalEmissiveRadiance + ((skyTint * light_2) * (((1.44f * glint) + (0.033f * rim_1)) + (0.024f * sheen))));
        // A black, tracking pupil inside a hot ragged collarette. Merge
        // the ring into a single point of colour as it gets subpixel.
        let ring = (1.-limbus)*(1.-(1.-.96*distant)*pupil);
        let spokes = 1.+magnification*(.68*speck.x+.43*speck.y);
        let fever = mask_1*shadow_1*(ring*(spokes+.58*collar)+.012*limbus*(1.-sideLight));
        totalEmissiveRadiance += irisLight*(fever*(1.92+.78*distant));
        let _e2395 = mix(diffuseColor.xyz, (globe * mix(shadow_1, 1f, (0.427f * distant))), vec3((mask_1 * 0.977f)));
        diffuseColor = vec4<f32>(_e2395.x, _e2395.y, _e2395.z, diffuseColor.w);
        tissue[0u] = mix(tissue[0u], (0.021f + (0.136f * haze)), mask_1);
        tissue[1u] = mix(tissue[1u], 0.77f, mask_1);
        tissue[3u] = mix(tissue[3u], 0.512f, mask_1);
        if (close > 0.034f) {
            covered = max(shut_1, (1f - smoothstep((-0.73f - (0.17f * footprint_2)), (0.46f + (0.17f * footprint_2)), contact)));
            lid = ((covered * smoothstep(-2.4f, 0.46f, oldContact)) * smoothstep(0.034f, 0.255f, close));
            let _e2440 = bodyFacevMapUv_1;
            let _e2442 = eyeDx;
            let _e2445 = eyeDy;
            let _e2448 = portraitmapGrad((_e2440 + vec2<f32>(0f, 0.057f)), (_e2442 / vec2(1254f)), (_e2445 / vec2(1254f)));
            skin = _e2448.xyz;
            lash_1 = (1f - smoothstep(0.96f, (3.44f + (0.22f * footprint_2)), abs((above + 0.45f))));
            roll_1 = (1f - smoothstep(0.44f, 7.51f, abs((above + 5.9f))));
            cover_1 = ((skin * vec3<f32>(0.776f, 0.656f, 0.617f)) * (((0.671f + (0.087f * arc)) + (0.217f * roll_1)) - (0.491f * lash_1)));
            let _e2480 = mix(diffuseColor.xyz, cover_1, vec3(lid));
            diffuseColor = vec4<f32>(_e2480.x, _e2480.y, _e2480.z, diffuseColor.w);
            let _e2491 = (tissue.yz * (1f - lid));
            let _e2492 = tissue;
            tissue = vec4<f32>(_e2492.x, _e2491.x, _e2491.y, _e2492.w);
            tissue[3u] = mix(tissue[3u], (0.49f - (0.08f * lash_1)), lid);
        }
    }
    orbitalCover = 0f;
    let _e2508 = (bodyFaceheadPoint_1[2u] > 0.049f);
    phi_3883_ = _e2508;
    if _e2508 {
        phi_3883_ = (bodyFaceheadPoint_1[1u] < -0.043f);
    }
    let _e2513 = phi_3883_;
    phi_3889_ = _e2513;
    if _e2513 {
        phi_3889_ = (bodyFacevColor_1[0u] > -0.5f);
    }
    let _e2518 = phi_3889_;
    phi_3895_ = _e2518;
    if _e2518 {
        phi_3895_ = (bodyFacevColor_1[0u] < 0.1f);
    }
    let _e2523 = phi_3895_;
    phi_3901_ = _e2523;
    if _e2523 {
        phi_3901_ = (bodyFacevColor_1[1u] > -0.5f);
    }
    let _e2528 = phi_3901_;
    if _e2528 {
        roll_2 = max(0f, bodyFacevColor_1[1u]);
        cavity = max(0f, (-2.29f * bodyFacevColor_1[1u]));
        cell_4 = step(vec2<f32>(0.5f, 0.5f), bodyFacevMapUv_1);
        p_2 = (fract((vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f)) * 627f);
        if (cell_4[1u] > 0.5f) {
            local_8 = select(vec4<f32>(332f, 458f, 64f, 36f), vec4<f32>(324f, 470f, 50f, 18f), vec4((cell_4[0u] > 0.5f)));
        } else {
            local_8 = select(vec4<f32>(332f, 458f, 67f, 60f), vec4<f32>(338f, 433f, 58f, 18f), vec4((cell_4[0u] > 0.5f)));
        }
        mouth = local_8;
        uv_1 = ((p_2 - mouth.xy) / mouth.zw);
        interior = (1f - smoothstep(0.69f, 1.074f, dot((uv_1 * vec2<f32>(0.967f, 0.953f)), uv_1)));
        cavity = max(cavity, max(interior, (-2.11f * bodyFacevColor_1[0u])));
        base = diffuseColor.xyz;
        tint = vec3f(.29,.098,.084) + base*vec3f(.39,.41,.38);
        let _e2591 = mix(base, tint, vec3((roll_2 * 0.54f)));
        diffuseColor = vec4<f32>(_e2591.x, _e2591.y, _e2591.z, diffuseColor.w);
        seal = max(0f, bodyFaceheadPoint_1[3u]);
        arch_2 = (uv_1[1u] - ((0.58f * uv_1[0u]) * uv_1[0u]));
        rim_2 = ((smoothstep(-1.86f, -1.18f, arch_2) * (1f - smoothstep(-0.96f, -0.69f, arch_2))) * (1f - smoothstep(0.53f, 0.95f, abs(uv_1[0u]))));
        let _e2632 = mix(diffuseColor.xyz, (tint * vec3<f32>(0.54f, 0.45f, 0.51f)), vec3((rim_2 * (0.16f + (0.17f * seal)))));
        diffuseColor = vec4<f32>(_e2632.x, _e2632.y, _e2632.z, diffuseColor.w);
        separation = (abs(uv_1[1u]) - sqrt(max(0f, (1f - (uv_1[0u] * uv_1[0u])))));
        crease = ((1f - smoothstep(0.021f, 0.34f, ((abs((separation + 0.025f)) * mouth[3u]) / 20f))) * (1f - smoothstep(0.8f, 1.13f, abs(uv_1[0u]))));
        pad = (roll_2 * (1f - smoothstep(0.64f, 1.12f, abs(uv_1[0u]))));
        let _e2682 = mix(diffuseColor.xyz, (tint * vec3<f32>(0.93f, 0.82f, 0.81f)), vec3(((pad * seal) * 0.57f)));
        diffuseColor = vec4<f32>(_e2682.x, _e2682.y, _e2682.z, diffuseColor.w);
        let _e2697 = (diffuseColor.xyz * (1f - (crease * (0.065f + (0.061f * seal)))));
        diffuseColor = vec4<f32>(_e2697.x, _e2697.y, _e2697.z, diffuseColor.w);
        bounce = smoothstep(-0.38f, 0.79f, (uv_1[1u] + (0.17f * abs(uv_1[0u]))));
        inner = mix(vec3f(.079,.019,.024),vec3f(.22,.049,.063),bounce) + base*.036;
        turn = (separation * mouth[3u]);
        red = ((1f - smoothstep(2f, 19f, abs((turn - 7f)))) * (1f - smoothstep(0.68f, 1.23f, abs(uv_1[0u]))));
        closed = ((red * seal) * (1f - cavity));
        flank = smoothstep(0.44f, 0.94f, abs(uv_1[0u]));
        // The broken edge follows the portrait's relief and the open jaw.
        // Pool blood at one corner, away from the teeth and tongue.
        let corner = uv_1.x*select(-1.,1.,bodyFacerecovery_1.y>.5);
        let stain = saturate(1.26-abs(corner-.81)*2.9-abs(turn-9.)*.044 + (tissue.w-.5)*2.);
        lip = mix(vec3f(.22,.068,.068),vec3f(.409,.117,.097),bounce) + base*.14;
        let _e2768 = mix(diffuseColor.xyz, lip, max(.76*red,stain)*(1.-cavity));
        diffuseColor = vec4<f32>(_e2768.x, _e2768.y, _e2768.z, diffuseColor.w);
        lower = ((smoothstep(0.01f, 0.64f, uv_1[1u]) * (1f - smoothstep(0.53f, 1.04f, abs(uv_1[0u])))) * (1f - seal));
        bed_1 = (lower * smoothstep(-13f, -0.5f, turn));
        returnLight = ((flank * (1f - smoothstep(0.79f, 1.14f, abs(uv_1[0u])))) * (1f - seal));
        wall_1 = smoothstep(0.066f, 0.083f, bodyFaceheadPoint_1[2u]);
        inner = (inner + (vec3<f32>(0.149f, 0.062f, 0.056f) * bed_1));
        inner = (inner + ((vec3<f32>(0.192f, 0.084f, 0.081f) * returnLight) * (0.72f + (0.28f * bounce))));
        inner = (inner * (0.735f + (0.265f * wall_1)));
        let _e2826 = mix(diffuseColor.xyz, inner, vec3(cavity));
        diffuseColor = vec4<f32>(_e2826.x, _e2826.y, _e2826.z, diffuseColor.w);
        edge_2 = ((lower * (1f - smoothstep(0.54f, 5.36f, abs((turn - 2.1f))))) * (0.48f + (0.24f * uv_1[0u])));
        tissue.y = mix(tissue.y,.122+.141*base.x,roll_2) + .068*closed + .26*stain;
        tissue[1u] = (tissue[1u] * (1f - (0.57f * crease)));
        tissue[1u] = (tissue[1u] * (1f - (0.86f * cavity)));
        tissue[1u] = (tissue[1u] + ((0.28f * edge_2) + ((0.118f * returnLight) * cavity)));
        tissue[3u] = mix(tissue[3u], 0.48f, (0.8f * cavity));
        span_3 = (dot(eyeDx, eyeDx) + dot(eyeDy, eyeDy));
        film_1 = ((red * (1f - cavity)) * (1f - smoothstep(0.91f, 8.3f, span_3)));
        if (film_1 > 0.01f) {
            fan = (((uv_1[0u] * (12.7f - (0.114f * turn))) + (0.88f * base[1u])) + (0.19f * uv_1[1u]));
            split = abs((fract(((4.63f * uv_1[0u]) + base[1u])) - 0.5f));
            grain_3 = abs((fract((fan + (0.47f * split))) - 0.5f));
            furrow = (((1f - smoothstep(0.019f, 0.139f, grain_3)) * film_1) * (0.13f + (1.63f * split)));
            let _e2949 = (diffuseColor.xyz * (1f - (0.093f * furrow)));
            diffuseColor = vec4<f32>(_e2949.x, _e2949.y, _e2949.z, diffuseColor.w);
            tissue[3u] = (tissue[3u] - (0.081f * furrow));
            tissue[1u] = (tissue[1u] + ((film_1 * (0.076f - (0.216f * grain_3))) - (0.062f * furrow)));
        }
    } else {
        if (bodyFacevColor_1[1u] < -2.1f) {
            let papilla: vec3<f32> = diffuseColor.xyz;
            let _e2981 = (vec3<f32>(0.252f, 0.094f, 0.113f) + (papilla * vec3<f32>(0.419f, 0.371f, 0.357f)));
            diffuseColor = vec4<f32>(_e2981.x, _e2981.y, _e2981.z, diffuseColor.w);
            tissue[1u] = (0.438f * bodyFacevColor_1[2u]);
            tissue[2u] = 0f;
        } else {
            if (bodyFacevColor_1[1u] < -0.5f) {
                let tip: f32 = clamp((-1f - bodyFacevColor_1[1u]), 0f, 1f);
                let crown: f32 = smoothstep(0.017f, 0.31f, tip);
                let edge_3: f32 = smoothstep(0.63f, 0.93f, tip);
                enamel_1 = diffuseColor.xyz * mix(vec3f(.74,.49,.35),vec3f(.99,.937,.735),tip);
                enamel_1 += vec3f(.081,.079,.051)*edge_3;
                let _e3017 = mix(vec3f(.286,.046,.062), enamel_1, crown);
                diffuseColor = vec4<f32>(_e3017.x, _e3017.y, _e3017.z, diffuseColor.w);
                tissue[1u] = ((0.171f + (0.139f * crown)) + (0.113f * edge_3));
                tissue[2u] = 0f;
            }
        }
    }
    let _e3034 = (bodyFaceheadPoint_1[2u] > 0.039f);
    phi_4510_ = _e3034;
    if _e3034 {
        phi_4510_ = (bodyFaceheadPoint_1[1u] < 0.034f);
    }
    let _e3039 = phi_4510_;
    phi_4517_ = _e3039;
    if _e3039 {
        phi_4517_ = (bodyFaceheadPoint_1[1u] > -0.082f);
    }
    let _e3044 = phi_4517_;
    phi_4523_ = _e3044;
    if _e3044 {
        phi_4523_ = (bodyFacevColor_1[0u] >= 0f);
    }
    let _e3049 = phi_4523_;
    phi_4529_ = _e3049;
    if _e3049 {
        phi_4529_ = (bodyFacevColor_1[0u] < 0.06f);
    }
    let _e3054 = phi_4529_;
    phi_4536_ = _e3054;
    if _e3054 {
        phi_4536_ = (bodyFacevColor_1[1u] > -0.04f);
    }
    let _e3059 = phi_4536_;
    phi_4542_ = _e3059;
    if _e3059 {
        phi_4542_ = (bodyFacevColor_1[1u] < 1f);
    }
    let _e3064 = phi_4542_;
    phi_4548_ = _e3064;
    if _e3064 {
        phi_4548_ = (tissue[2u] < 0.15f);
    }
    let _e3069 = phi_4548_;
    if _e3069 {
        chart_1 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        p_3 = (fract(chart_1) * 627f);
        if (chart_1[1u] < 1f) {
            local_9 = select(vec4<f32>(325f, 383f, 280f, 51f), vec4<f32>(333f, 369f, 263f, 64f), vec4((chart_1[0u] < 1f)));
        } else {
            local_9 = select(vec4<f32>(332f, 351f, 256f, 69f), vec4<f32>(335f, 316f, 244f, 72f), vec4((chart_1[0u] < 1f)));
        }
        fit_2 = local_9;
        if (chart_1[1u] < 1f) {
            local_10 = select(vec3<f32>(0.716f, 0.556f, 0.501f), vec3<f32>(0.667f, 0.502f, 0.464f), vec3((chart_1[0u] < 1f)));
        } else {
            local_10 = select(vec3<f32>(0.645f, 0.483f, 0.424f), vec3<f32>(0.512f, 0.355f, 0.316f), vec3((chart_1[0u] < 1f)));
        }
        pigment_2 = local_10;
        delta = (p_3 - fit_2.xy);
        dx_2 = abs(delta[0u]);
        dy_2 = delta[1u];
        browY = (p_3[1u] - fit_2[2u]);
        compression = clamp(((fract(bodyFaceplate_1[0u]) - 0.0625f) * 3.2f), 0f, 1f);
        blood_1 = smoothstep(0.089f, 0.193f, (diffuseColor[0u] - (1.37f * diffuseColor[1u])));
        dry_1 = (((1f - blood_1) * (1f - smoothstep(0.54f, 0.83f, tissue[1u]))) * (1f - tissue[2u]));
        let _e3146 = dx_2;
        let _e3148 = fit_2[3u];
        let _e3152 = (chart_1[1u] > 1f);
        phi_4690_ = _e3152;
        if _e3152 {
            phi_4690_ = (chart_1[0u] < 1f);
        }
        valley = (((_e3146 - _e3148) - (select(6.2f, 3f, phi_4690_) * sign(delta[0u]))) - (dy_2 * (0.51f - (0.0029f * dy_2))));
        span_4 = (smoothstep(-54f, -21f, dy_2) * (1f - smoothstep(41f, 78f, dy_2)));
        recess = (span_4 * (1f - smoothstep(4f, 25f, abs(valley))));
        hollow_1 = (span_4 * (1f - smoothstep(2f, 11f, abs(valley))));
        cheek_1 = ((dry_1 * recess) * (0.932f - (0.43f * compression)));
        ground = (pigment_2 * (0.934f - (0.102f * smoothstep(1f, 51f, dy_2))));
        shade_2 = max((ground - diffuseColor.xyz), vec3<f32>(0f, 0f, 0f));
        let _e3211 = (diffuseColor.xyz + (shade_2 * cheek_1));
        diffuseColor = vec4<f32>(_e3211.x, _e3211.y, _e3211.z, diffuseColor.w);
        let _e3227 = (diffuseColor.xyz * (1f - (((0.134f * hollow_1) * compression) * dry_1)));
        diffuseColor = vec4<f32>(_e3227.x, _e3227.y, _e3227.z, diffuseColor.w);
        tissue[3u] = mix(tissue[3u], 0.51f, (cheek_1 * 0.61f));
        width = (1f - smoothstep(18f, 48f, dx_2));
        nose = ((width * smoothstep(2f, 42f, browY)) * (1f - smoothstep(-1f, 21f, dy_2)));
        tip_1 = (width * (1f - smoothstep(3f, 34f, abs((dy_2 + 4f)))));
        key = (dry_1 * nose);
        neutral = (pigment_2 * vec3<f32>(1.029f, 0.99f, 1.017f));
        let _e3273 = (diffuseColor.xyz - (max(vec3<f32>(0f, 0f, 0f), (diffuseColor.xyz - neutral)) * (key * 0.813f)));
        diffuseColor = vec4<f32>(_e3273.x, _e3273.y, _e3273.z, diffuseColor.w);
        tissue[1u] = mix(tissue[1u], (0.179f + (0.029f * bodyFaceplate_1[3u])), ((0.84f * dry_1) * tip_1));
        septum = ((1f - smoothstep(6f, 34f, dx_2)) * (1f - smoothstep(3f, 18f, abs((dy_2 - 33f)))));
        returnLight_1 = ((dry_1 * septum) * (1f - smoothstep(0.17f, 0.43f, diffuseColor[1u])));
        let _e3313 = (diffuseColor.xyz + (vec3<f32>(0.139f, 0.112f, 0.091f) * returnLight_1));
        diffuseColor = vec4<f32>(_e3313.x, _e3313.y, _e3313.z, diffuseColor.w);
        bridge_1 = ((1f - smoothstep(23f, 64f, dx_2)) * (1f - smoothstep(13f, 57f, abs((browY + 7f)))));
        side_4 = smoothstep(4f, 46f, dx_2);
        notch = ((browY - 7f) - (side_4 * (11f + (6f * compression))));
        orbitalCover = ((((1f - smoothstep(31f, 67f, dx_2)) * (1f - smoothstep(8f, 43f, abs(notch)))) * (0.74f + (0.19f * side_4))) * (1f - tissue[1u]));
        tissue[1u] = (tissue[1u] * (1f - (0.77f * orbitalCover)));
        ease = ((bridge_1 * dry_1) * (0.548f + (0.378f * bodyFaceplate_1[2u])));
        root_1 = (pigment_2 * (0.914f - (0.263f * side_4)));
        let _e3381 = mix(diffuseColor.xyz, root_1, vec3((0.88f * ease)));
        diffuseColor = vec4<f32>(_e3381.x, _e3381.y, _e3381.z, diffuseColor.w);
        tissue[3u] = mix(tissue[3u], 0.508f, (0.87f * ease));
        furrow_1 = (((dx_2 - 11f) + (0.154f * browY)) + (sign(delta[0u]) * (2.89f + (4.2f * bodyFaceplate_1[3u]))));
        gather = ((ease * (1f - bodyFaceplate_1[2u])) * smoothstep(4f, 30f, -(browY)));
        line = (1f - smoothstep(0.53f, 5.67f, abs(furrow_1)));
        bank = (1f - smoothstep(0.61f, 7.24f, abs((furrow_1 - 6.7f))));
        let _e3436 = (diffuseColor.xyz * (1f + (gather * ((0.128f * bank) - (0.28f * line)))));
        diffuseColor = vec4<f32>(_e3436.x, _e3436.y, _e3436.z, diffuseColor.w);
        tissue[3u] = (tissue[3u] + (gather * ((0.14f * bank) - (0.132f * line))));
    }
    let _e3456 = (bodyFacevColor_1[0u] < -1.5f);
    phi_5025_ = _e3456;
    if _e3456 {
        phi_5025_ = (bodyFacevColor_1[0u] > -1.84f);
    }
    let lidMargin: bool = phi_5025_;
    let _e3462 = lidMargin;
    if _e3462 {
        let _e3463 = tissue;
        tissue = vec4<f32>(_e3463.x, vec2<f32>(0.12f, 0f).x, vec2<f32>(0.12f, 0f).y, _e3463.w);
    }
    let _e3471 = (bodyFaceheadPoint_1[2u] > 0.042f);
    phi_5041_ = _e3471;
    if _e3471 {
        phi_5041_ = (abs(bodyFaceheadPoint_1[1u]) < 0.037f);
    }
    let _e3477 = phi_5041_;
    phi_5052_ = _e3477;
    if _e3477 {
        let _e3478 = lidMargin;
        phi_5051_ = _e3478;
        if !(_e3478) {
            phi_5051_ = (bodyFacevColor_1[0u] > -0.5f);
        }
        phi_5052_ = phi_5051_;
    }
    let _e3486 = phi_5052_;
    phi_5058_ = _e3486;
    if _e3486 {
        phi_5058_ = (bodyFacevColor_1[0u] < 0.1f);
    }
    let _e3491 = phi_5058_;
    if _e3491 {
        cell_5 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        p_4 = (fract(cell_5) * 627f);
        side_5 = sign(bodyFaceheadPoint_1[0u]);
        let _e3507 = (cell_5[1u] < 1f);
        phi_5086_ = _e3507;
        if _e3507 {
            phi_5086_ = (cell_5[0u] < 1f);
        }
        old = phi_5086_;
        if (cell_5[1u] < 1f) {
            local_11 = select(vec4<f32>(324f, 280f, 81.5f, 12f), vec4<f32>(331f, 263f, 84.5f, 11f), vec4(old));
        } else {
            local_11 = select(vec4<f32>(332f, 256f, 87f, 11f), vec4<f32>(331f, 244f, 88.5f, 10f), vec4((cell_5[0u] < 1f)));
        }
        fit_3 = local_11;
        if (cell_5[1u] < 1f) {
            local_12 = select(vec3<f32>(0.716f, 0.556f, 0.501f), vec3<f32>(0.667f, 0.502f, 0.464f), vec3(old));
        } else {
            local_12 = select(vec3<f32>(0.645f, 0.483f, 0.424f), vec3<f32>(0.512f, 0.355f, 0.316f), vec3((cell_5[0u] < 1f)));
        }
        pigment_3 = local_12;
        x_3 = (((p_4[0u] - fit_3[0u]) * side_5) - fit_3[2u]);
        y = (fit_3[1u] - p_4[1u]);
        outer = (1f - smoothstep(34f, 73f, abs((x_3 + 4f))));
        cut_1 = smoothstep(0.077f, 0.181f, (diffuseColor[0u] - (1.39f * diffuseColor[1u])));
        dry_2 = (((outer * (1f - (0.88f * tissue[1u]))) * (1f - tissue[2u])) * (1f - (0.96f * cut_1)));
        brow_1 = (1f - smoothstep(11f, 34f, abs(((y - 25f) - (0.081f * x_3)))));
        arch_3 = (1f - smoothstep(0f, 17f, abs(((y - 36f) + ((0.004f * x_3) * x_3)))));
        hood = (smoothstep(2f, 16f, y) * (1f - smoothstep(34f, 69f, y)));
        skin_1 = (pigment_3 * ((0.711f + (0.114f * bodyFaceplate_1[2u])) + (0.111f * arch_3)));
        tone_4 = (clamp(((0.527f * hood) + (0.18f * brow_1)), 0f, 0.706f) * dry_2);
        let _e3624 = mix(diffuseColor.xyz, skin_1, vec3(tone_4));
        diffuseColor = vec4<f32>(_e3624.x, _e3624.y, _e3624.z, diffuseColor.w);
        tissue[3u] = mix(tissue[3u], 0.508f, (tone_4 * 0.78f));
        pad_1 = (((y + 24f) - ((0.0064f * x_3) * x_3)) - (0.136f * x_3));
        rim_3 = (1f - smoothstep(1.3f, 10f, abs(pad_1)));
        arc_1 = (1f - smoothstep(1f, 9f, abs((pad_1 + 11f))));
        eyeFloor = (1f - smoothstep(10f, 38f, abs((y + 21f))));
        clear = clamp((((0.37f * bodyFaceplate_1[2u]) + (0.096f * bodyFacerecovery_1[0u])) + (0.274f * step(0f, (side_5 * (bodyFacerecovery_1[1u] - 0.5f))))), 0f, 1f);
        inside = clamp((0.42f - (0.019f * x_3)), 0f, 1f);
        shade_3 = ((eyeFloor * outer) * (0.31f + (0.57f * inside)));
        orbitalCover = max(orbitalCover, (shade_3 * (1f - tissue[1u])));
        let _e3714 = (diffuseColor.xyz + ((((vec3<f32>(0.048f, 0.041f, 0.039f) * (0.67f + (0.73f * clear))) + (vec3<f32>(0.042f, 0.029f, 0.027f) * rim_3)) - ((vec3<f32>(0.029f, 0.032f, 0.019f) * arc_1) * (0.46f + inside))) * (dry_2 * eyeFloor)));
        diffuseColor = vec4<f32>(_e3714.x, _e3714.y, _e3714.z, diffuseColor.w);
        let _e3731 = (diffuseColor.xyz * mix(1f, clamp((0.825f / max(0.51f, bodyFacevColor_1[2u])), 0.98f, 1.31f), tissue[2u]));
        diffuseColor = vec4<f32>(_e3731.x, _e3731.y, _e3731.z, diffuseColor.w);
    }
    let _e3740 = (bodyFaceheadPoint_1[2u] > 0.035f);
    phi_5360_ = _e3740;
    if _e3740 {
        phi_5360_ = (bodyFaceheadPoint_1[1u] > -0.008f);
    }
    let _e3745 = phi_5360_;
    phi_5367_ = _e3745;
    if _e3745 {
        phi_5367_ = (bodyFaceheadPoint_1[1u] < 0.036f);
    }
    let _e3750 = phi_5367_;
    phi_5373_ = _e3750;
    if _e3750 {
        phi_5373_ = (bodyFacevColor_1[0u] > -0.5f);
    }
    let _e3755 = phi_5373_;
    phi_5379_ = _e3755;
    if _e3755 {
        phi_5379_ = (bodyFacevColor_1[0u] < 0.1f);
    }
    let _e3760 = phi_5379_;
    phi_5386_ = _e3760;
    if _e3760 {
        phi_5386_ = (abs(bodyFaceheadPoint_1[0u]) < 0.071f);
    }
    let _e3766 = phi_5386_;
    phi_5392_ = _e3766;
    if _e3766 {
        phi_5392_ = (tissue[2u] < 0.33f);
    }
    let _e3771 = phi_5392_;
    if _e3771 {
        cell_6 = (vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 2f);
        p_5 = (fract(cell_6) * 627f);
        let _e3784 = (cell_6[1u] < 1f);
        phi_5416_ = _e3784;
        if _e3784 {
            phi_5416_ = (cell_6[0u] < 1f);
        }
        old_1 = phi_5416_;
        let _e3792 = (cell_6[1u] > 1f);
        phi_5426_ = _e3792;
        if _e3792 {
            phi_5426_ = (cell_6[0u] < 1f);
        }
        dark = phi_5426_;
        if (cell_6[1u] < 1f) {
            local_13 = select(vec4<f32>(324f, 280f, 102f, 9f), vec4<f32>(331f, 263f, 106f, 13f), vec4(old_1));
        } else {
            local_13 = select(vec4<f32>(332f, 256f, 107f, 12f), vec4<f32>(331f, 244f, 109f, 11f), vec4(dark));
        }
        fit_4 = local_13;
        side_6 = sign(bodyFaceheadPoint_1[0u]);
        x_4 = ((p_5[0u] - fit_4[0u]) * side_6);
        y_1 = (fit_4[1u] - p_5[1u]);
        d_1 = (((x_4 - 36f) - (5.4f * bodyFaceplate_1[3u])) - (4.2f * bodyFaceplate_1[2u]));
        q_2 = clamp((d_1 / fit_4[2u]), 0f, 1f);
        clear_1 = bodyFaceplate_1[2u];
        age = bodyFacefibers_1[1u];
        sweep = ((0.5f * (bodyFacerecovery_1[0u] - 1.5f)) + ((0.257f * side_6) * ((2f * bodyFacerecovery_1[1u]) - 1f)));
        arch_4 = (((3.4f + (2.62f * bodyFaceplate_1[3u])) + (1.12f * age)) + select(0.08f, 1.47f, (cell_6[0u] > 0.99f)));
        center = (((((19.74f + (((arch_4 * 4f) * q_2) * (1f - q_2))) + ((6.17f + (5.83f * sweep)) * q_2)) + (clear_1 * (9.9f - (9.4f * q_2)))) + (side_6 * (1.48f + (1.8f * bodyFaceplate_1[3u])))) + (2.71f * (age - 0.5f)));
        b = (y_1 - center);
        toe = smoothstep(-9f, 17f, d_1);
        root_2 = (toe * (1f - smoothstep((0.57f + (0.077f * sweep)), (1.043f + (0.061f * sweep)), (d_1 / fit_4[2u]))));
        width_1 = ((fit_4[3u] * (0.524f + (0.847f * root_2))) * ((1f - (0.148f * bodyFaceplate_1[3u])) - (0.104f * sweep)));
        let _e3930 = b;
        let _e3933 = root_2;
        if ((abs(_e3930) < 24f) && (_e3933 > 0.001f)) {
            across_1 = ((b - ((1.61f * d_1) * (1f - (0.953f * q_2)))) + ((2.81f * sweep) * q_2));
            lod_1 = clamp(log2((0.0011f + (1.06f * max(length(eyeDx), length(eyeDy))))), 0f, 5.7f);
            let _e3958 = across_1;
            let _e3960 = d_1;
            let _e3963 = age;
            let _e3964 = side_6;
            let _e3968 = lod_1;
            bundle = portraitFiberPair(vec2f(.006*_e3958,.007*_e3960)+vec2f(_e3963,_e3964*.21),_e3968,0);
            grain_4 = ((1.71f * (bundle[0u] - 0.47f)) + (0.94f * (bundle[1u] - 0.39f)));
            body = (root_2 * (1f - smoothstep(0.11f, 1.26f, (abs((b + (3f * grain_4))) / width_1))));
            hair_1 = clamp((body * ((0.746f + (0.115f * sweep)) + (0.757f * grain_4))), 0f, 0.94f);
            cut_2 = smoothstep(0.081f, 0.16f, (diffuseColor[0u] - (1.39f * diffuseColor[1u])));
            hair_1 = (hair_1 * (1f - (0.93f * max(cut_2, tissue[1u]))));
            grey_1 = ((select(0.012f, 0.328f, old_1) + (0.23f * smoothstep(0.68f, 0.98f, age))) + (0.138f * max(0f, bodyFaceplate_1[3u])));
            strand_1 = (mix(0.121f, 0.38f, grey_1) + ((0.086f + (0.15f * grey_1)) * grain_4));
            let _e4039 = mix(diffuseColor.xyz, (vec3<f32>(1f, 0.866f, 0.762f) * strand_1), vec3(hair_1));
            diffuseColor = vec4<f32>(_e4039.x, _e4039.y, _e4039.z, diffuseColor.w);
            tissue[3u] = (tissue[3u] + (hair_1 * (0.03f + (0.128f * grain_4))));
        }
    }
    regions_1 = bodyFacevColor_1;
    let _e4057 = bodyFaceplate_1[0u];
    let _e4059 = magnification;
    let _e4061 = ((_e4057 < 0.5f) && (_e4059 > 0f));
    phi_5765_ = _e4061;
    if _e4061 {
        phi_5765_ = (bodyFacerecovery_1[0u] > 0.5f);
    }
    let _e4066 = phi_5765_;
    phi_5772_ = _e4066;
    if _e4066 {
        phi_5772_ = (bodyFacevColor_1[0u] < 0.2f);
    }
    let _e4071 = phi_5772_;
    phi_5778_ = _e4071;
    if _e4071 {
        phi_5778_ = (bodyFaceheadPoint_1[2u] > 0.028f);
    }
    let _e4076 = phi_5778_;
    if _e4076 {
        upper_1 = (step(0.5f, bodyFacevMapUv_1[1u]) * (1f - step(0.5f, bodyFacevMapUv_1[0u])));
        let _e4086 = (upper_1 > 0.5f);
        phi_5797_ = _e4086;
        if _e4086 {
            phi_5797_ = (bodyFaceheadPoint_1[1u] > 0.008f);
        }
        let _e4091 = phi_5797_;
        phi_5803_ = _e4091;
        if _e4091 {
            phi_5803_ = (bodyFaceheadPoint_1[0u] < 0.004f);
        }
        let _e4096 = phi_5803_;
        if _e4096 {
            p_6 = ((vec2<f32>(bodyFacevMapUv_1[0u], (1f - bodyFacevMapUv_1[1u])) * 1254f) - vec2<f32>(249f, 171f));
            strip = (1f - smoothstep(15f, 34f, abs((p_6[1u] + (0.4f * p_6[0u])))));
            intact = (strip * (1f - smoothstep(56f, 96f, abs(p_6[0u]))));
            if (intact > 0.005f) {
                clearUv = vec2<f32>((0.52711326f - bodyFacevMapUv_1[0u]), bodyFacevMapUv_1[1u]);
                let _e4129 = clearUv;
                let _e4130 = portraitmap(_e4129);
                healed = _e4130.xyz;
                age_1 = ((magnification * intact) * select(0.96f, 0.56f, (bodyFacerecovery_1[0u] < 1.5f)));
                let _e4146 = mix(diffuseColor.xyz, (healed * vec3<f32>(0.622f, 0.5f, 0.485f)), vec3(age_1));
                diffuseColor = vec4<f32>(_e4146.x, _e4146.y, _e4146.z, diffuseColor.w);
                tissue[1u] = (tissue[1u] * (1f - age_1));
                regions_1[0u] = mix(regions_1[0u], 0f, smoothstep(0.31f, 0.59f, age_1));
            }
        }
        jaw = smoothstep(-0.052f, 0.017f, -(bodyFaceheadPoint_1[1u]));
        scab = (((tissue[1u] * jaw) * (1f - tissue[2u])) * smoothstep(0.06f, 0.19f, (diffuseColor[0u] - diffuseColor[1u])));
        stage = ((magnification * step(1.5f, bodyFacerecovery_1[0u])) * scab);
        let _e4197 = (diffuseColor.xyz * (vec3(1f) - (vec3<f32>(0.268f, 0.09f, 0.06f) * stage)));
        diffuseColor = vec4<f32>(_e4197.x, _e4197.y, _e4197.z, diffuseColor.w);
        tissue[1u] = (tissue[1u] * (1f - (0.69f * stage)));
    }
    let _e4212 = bodyFacefibers_1[0u];
    param_19 = diffuseColor.xyz;
    param_20 = tissue;
    param_21 = regions_1;
    param_22 = bodyFaceheadPoint_1.xyz;
    param_23 = bodyFacevMapUv_1;
    param_24 = abs(_e4212);
    param_25 = bodyFaceskyPoint_1[2u];
    let _e4223 = bodyFacecomplexionvf3vf4vf3vf3vf2f1f1vf3f1f1f1_((&param_19), (&param_20), (&param_21), (&param_22), (&param_23), (&param_24), (&param_25), (&param_26), (&param_27), (&param_28), (&param_29));
    let glow: vec3<f32> = param_26;
    wet_1 = param_27;
    relief_1 = param_28;
    let thin_1: f32 = param_29;
    diffuseColor = vec4<f32>(_e4223.x, _e4223.y, _e4223.z, diffuseColor.w);
    relief_1 = (relief_1 + (1.41f * poreLift));
    wet_1 = clamp((wet_1 + (1.76f * poreLift)), 0f, 1f);
    let _e4245 = (bodyFacevColor_1[0u] > 4f);
    phi_5993_ = _e4245;
    if _e4245 {
        phi_5993_ = (abs(bodyFaceheadPoint_1[3u]) > 0.5f);
    }
    let _e4251 = phi_5993_;
    phi_5999_ = _e4251;
    if _e4251 {
        phi_5999_ = (bodyFacefibers_1[2u] > 0.5f);
    }
    let sweptTip: bool = phi_5999_;
    hairCover = select(0f, 1f, (bodyFacevColor_1[0u] > 1.95f));
    brushing = bodyFacevMapUv_1[0u];
    band_1 = 1f;
    let _e4266 = (abs(bodyFacefibers_1[0u]) > 0.015f);
    phi_6018_ = _e4266;
    if _e4266 {
        phi_6018_ = (bodyFacevColor_1[0u] >= 0f);
    }
    let _e4271 = phi_6018_;
    phi_6024_ = _e4271;
    if _e4271 {
        phi_6024_ = (bodyFacevColor_1[0u] < 1.5f);
    }
    if (phi_6024_ || sweptTip) {
        h_4 = bodyFaceheadPoint_1.xyz;
        let whisker: f32 = step(bodyFacefibers_1[0u], 0f);
        let _e4285 = bodyFacefibers_1[2u];
        let _e4287 = whisker;
        let clipped: bool = ((_e4285 < -0.5f) && (_e4287 < 0.5f));
        cap = vec2<f32>(0f, 0f);
        let _e4290 = clipped;
        if _e4290 {
            cap = ((h_4.xz + vec2<f32>(0f, 0.016f)) / vec2(max(0.5f, (0.79f + (6.35f * h_4[1u])))));
        }
        coil = ((1f - step(0.5f, bodyFacevMapUv_1[0u])) * (1f - step(0.5f, bodyFacevMapUv_1[1u])));
        tied = (step(0.5f, bodyFacevMapUv_1[0u]) * step(0.5f, bodyFacevMapUv_1[1u]));
        swept = (step(0.5f, bodyFacevMapUv_1[0u]) * (1f - step(0.5f, bodyFacevMapUv_1[1u])));
        let _e4325 = sweptTip;
        if _e4325 {
            coil = 0f;
            tied = 0f;
            swept = step(bodyFaceheadPoint_1[3u], 0f);
        }
        field_1 = vec2<f32>(0.478f, 0.397f);
        tufts = vec4<f32>(0.5f, 0.5f, 0.5f, 0.5f);
        if (magnification > 0f) {
            if (whisker > 0.5f) {
                lay = vec2<f32>(((h_4[0u] - ((0.69f * sign(h_4[0u])) * h_4[2u])) + ((1.9f * h_4[0u]) * h_4[1u])), (h_4[1u] - (0.37f * h_4[2u])));
            } else {
                let _e4357 = clipped;
                if _e4357 {
                    lay = (cap + (vec2<f32>(0.32f, -0.32f) * cap.yx));
                    lay = (lay + (sin(vec2<f32>(((84f * cap[1u]) + (27f * cap[0u])), ((82f * cap[0u]) - (24f * cap[1u])))) * 0.0023f));
                } else {
                    let _e4382 = sweptTip;
                    if _e4382 {
                        lay = vec2<f32>(((0.38f * bodyFacevMapUv_1[0u]) + (1.46f * bodyFacevColor_1[1u])), ((0.66f * bodyFacevMapUv_1[1u]) + (0.83f * bodyFacevColor_1[1u])));
                    } else {
                        if (max(tied, coil) < 0.5f) {
                            let _e4402 = swept;
                            param_30 = h_4;
                            param_31 = (1f - (2f * _e4402));
                            param_32 = bodyFacefibers_1[1u];
                            let _e4408 = bodyFacecombDirectionvf3f1f1_((&param_30), (&param_31), (&param_32));
                            lay = _e4408;
                        } else {
                            if (coil > 0.5f) {
                                lay = vec2<f32>(((h_4[0u] - (0.63f * h_4[2u])) + (0.26f * h_4[1u])), ((h_4[1u] - (0.49f * h_4[2u])) - (0.36f * h_4[0u])));
                                lay = (lay + (sin(vec2<f32>(((136f * h_4[1u]) + (47f * h_4[0u])), ((109f * h_4[2u]) + (52f * h_4[0u])))) * 0.0031f));
                            } else {
                                if (bodyFacefibers_1[2u] > 0.9f) {
                                    param_33 = h_4;
                                    let _e4455 = bodyFacefringeDirectionvf3_((&param_33));
                                    lay = _e4455;
                                } else {
                                    lay = vec2<f32>(((h_4[0u] + (0.39f * h_4[1u])) - (0.45f * h_4[2u])), ((h_4[1u] - (0.56f * h_4[2u])) + (0.14f * h_4[0u])));
                                    lay[0u] = (lay[0u] + (0.018f * sin((((h_4[1u] * 27f) + (h_4[2u] * 16f)) + bodyFacefibers_1[1u]))));
                                    let split_1: f32 = smoothstep(-0.001f, 0.001f, (h_4[0u] + 0.005f));
                                    lay[0u] = mix(lay[0u], (h_4[0u] + ((0.5f - split_1) * (((0.36f * (h_4[1u] - 0.071f)) - (0.34f * (h_4[2u] - 0.045f))) + (0.007f * sin(((h_4[1u] * 41f) + (h_4[2u] * 46f))))))), tied);
                                    lay[0u] = (lay[0u] + ((0.006f * sin(((39f * h_4[0u]) + (14f * h_4[2u])))) + (0.0027f * sin(((71f * h_4[0u]) + (33f * h_4[1u]))))));
                                }
                            }
                        }
                    }
                }
            }
            brushing = lay[0u];
            clump_1 = (lay + (vec2<f32>(((0.0041f + (0.0079f * tied)) * sin((((42f * h_4[0u]) + (23f * h_4[1u])) + (49f * h_4[2u])))), 0f) * (1f - max(whisker, coil))));
            let _e4576 = coil;
            let _e4578 = whisker;
            if ((_e4576 > 0.5f) && (_e4578 < 0.5f)) {
                clump_1 = vec2<f32>(((h_4[2u] + (0.47f * h_4[1u])) - (0.53f * h_4[0u])), ((h_4[0u] - (0.27f * h_4[1u])) + (0.47f * h_4[2u])));
            }
            scale_1 = mix(vec2<f32>(8.76f, 6.26f), vec2(mix(6.9f, 13.7f, whisker)), vec2(max(whisker, coil)));
            let _e4610 = clipped;
            if _e4610 {
                clump_1 = vec2<f32>((cap[1u] - (0.41f * cap[0u])), (cap[0u] + (0.41f * cap[1u])));
                scale_1 = vec2<f32>(4.81f, 4.34f);
            }
            let _e4624 = lay;
            let _e4625 = scale_1;
            let _e4627 = portraitfiberField((_e4624 * _e4625));
            shaft_2 = _e4627.xy;
            shaft_2[0u] = mix(shaft_2[0u], (0.08f + shaft_2[1u]), ((0.12f + (0.15f * tied)) * (1f - max(coil, whisker))));
            field_1 = mix(field_1, shaft_2, vec2(magnification));
            let _e4649 = clump_1;
            let _e4650 = whisker;
            let _e4651 = coil;
            let _e4657 = bodyFacefibers_1[1u];
            let _e4660 = portraitfiberField(((_e4649 * mix(vec2<f32>(3.88f, 2.97f), vec2<f32>(3.31f, 1.97f), vec2(max(_e4650, _e4651)))) + vec2(_e4657)));
            tufts = _e4660;
        }
        let _e4661 = magnification;
        let _e4663 = whisker;
        if ((_e4661 < 1f) && (_e4663 < 0.5f)) {
            lay_1 = vec2<f32>(((h_4[0u] - (0.53f * h_4[2u])) + (0.24f * h_4[1u])), ((h_4[1u] - (0.59f * h_4[2u])) + (0.16f * h_4[0u])));
            let _e4687 = clipped;
            if _e4687 {
                lay_1 = cap;
            }
            let _e4690 = !(clipped);
            phi_6541_ = _e4690;
            if _e4690 {
                phi_6541_ = (max(tied, coil) < 0.5f);
            }
            let bank_1: bool = phi_6541_;
            let _e4697 = bank_1;
            if _e4697 {
                let _e4698 = swept;
                param_34 = h_4;
                param_35 = (1f - (2f * _e4698));
                param_36 = bodyFacefibers_1[1u];
                let _e4704 = bodyFacecombDirectionvf3f1f1_((&param_34), (&param_35), (&param_36));
                lay_1 = _e4704;
            }
            let _e4705 = lay_1;
            let _e4708 = bodyFacefibers_1[1u];
            let _e4711 = portraitfiberField(((_e4705 * vec2<f32>(1.84f, 1.16f)) + vec2(_e4708)));
            let group: vec4<f32> = (_e4711 - vec4(0.5f));
            value_1 = dot(group.zw, vec2<f32>(0.91f, 0.63f));
            let _e4717 = bank_1;
            if _e4717 {
                value_1 = ((((0.74f * value_1) + (1.16f * group[0u])) + (0.34f * group[1u])) + 0.025f);
            }
            field_1 = (field_1 + ((vec2<f32>(0.44f, 0.59f) * (1f - magnification)) * value_1));
        }
        fleck = mix(field_1[0u], field_1[1u], max(coil, (0.63f * whisker)));
        let grey_2: f32 = smoothstep(0.47f, 1f, bodyFacefibers_1[1u]);
        color = mix(vec3<f32>(0.113f, 0.08f, 0.06f), vec3<f32>(0.3f, 0.193f, 0.126f), vec3(bodyFacefibers_1[1u]));
        color = mix(color, vec3<f32>(0.394f, 0.355f, 0.319f), vec3(grey_2));
        patches_1 = vec2<f32>(0.5f, 0.5f);
        if (magnification > 0f) {
            patches_1 = mix(patches_1, tufts.zw, vec2(magnification));
            fleck = mix(fleck, tufts[0u], ((0.26f * (1f - whisker)) * magnification));
        }
        let growth: f32 = (((0.5f * patches_1[0u]) + (0.32f * patches_1[1u])) + (0.18f * fleck));
        color = (color * ((0.47f + (0.89f * fleck)) + (0.24f * (growth - 0.42f))));
        color = (color + ((vec3<f32>(0.19f, 0.17f, 0.149f) * whisker) * smoothstep(0.5f, 0.87f, field_1[1u])));
        density_1 = smoothstep(0.046f, 0.99f, ((abs(bodyFacefibers_1[0u]) + (0.48f * (fleck - 0.44f))) + (0.47f * (growth - 0.5f))));
        let _e4812 = whisker;
        let _e4814 = clipped;
        if ((_e4812 < 0.5f) && !(_e4814)) {
            let edge_4: f32 = (((0.77f * (fleck - 0.44f)) + (0.61f * (growth - 0.5f))) + ((0.44f * (tufts[0u] - 0.47f)) * magnification));
            density_1 = smoothstep(0.034f, 0.91f, (abs(bodyFacefibers_1[0u]) + edge_4));
        }
        beard = (0.31f + (0.335f * smoothstep(0.28f, 0.98f, -(bodyFacefibers_1[0u]))));
        if (whisker > 0.5f) {
            let roots_1: f32 = clamp(-(bodyFacefibers_1[0u]), 0f, 1f);
            density_1 = mix(roots_1, density_1, (0.37f + (0.46f * roots_1)));
            beard = (beard * ((0.93f + (0.29f * (growth - 0.44f))) + (0.21f * roots_1)));
        }
        beard = (beard * (1f - (0.26f * grey_2)));
        let roots_2: f32 = smoothstep(0.69f, 0.99f, bodyFacefibers_1[0u]);
        density_1 = (density_1 * (mix((0.925f - (0.258f * tied)), (beard + (0.38f * (growth - 0.5f))), whisker) * (1f - (0.95f * wet_1))));
        density_1 = max(density_1, ((roots_2 * (0.982f - (0.129f * tied))) * (1f - (0.43f * wet_1))));
        color = (color * ((1f - (tied * (0.109f + (0.11f * (1f - smoothstep(0.042f, 0.091f, h_4[1u])))))) - (0.17f * swept)));
        let _e4913 = coil;
        let _e4915 = whisker;
        if ((_e4913 > 0.5f) && (_e4915 < 0.5f)) {
            let knot_1: f32 = ((0.62f * field_1[1u]) + (0.38f * mix(0.5f, tufts[1u], magnification)));
            color = (mix(vec3<f32>(0.124f, 0.096f, 0.083f), vec3<f32>(0.289f, 0.259f, 0.231f), vec3(grey_2)) * ((0.495f + (1.28f * knot_1)) + (0.78f * (growth - 0.45f))));
            density_1 = max(density_1, (smoothstep(0.57f, 0.94f, bodyFacefibers_1[0u]) * 0.995f));
            relief_1 = (relief_1 + (density_1 * ((0.39f * (knot_1 - 0.41f)) + (0.36f * (growth - 0.5f)))));
        }
        if (whisker < 0.5f) {
            let _e4957 = sweptTip;
            if _e4957 {
                density_1 = 0.979f;
            }
            let _e4958 = sweptTip;
            if _e4958 {
                local_14 = 1f;
            } else {
                local_14 = (density_1 * (1f - (0.48f * coil)));
            }
            hairCover = local_14;
            let fine_1: f32 = (((1.31f * (field_1[0u] - 0.47f)) + (0.64f * (tufts[0u] - 0.47f))) + ((0.29f + (0.47f * tied)) * (tufts[1u] - 0.39f)));
            band_1 = clamp((0.98f + mix((1.01f * (field_1[0u] - 0.47f)), fine_1, magnification)), 0.46f, 1.69f);
            if (coil < 0.5f) {
                color = mix(vec3<f32>(0.155f, 0.127f, 0.108f), vec3<f32>(0.252f, 0.191f, 0.156f), vec3(bodyFacefibers_1[1u]));
                color = mix(color, vec3<f32>(0.403f, 0.375f, 0.348f), vec3(grey_2));
                let front_1: f32 = smoothstep(-0.068f, 0.041f, h_4[2u]);
                let tuft: f32 = ((tufts[0u] - 0.474f) * magnification);
                let collar_1: f32 = (1f - smoothstep(0.37f, 0.97f, abs(bodyFacefibers_1[0u])));
                color = (color * (((0.972f + ((0.68f + (0.18f * front_1)) * (band_1 - 1f))) + (0.39f * tuft)) * (0.61f + (0.78f * growth))));
                let _e5030 = sweptTip;
                if _e5030 {
                    thinSweep = (step(0.5f, bodyFaceheadPoint_1[3u]) * (1f - step(0.85f, bodyFacefibers_1[2u])));
                    color = (color * ((0.985f + (0.32f * (bodyFacevColor_1[1u] - 0.21f))) + (0.457f * thinSweep)));
                } else {
                    color = (color * (1f - (0.26f * collar_1)));
                }
                relief_1 = (relief_1 + (density_1 * ((0.19f * tuft) + (0.082f * (band_1 - 1f)))));
                let _e5064 = swept;
                param_37 = h_4;
                param_38 = (1f - (2f * _e5064));
                param_39 = bodyFacefibers_1[1u];
                let _e5070 = bodyFacehairPartvf3f1f1_((&param_37), (&param_38), (&param_39));
                part_1 = abs(_e5070);
                let fork: f32 = (((1f - smoothstep(0.0007f, 0.007f, part_1)) * smoothstep(0.039f, 0.09f, h_4[1u])) * smoothstep(-0.071f, -0.021f, h_4[2u]));
                color = (color * (1f - ((fork * (0.25f + (0.28f * (0.5f - fleck)))) * (1f - tied))));
                let splitRoot: f32 = (1f - smoothstep(0.0001f, 0.0021f, (part_1 + (0.002f * (growth - 0.51f)))));
                color = (color + ((((vec3<f32>(0.153f, 0.113f, 0.095f) * fork) * splitRoot) * (1f - tied)) * (0.45f + (0.59f * fleck))));
            }
        }
        let _e5115 = clipped;
        if _e5115 {
            speckle = (((field_1[1u] - 0.39f) + (0.52f * (field_1[0u] - 0.47f))) + (0.29f * (tufts[3u] - tufts[2u])));
            group_1 = ((((0.65f * (tufts[1u] - 0.39f)) + (0.42f * (tufts[0u] - 0.47f))) + (0.32f * (growth - 0.47f))) * magnification);
            trace = ((0.91f * speckle) + (0.72f * group_1));
            cover_2 = clamp(((bodyFacefibers_1[0u] * (1f + (0.385f * trace))) + (0.089f * group_1)), 0f, 1f);
            density_1 = smoothstep(0.003f, 1.01f, cover_2);
            color = (mix(vec3<f32>(0.161f, 0.125f, 0.096f), vec3<f32>(0.481f, 0.434f, 0.389f), vec3(grey_2)) * (0.933f + (0.34f * trace)));
            band_1 = clamp((0.73f + (0.82f * trace)), 0.24f, 1.57f);
            hairCover = density_1;
            relief_1 = (relief_1 + (density_1 * ((0.19f * speckle) + (0.146f * group_1))));
        }
        let _e5194 = mix(diffuseColor.xyz, ((color * color) * bodyFacevColor_1[2u]), vec3(density_1));
        diffuseColor = vec4<f32>(_e5194.x, _e5194.y, _e5194.z, diffuseColor.w);
        relief_1 = (relief_1 + (density_1 * ((0.235f * (fleck - 0.47f)) + (0.049f * (growth - 0.5f)))));
        wet_1 = mix(wet_1, 0.14f, density_1);
    }
    let _e5216 = bodyFacevColor_1[0u];
    let _e5218 = sweptTip;
    if ((_e5216 > 4f) && !(_e5218)) {
        band_1 = (clamp((0.63f + ((1.19f * (relief_1 - 0.48f)) / 0.063f)), 0.56f, 1.61f) * (0.79f + (0.21f * hairAlpha)));
    } else {
        let _e5233 = (bodyFacevColor_1[0u] > 2.14f);
        phi_7191_ = _e5233;
        if _e5233 {
            phi_7191_ = (bodyFacevColor_1[0u] < 2.5f);
        }
        let _e5238 = phi_7191_;
        if _e5238 {
            band_1 = clamp((1f + (6.2f * (relief_1 - 0.524f))), 0.42f, 1.86f);
        }
    }
    totalEmissiveRadiance = (totalEmissiveRadiance + glow);
    roughnessFactor = mix(0.708f, 0.253f, wet_1);
    skinSurface = (((((1f - hairCover) * smoothstep(0.02f, 0.19f, thin_1)) * smoothstep(0.011f, 0.104f, diffuseColor[0u])) * smoothstep(-0.27f, 0f, bodyFacevColor_1[0u])) * smoothstep(-0.56f, -0.23f, bodyFacevColor_1[1u]));
    skinSurface = (skinSurface * (1f - orbitalCover));
    roughnessFactor = (roughnessFactor - ((skinSurface * (1f - smoothstep(0.28f, 0.64f, wet_1))) * (0.032f + (0.118f * wet_1))));
    normal = bodyFacesurfaceN_1;
    let geometric: vec3<f32> = normal;
    let _e5284 = bodyFacevViewPosition_1;
    param_40 = normal;
    param_41 = -(_e5284);
    param_42 = relief_1;
    param_43 = bodyFacevColor_1[0u];
    let _e5290 = bodyFaceskinNormalvf3vf3f1f1vf3_((&param_40), (&param_41), (&param_42), (&param_43), (&param_44));
    let skinPlane: vec3<f32> = param_44;
    normal = _e5290;
    let _e5292 = bodyFacevViewPosition_1;
    let _e5293 = (dpdx(_e5292)+dpdyFine(dpdxFine(_e5292)-dpdx(_e5292)));
    let _e5295 = -dpdy(brushing);
    let _e5298 = -dpdy(bodyFacevViewPosition_1);
    let _e5299 = brushing;
    let _e5300 = (dpdx(_e5299)+dpdyFine(dpdxFine(_e5299)-dpdx(_e5299)));
    let brushedAxis: vec3<f32> = ((_e5293 * _e5295) - (_e5298 * _e5300));
    specLoss = max(orbitalCover, clamp(-(thin_1), 0f, 1f));
    let key_1: vec3<f32> = bodyFacesunView_1;
    hairGain = vec3<f32>(0f, 0f, 0f);
    if (hairCover > 0.012f) {
        let _e5313 = (bodyFacevColor_1[0u] > 2.14f);
        phi_7298_ = _e5313;
        if _e5313 {
            phi_7298_ = (bodyFacevColor_1[0u] < 2.5f);
        }
        let loss: f32 = (select(0.74f, 0.57f, phi_7298_) * hairCover);
        gain = vec3<f32>(0f, 0f, 0f);
        if (magnification > 0f) {
            axis_1 = brushedAxis;
            let _e5327 = (bodyFacevColor_1[0u] > 1.95f);
            phi_7317_ = _e5327;
            if _e5327 {
                phi_7317_ = (bodyFacevColor_1[0u] < 2.5f);
            }
            let _e5332 = phi_7317_;
            if _e5332 {
                axis_1 = (bodyFaceskyPoint_1 - (normal * dot(bodyFaceskyPoint_1, normal)));
            }
            let tangent: vec3<f32> = (axis_1 * inverseSqrt(max(dot(axis_1, axis_1), 0.000000000000000000001f)));
            let view: vec3<f32> = zCastDirection(bodyFacevViewPosition_1);
            let halfRay: vec3<f32> = zCastDirection(view + key_1);
            let across_2: f32 = clamp(dot(normal, halfRay), 0f, 1f);
            let along: f32 = dot(halfRay, tangent);
            let sheen_1: f32 = pow(clamp((1f - (along * along)), 0f, 1f), 31f);
            let wash_1: f32 = pow(clamp((1f - (along * along)), 0f, 1f), 4f);
            let lobe: vec3<f32> = ((vec3<f32>(0.77f, 0.834f, 0.94f) * (0.0131f * sheen_1)) + (vec3<f32>(0.0037f, 0.0027f, 0.00183f) * wash_1));
            gain = ((bodyFacesunBeam_1 * lobe) * ((((band_1 * across_2) * across_2) * hairCover) * magnification));
            let _e5393 = (bodyFacevColor_1[0u] > 2.14f);
            phi_7402_ = _e5393;
            if _e5393 {
                phi_7402_ = (bodyFacevColor_1[0u] < 2.5f);
            }
            let _e5398 = phi_7402_;
            if _e5398 {
                sky = smoothstep(-0.49f, 0.82f, dot(normal, bodyFaceworldY_1));
                rim_4 = (1f - clamp(dot(normal, view), 0f, 1f));
                gain = (gain + (vec3<f32>(0.0038f, 0.0046f, 0.0053f) * ((((sky * (0.36f + (rim_4 * rim_4))) * (0.29f + (0.71f * wash_1))) * band_1) * magnification)));
            }
        }
        hairGain = gain;
        specLoss = (specLoss + loss);
    }
    alpha = 1f;
    if (bodyFacevColor_1[0u] > 4f) {
        alpha = hairAlpha;
    } else {
        let _e5435 = (bodyFacevColor_1[0u] > 1.5f);
        phi_7459_ = _e5435;
        if _e5435 {
            phi_7459_ = (bodyFacevColor_1[0u] < 2f);
        }
        let _e5440 = phi_7459_;
        if _e5440 {
            alpha = (bodyFacevColor_1[0u] - 1f);
        }
    }
    let _e5444 = geometric;
    let _e5445 = (dpdx(_e5444)+dpdyFine(dpdxFine(_e5444)-dpdx(_e5444)));
    let _e5448 = -dpdy(geometric);
    let dq: vec3<f32> = max(abs(_e5445), abs(_e5448));
    let r_1: f32 = min(1f, (max(0.045f, roughnessFactor) + max(dq[0u], max(dq[1u], dq[2u]))));
    let _e5464 = diffuseColor.xyz;
    bodyFacepigment_4 = vec4<f32>(_e5464.x, _e5464.y, _e5464.z, r_1);
    let _e5470 = normal;
    bodyFacereliefN = vec4<f32>(_e5470.x, _e5470.y, _e5470.z, specLoss);
    let _e5476 = skinPlane;
    bodyFaceplane_1 = vec4<f32>(_e5476.x, _e5476.y, _e5476.z, alpha);
    bodyFaceresponse = vec4<f32>(wet_1, thin_1, select(-1f, skinSurface, (bodyFacevColor_1[0u] < 1.5f)), 1f);
    let _e5490 = totalEmissiveRadiance;
    bodyFaceemission = vec4<f32>(_e5490.x, _e5490.y, _e5490.z, 0f);
    let _e5495 = hairGain;
    bodyFaceglint_1 = vec4<f32>(_e5495.x, _e5495.y, _e5495.z, 0f);
    return;
}

struct bodyFaceInput {mvMapUv:vec2f,mvColor:vec3f,mfibers:vec3f,mheadPoint:vec4f,mplate:vec4f,mrecovery:vec4f,mskyPoint:vec3f,mtintSkin:vec4f,mskinTravel:vec3f,msurfaceN:vec3f,mvViewPosition:vec3f,mworldY:vec3f,msunView:vec3f,msunBeam:vec3f}
struct bodyFaceOutput {mpigment:vec4f,mreliefN:vec4f,mplane:vec4f,mresponse:vec4f,memission:vec4f,mglint:vec4f}
fn bodyFace(q:bodyFaceInput,irisLight:vec3f)->bodyFaceOutput{
bodyFacevMapUv_1=q.mvMapUv;
bodyFacevColor_1=q.mvColor;
bodyFacefibers_1=q.mfibers;
bodyFaceheadPoint_1=q.mheadPoint;
bodyFaceplate_1=q.mplate;
bodyFacerecovery_1=q.mrecovery;
bodyFaceskyPoint_1=q.mskyPoint;
bodyFacetintSkin_1=q.mtintSkin;
bodyFaceskinTravel_1=q.mskinTravel;
bodyFacesurfaceN_1=q.msurfaceN;
bodyFacevViewPosition_1=q.mvViewPosition;
bodyFaceworldY_1=q.mworldY;
bodyFacesunView_1=q.msunView;
bodyFacesunBeam_1=q.msunBeam;
bodyFacemain_1(irisLight);
var out:bodyFaceOutput;
out.mpigment=bodyFacepigment_4;
out.mreliefN=bodyFacereliefN;
out.mplane=bodyFaceplane_1;
out.mresponse=bodyFaceresponse;
out.memission=bodyFaceemission;
out.mglint=bodyFaceglint_1;
return out;
}
var<private> faceScatterworldY_1: vec3<f32>;
var<private> faceScatterresult: vec3<f32>;
var<private> faceScatterbaseLight_1: vec3<f32>;
var<private> faceScatterdye_1: vec3<f32>;
var<private> faceScatterviewN_1: vec3<f32>;
var<private> faceScatterviewDir_1: vec3<f32>;
var<private> faceScattercoat_1: vec3<f32>;
var<private> faceScattersunView_1: vec3<f32>;
var<private> faceScatterindirectLight_1: vec3<f32>;
var<private> faceScattergeometricN_1: vec3<f32>;
var<private> faceScatterkeyLight_1: vec3<f32>;
var<private> faceScattersunBeam_1: vec3<f32>;

fn faceScatterscatterSkinvf3vf3vf3vf3f1vf3f1vf3f1vf3vf3vf3_(lit: ptr<function, vec3<f32>>, base: ptr<function, vec3<f32>>, N: ptr<function, vec3<f32>>, V: ptr<function, vec3<f32>>, wet: ptr<function, f32>, L: ptr<function, vec3<f32>>, thin: ptr<function, f32>, indirect: ptr<function, vec3<f32>>, exposed: ptr<function, f32>, plane: ptr<function, vec3<f32>>, direct: ptr<function, vec3<f32>>, beam: ptr<function, vec3<f32>>) -> vec3<f32> {
    var nv: f32;
    var edge: f32;
    var rim: f32;
    var lens: f32;
    var R: vec3<f32>;
    var up: vec3<f32>;
    var horizon: f32;
    var altitude: f32;
    var nl: f32;
    var facing: f32;
    var liquid: f32;
    var light: vec3<f32>;
    var fill: f32;
    var diffuse: f32;
    var smoothKey: f32;
    var path: vec3<f32>;
    var wrap: vec3<f32>;
    var energy: vec3<f32>;
    var incident: vec3<f32>;
    var through: f32;
    var spill: vec3<f32>;
    var boundary: vec3<f32>;
    var diffusion: vec3<f32>;
    var ground: vec3<f32>;
    var elevation: f32;
    var side: f32;
    var opening: f32;
    var key: f32;
    var gleam: f32;
    var oil: f32;
    var cloud: f32;
    var reflection: vec3<f32>;
    var shine: f32;
    var glint: vec3<f32>;
    var highlight: f32;
    var arc: f32;
    var strip: f32;
    var bounce: f32;
    var spark: f32;
    var spec: f32;
    var sky: f32;
    var sheen: vec3<f32>;
    var water: f32;

    let _e199 = (*N);
    let _e200 = (*V);
    nv = clamp(dot(_e199, _e200), 0f, 1f);
    let _e203 = nv;
    edge = (1f - _e203);
    let _e205 = edge;
    let _e206 = edge;
    let _e208 = edge;
    rim = ((_e205 * _e206) * _e208);
    let _e210 = (*thin);
    lens = clamp(-(_e210), 0f, 1f);
    let _e213 = (*thin);
    (*thin) = max(0f, _e213);
    let _e215 = (*V);
    let _e217 = (*N);
    R = reflect(-(_e215), _e217);
    let _e219 = faceScatterworldY_1;
    up = _e219;
    let _e220 = R;
    let _e221 = up;
    horizon = dot(_e220, _e221);
    let _e223 = (*plane);
    let _e224 = up;
    altitude = dot(_e223, _e224);
    let _e226 = (*N);
    let _e227 = (*L);
    nl = dot(_e226, _e227);
    let _e229 = (*plane);
    let _e230 = (*L);
    facing = dot(_e229, _e230);
    let _e232 = (*wet);
    liquid = smoothstep(0.54f, 0.93f, _e232);
    let _e234 = (*indirect);
    let _e235 = (*base);
    light = clamp((_e234 / max(vec3<f32>(0.007f, 0.007f, 0.007f), _e235)), vec3<f32>(0f, 0f, 0f), vec3<f32>(1.39f, 1.39f, 1.39f));
    let _e239 = light;
    fill = dot(_e239, vec3<f32>(0.27f, 0.57f, 0.16f));
    let _e241 = (*exposed);
    let _e242 = (*wet);
    let _e244 = (*wet);
    diffuse = (_e241 * (1f - ((0.76f * _e242) * _e244)));
    let _e248 = facing;
    let _e250 = nl;
    smoothKey = (max(0f, _e248) - max(0f, _e250));
    let _e253 = (*thin);
    path = (vec3<f32>(0.543f, 0.235f, 0.124f) * (0.36f + (1.09f * _e253)));
    let _e257 = facing;
    let _e258 = facing;
    let _e260 = path;
    let _e261 = path;
    let _e266 = facing;
    wrap = ((sqrt((vec3((_e257 * _e258)) + (_e260 * _e261))) - vec3(abs(_e266))) * 0.5f);
    let _e271 = (*beam);
    let _e273 = (*base);
    energy = ((_e271 * 0.31831f) * _e273);
    let _e275 = energy;
    let _e276 = (*direct);
    let _e277 = nl;
    incident = min(_e275, (_e276 / vec3(max(0.082f, _e277))));
    let _e282 = (*V);
    let _e283 = (*L);
    through = max(0f, dot(_e282, -(_e283)));
    let _e287 = energy;
    let _e288 = (*indirect);
    spill = min(_e287, (_e288 * 1.26f));
    let _e291 = spill;
    let _e292 = incident;
    let _e293 = spill;
    let _e296 = nl;
    boundary = mix(_e291, min(_e292, (_e293 * 1.68f)), vec3(smoothstep(0.018f, 0.23f, _e296)));
    let _e300 = wrap;
    let _e301 = boundary;
    let _e304 = incident;
    let _e305 = smoothKey;
    diffusion = (((_e300 * _e301) * vec3<f32>(1.04f, 0.82f, 0.67f)) + ((_e304 * _e305) * vec3<f32>(0.72f, 0.43f, 0.29f)));
    let _e309 = spill;
    let _e310 = through;
    let _e311 = through;
    let _e313 = through;
    let _e315 = (*thin);
    let _e317 = rim;
    let _e323 = diffusion;
    diffusion = (_e323 + ((_e309 * ((((_e310 * _e311) * _e313) * _e315) * (0.2f + (1.73f * _e317)))) * vec3<f32>(1.55f, 0.259f, 0.046f)));
    let _e325 = altitude;
    ground = (vec3<f32>(0.149f, 0.124f, 0.103f) * (1f - smoothstep(-0.47f, 0.49f, _e325)));
    let _e329 = (*L);
    let _e330 = up;
    elevation = dot(_e329, _e330);
    let _e332 = facing;
    let _e333 = altitude;
    let _e334 = elevation;
    let _e337 = elevation;
    side = ((_e332 - (_e333 * _e334)) * clamp((1.69f * _e337), 0f, 1f));
    let _e341 = (*indirect);
    let _e342 = ground;
    let _e343 = altitude;
    let _e347 = side;
    let _e351 = diffusion;
    diffusion = (_e351 + (_e341 * (((_e342 + (vec3<f32>(0.34f, 0.408f, 0.451f) * _e343)) - vec3<f32>(0.031f, 0.037f, 0.043f)) + (vec3<f32>(0.342f, 0.446f, 0.513f) * _e347))));
    let _e353 = horizon;
    opening = smoothstep(-0.1f, 0.54f, _e353);
    let _e355 = R;
    let _e356 = (*L);
    key = clamp(dot(_e355, _e356), 0f, 1f);
    let _e359 = key;
    let _e360 = key;
    gleam = (_e359 * _e360);
    let _e362 = gleam;
    let _e363 = gleam;
    gleam = (_e363 * _e362);
    let _e365 = gleam;
    let _e366 = gleam;
    gleam = (_e366 * _e365);
    let _e368 = (*wet);
    let _e371 = liquid;
    oil = ((0.108f + (1.44f * _e368)) * (1f - (0.78f * _e371)));
    let _e375 = opening;
    let _e376 = horizon;
    let _e381 = gleam;
    let _e382 = gleam;
    let _e384 = gleam;
    cloud = ((0.037f + (_e375 * (0.57f + (0.71f * _e376)))) + (_e381 * (0.135f + ((3.45f * _e382) * _e384))));
    let _e389 = fill;
    let _e392 = oil;
    let _e394 = rim;
    let _e398 = cloud;
    reflection = ((((vec3<f32>(0.839f, 0.935f, 1f) * min(1.22f, _e389)) * _e392) * (0.034f + (0.163f * _e394))) * _e398);
    let _e400 = fill;
    let _e402 = rim;
    let _e404 = edge;
    let _e406 = (*wet);
    let _e409 = altitude;
    let _e413 = reflection;
    reflection = (_e413 + (vec3<f32>(0.119f, 0.089f, 0.061f) * ((((min(1f, _e400) * _e402) * _e404) * (1f - _e406)) * smoothstep(-0.58f, 0.32f, _e409))));
    let _e415 = diffusion;
    let _e416 = diffuse;
    let _e418 = reflection;
    let _e419 = (*exposed);
    let _e422 = (*lit);
    (*lit) = (_e422 + ((_e415 * _e416) + (_e418 * _e419)));
    let _e424 = (*wet);
    let _e426 = lens;
    if ((_e424 > 0.46f) && (_e426 < 1f)) {
        let _e429 = (*N);
        let _e430 = (*V);
        let _e431 = (*L);
        shine = max(dot(_e429, zCastDirection(_e430 + _e431)), 0f);
        let _e436 = (*L);
        let _e439 = (*L);
        let _e442 = lens;
        glint = normalize(mix(((_e436 * 0.41f) + vec3<f32>(-0.16f, 0.39f, 0.89f)), ((_e439 * 0.57f) + vec3<f32>(-0.12f, 0.12f, 1.41f)), vec3(_e442)));
        let _e446 = R;
        let _e447 = glint;
        highlight = max(0f, dot(_e446, _e447));
        let _e450 = horizon;
        let _e452 = R[0u];
        let _e458 = R[2u];
        let _e461 = R[0u];
        arc = ((_e450 + (0.043f * sin((19f * _e452)))) + (0.026f * sin(((31f * _e458) + (8f * _e461)))));
        let _e467 = arc;
        let _e469 = arc;
        let _e474 = R[2u];
        strip = ((smoothstep(0.18f, 0.21f, _e467) * (1f - smoothstep(0.35f, 0.61f, _e469))) * smoothstep(0.13f, 0.65f, _e474));
        let _e477 = R;
        bounce = max(0f, dot(_e477, vec3<f32>(-0.572f, -0.213f, 0.792f)));
        let _e480 = highlight;
        let _e483 = bounce;
        spark = ((1.86f * pow(_e480, 231f)) + (0.76f * pow(_e483, 174f)));
        let _e487 = (*wet);
        let _e488 = (*wet);
        let _e490 = shine;
        let _e493 = liquid;
        let _e496 = shine;
        spec = ((_e487 * _e488) * ((0.062f * pow(_e490, 24f)) + ((0.18f + (1.37f * _e493)) * pow(_e496, 216f))));
        let _e501 = (*wet);
        let _e502 = (*wet);
        let _e504 = arc;
        let _e507 = rim;
        sky = (((_e501 * _e502) * smoothstep(0.1f, 0.38f, _e504)) * (0.033f + (0.17f * _e507)));
        let _e511 = liquid;
        let _e512 = highlight;
        let _e515 = spark;
        let _e517 = strip;
        let _e521 = spec;
        let _e523 = sky;
        sheen = (vec3<f32>(0.89f, 0.94f, 1f) * (((_e511 * (((0.126f * pow(_e512, 48f)) + _e515) + (0.144f * _e517))) + _e521) + _e523));
        let _e526 = arc;
        let _e528 = arc;
        water = (smoothstep(-0.09f, 0.14f, _e526) * (1f - smoothstep(0.23f, 0.59f, _e528)));
        let _e532 = (*wet);
        let _e534 = fill;
        let _e538 = sheen;
        let _e539 = water;
        let _e542 = R[2u];
        let _e545 = lens;
        let _e549 = (*lit);
        (*lit) = (_e549 + (mix(_e538, ((vec3<f32>(0.009f, 0.013f, 0.017f) * _e539) * smoothstep(0.38f, 0.85f, _e542)), vec3(_e545)) * (smoothstep(0.46f, 0.673f, _e532) * min(1.12f, (_e534 * 1.67f)))));
    }
    let _e551 = (*lit);
    return _e551;
}

fn faceScattermain_1() {
    var param: vec3<f32>;
    var param_1: vec3<f32>;
    var param_2: vec3<f32>;
    var param_3: vec3<f32>;
    var param_4: f32;
    var param_5: vec3<f32>;
    var param_6: f32;
    var param_7: vec3<f32>;
    var param_8: f32;
    var param_9: vec3<f32>;
    var param_10: vec3<f32>;
    var param_11: vec3<f32>;

    let _e156 = faceScatterbaseLight_1;
    param = _e156;
    let _e157 = faceScatterdye_1;
    param_1 = _e157;
    let _e158 = faceScatterviewN_1;
    param_2 = _e158;
    let _e159 = faceScatterviewDir_1;
    param_3 = _e159;
    let _e161 = faceScattercoat_1[0u];
    param_4 = _e161;
    let _e162 = faceScattersunView_1;
    param_5 = _e162;
    let _e164 = faceScattercoat_1[1u];
    param_6 = _e164;
    let _e165 = faceScatterindirectLight_1;
    param_7 = _e165;
    let _e167 = faceScattercoat_1[2u];
    param_8 = _e167;
    let _e168 = faceScattergeometricN_1;
    param_9 = _e168;
    let _e169 = faceScatterkeyLight_1;
    param_10 = _e169;
    let _e170 = faceScattersunBeam_1;
    param_11 = _e170;
    let _e171 = faceScatterscatterSkinvf3vf3vf3vf3f1vf3f1vf3f1vf3vf3vf3_((&param), (&param_1), (&param_2), (&param_3), (&param_4), (&param_5), (&param_6), (&param_7), (&param_8), (&param_9), (&param_10), (&param_11));
    faceScatterresult = _e171;
    return;
}

struct faceScatterInput {mbaseLight:vec3f,mdye:vec3f,mviewN:vec3f,mviewDir:vec3f,mcoat:vec3f,mworldY:vec3f,msunView:vec3f,msunBeam:vec3f,mindirectLight:vec3f,mgeometricN:vec3f,mkeyLight:vec3f}
struct faceScatterOutput {mresult:vec3f}
fn faceScatter(q:faceScatterInput)->faceScatterOutput{
faceScatterbaseLight_1=q.mbaseLight;
faceScatterdye_1=q.mdye;
faceScatterviewN_1=q.mviewN;
faceScatterviewDir_1=q.mviewDir;
faceScattercoat_1=q.mcoat;
faceScatterworldY_1=q.mworldY;
faceScattersunView_1=q.msunView;
faceScattersunBeam_1=q.msunBeam;
faceScatterindirectLight_1=q.mindirectLight;
faceScattergeometricN_1=q.mgeometricN;
faceScatterkeyLight_1=q.mkeyLight;
faceScattermain_1();
var out:faceScatterOutput;
out.mresult=faceScatterresult;
return out;
}

// Last Light v3 heads.sculpt, in the four original 627 px charts. Deepen
// the sockets and hollow below the zygoma without tinting teeth, wet
// injuries, hair or the inside of the mouth. UVs follow the jaw and blink.
fn portraitHollows(dye:vec3f,uv:vec2f,depth:f32,skin:f32,row:f32,slope:f32)->vec3f{
 if(skin<=0.){return dye;}
 let chart=vec2f(uv.x,1.-uv.y)*2.;
 let id=min(3u,u32(chart.x)+2u*u32(chart.y));
 // Eye midpoint, half spacing and malar height from heads.js sculpt.
 let guide=array<vec4f,4>(vec4f(330.5,262.5,84.5,68.),vec4f(323.5,280.,81.5,82.),
                            vec4f(331.5,244.,88.5,79.),vec4f(330.,256.,87.,66.))[id];
 let tile=fract(chart)*627.-guide.xy;
 let x=abs(tile.x);
 let pit=vec2f((x-guide.z)/66.,(tile.y+slope*(x-guide.z)-5.)/48.);
 let socket=1.-smoothstep(.09,1.61,dot(pit,pit));
 let cheek=vec2f((x-116.)/52.,(tile.y-151.-.26*(x-111.))/64.);
 let hollow=(1.-smoothstep(.08,1.58,dot(cheek,cheek)))*(.72+.28*vec4f(.82,.39,.32,.71)[id]);
 let arch=vec2f((x-114.)/61.,(tile.y-guide.w+.33*(x-114.))/29.);
 let bone=1.-smoothstep(.06,1.23,dot(arch,arch));
 let front=smoothstep(.008,.046,depth);
 let dry=clamp(skin*1.6,0.,1.)*(1.-smoothstep(.016,.096,dye.r-1.94*dye.g));
 var pallor=zCastPallor(dye);
 if(row== -1.){pallor=pallor*vec3f(1.19,1.34,1.49)+vec3f(.034,.05,.058);}
 if(row== -2.){pallor*=vec3f(.89,1.17,.64);}
 let planes=vec3f(1.)+front*(.62*bone-.74*hollow-vec3f(.946,.968,.89)*socket);
 return mix(dye,pallor*planes,dry);
}
fn keep(c:VertexOutput)->bool{return c.frontFacing;}
fn fragment(c:VertexOutput)->vec4f{
 let beam=zCastAxis();
 let keyView=skinInView(beam);
 let sunKey=zCastKey();
 let up=skinInView(vec3f(0.,1.,0.));
 let basis=zCastBasis(c.coatNormal);
 let args=bodyFaceInput(c.mUv,c.mvColor,c.mfibers,c.mheadPoint,c.mplate,c.mrecovery,c.mskyPoint,c.mtintSkin,
  c.mskinTravel,skinInView(basis),skinInView(camera.at-c.at),up,keyView,sunKey);
 let row=round(c.rideRow);
 let iris=portraitIris(row);
 let p=bodyFace(args,iris.rgb);
 let flesh=portraitHollows(p.mpigment.rgb,c.mUv,c.mheadPoint.z,p.mresponse.z,row,iris.w);
 // Keep the Guard's changing stop/go signals confined to the eyes.
 let rimTint=select(iris.rgb,vec3f(0.),row< -2.);
 let s=WestFinish(flesh,c.at,skinInWorld(p.mreliefN.xyz),p.mpigment.w,p.mreliefN.w,p.memission.rgb,p.mplane,
  rimTint,vec4f(23.,p.mresponse.xyz));
 let light=zCastLight(s,basis,beam,sunKey);
 var result=light.lit+(s.emissive-light.spec*s.metalness);
 let coverage=s.day.w;
 if(coverage>=0.){
  let near=1.-smoothstep(12.25,34.,light.range2);
  let plane=s.coat.xyz;
  let viewN=p.mreliefN.xyz;
  let broad=vec3f(.31,.17,.071)*max(0.,.35-abs(dot(viewN,keyView)))+
    vec3f(.229,.301,.335)*dot(plane,keyView)*clamp(1.64*dot(keyView,up),0.,1.)+
    vec3f(.104,.157,.193)*dot(plane,up);
  let farColor=result+light.indirect*broad*coverage;
  if(near>0.){
   let scatter=faceScatterInput(result,s.color,viewN,skinInView(light.v),s.day.yzw,up,keyView,
    sunKey,light.indirect,plane,light.key);
   result=mix(farColor,faceScatter(scatter).mresult,near);
  }else{result=farColor;}
 }
 return vec4f(aerial(result+p.mglint.rgb,c.at),1.);
}
`;
