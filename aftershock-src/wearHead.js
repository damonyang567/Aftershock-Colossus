import {textures as images,surface} from "./outbreak/cast/art/head.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
import {buffers as cast} from "./outbreak/cast/dress.js";
export const buffers=cast;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearHead_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<storage,read> castGeometry:array<u32>;
var<storage,read> castNearGeometry:array<u32>;
var<storage,read> castPose:array<f32>;

fn castF(a:u32)->f32 {return bitcast<f32>(castGeometry[a]);}
fn castU(a:u32)->u32 {return (castGeometry[a>>1u]>>((a&1u)*16u))&65535u;}
fn castH(a:u32)->f32 {return f32(castU(a));}
fn castUV(a:u32)->f32 {return f32(castU(a))/65535.;}
fn castSN(a:u32)->f32 {
 let signedValue=bitcast<i32>(castU(a)<<16u)>>16u;
 return max(-1.,f32(signedValue)/32767.);
}
fn castByte(a:u32)->f32 {
 let signedValue=bitcast<i32>(castGeometry[a>>2u]<<((3u-(a&3u))*8u))>>24u;
 return max(-1.,f32(signedValue)/127.);
}
// Only the Max materials link this reader. Both sets of attributes
// have one logical address space, including the shared shoe silhouette.
fn castBothWord(a:u32)->u32 {
 if(a<310997u){return castGeometry[a];}
 return castNearGeometry[a-310997u];
}
fn castBothF(a:u32)->f32 {return bitcast<f32>(castBothWord(a));}
fn castBothU(a:u32)->u32 {return (castBothWord(a>>1u)>>((a&1u)*16u))&65535u;}
fn castBothH(a:u32)->f32 {return f32(castBothU(a));}
fn castBothUV(a:u32)->f32 {return f32(castBothU(a))/65535.;}
fn castBothSN(a:u32)->f32 {
 let signedValue=bitcast<i32>(castBothU(a)<<16u)>>16u;
 return max(-1.,f32(signedValue)/32767.);
}
fn castBothByte(a:u32)->f32 {
 let signedValue=bitcast<i32>(castBothWord(a>>2u)<<((3u-(a&3u))*8u))>>24u;
 return max(-1.,f32(signedValue)/127.);
}
fn castFour(a:u32)->vec4f {return vec4f(castPose[a],castPose[a+1u],castPose[a+2u],castPose[a+3u]);}
fn castMatrix(a:u32)->mat4x4f {return mat4x4f(castFour(a),castFour(a+4u),castFour(a+8u),castFour(a+12u));}
var<private> castHeadvColor: vec3<f32>;
var<private> castHeadcolor_1: vec3<f32>;
var<private> castHeadinstanceColor_1: vec3<f32>;
var<private> castHeadskyPoint: vec3<f32>;
var<private> castHeadnormal_1: vec3<f32>;
var<private> castHeadportraitFit_1: vec4<f32>;
var<private> castHeadsnarl_1: vec4<f32>;
var<private> castHeadjawPose_1: vec4<f32>;
var<private> castHeadposition_1: vec3<f32>;
var<private> castHeadheadPoint: vec4<f32>;
var<private> castHeadtintSkin: vec4<f32>;
var<private> castHeadfittedStudy_1: vec4<f32>;
var<private> castHeadboneShape_1: vec4<f32>;
var<private> castHeadplate: vec4<f32>;
var<private> castHeadaxisA_1: vec4<f32>;
var<private> castHeadaxisB_1: vec4<f32>;
var<private> castHeadaxisC_1: vec4<f32>;
var<private> castHeaduv_1: vec2<f32>;
var<private> castHeadrecovery: vec4<f32>;
var<private> castHeadtoCamera_1: vec4<f32>;
var<private> castHeadgroom_1: vec4<f32>;
var<private> castHeadexpression_1: vec4<f32>;
var<private> castHeadfibers: vec3<f32>;
var<private> castHeadskinTravel: vec3<f32>;
var<private> castHeadpoint: vec3<f32>;
var<private> castHeadsurface: vec3<f32>;


fn castHeadmain_1() {
    var objectNormal: vec3<f32>;
    var transformed: vec3<f32>;
    var indexable: array<vec3<f32>, 16>;
    var study: vec4<f32>;
    var profile: f32;
    var fitted: f32;
    var jawline: f32;
    var lowerFit: f32;
    var layer: f32;
    var local: f32;
    var local_1: f32;
    var sink: f32;
    var local_2: f32;
    var local_3: f32;
    var local_4: f32;
    var blink: f32;
    var unfocused: f32;
    var acquire: f32;
    var parallax: vec2<f32>;
    var lids: f32;
    var toEye: vec3<f32>;
    var range2_: f32;
    var aim: vec3<f32>;
    var sky: vec3<f32>;
    var gaze: f32;
    var attend: f32;
    var focus: f32;
    var side_1: f32;
    var wander: f32;
    var drift: vec2<f32>;
    var glance: f32;
    var aimAt: vec2<f32>;
    var searching: f32;
    var hair: f32;
    var height: f32;
    var bob: bool;
    var local_5: f32;
    var local_6: f32;
    var midline: f32;
    var seat: f32;
    var muzzle: f32;
    var chin: f32;
    var local_7: vec4<f32>;
    var tone: f32;
    var scalp: f32;
    var masks: f32;
    var clip: f32;
    var local_8: f32;
    var temple: f32;
    var arch: f32;
    var nape: f32;
    var corner_1: f32;
    var burn: f32;
    var rim_1: f32;
    var edge_1: f32;
    var buzz: f32;
    var shadow: f32;
    var frontHair: f32;
    var recession: f32;
    var part_1: f32;
    var thinCut: f32;
    var shade_2: f32;
    var down: f32;
    var tissue: f32;
    var low: f32;
    var path: f32;
    var pad_2: f32;
    var fold_1: f32;
    var load: f32;
    var slack_1: f32;
    var lid: f32;
    var span_1: f32;
    var cant: f32;
    var tilt_1: f32;
    var narrow: f32;
    var stare: f32;
    var weight: f32;
    var hood: f32;
    var load_1: f32;
    var openingScale: f32;
    var closeEye: f32;
    var upper: f32;
    var followEye: f32;
    var lower_1: f32;
    var top: bool;
    var open: f32;
    var travel: f32;
    var scale: f32;
    var offset: f32;
    var local_9: f32;
    var pulse: f32;
    var swing: vec2<f32>;
    var turn: f32;
    var fall: f32;
    var sweep_1: f32;
    var free: f32;
    var local_10: f32;
    var radius: vec2<f32>;
    var arc_2: vec2<f32>;
    var axis: vec3<f32>;
    var hidden: bool;
    var local_11: bool;
    var local_12: bool;
    var local_13: bool;
    var phi_37_: bool;
    var phi_53_: bool;
    var phi_65_: bool;
    var phi_231_: bool;
    var phi_807_: bool;
    var phi_1330_: bool;
    var phi_1343_: bool;
    var phi_1349_: bool;
    var phi_1511_: bool;
    var phi_1540_: bool;
    var phi_1546_: bool;
    var phi_3307_: bool;
    var phi_3318_: bool;
    var phi_3350_: bool;
    var phi_3356_: bool;
    var phi_3362_: bool;
    var phi_3369_: bool;
    var phi_3375_: bool;
    var phi_3381_: bool;
    var phi_3621_: bool;
    var phi_3636_: bool;
    var phi_3642_: bool;
    var phi_3648_: bool;
    var phi_3655_: bool;
    var phi_3676_: bool;
    var phi_3682_: bool;
    var phi_3688_: bool;
    var phi_3697_: bool;
    var phi_3715_: bool;
    var phi_3721_: bool;
    var phi_3727_: bool;
    var phi_3815_: bool;
    var phi_4401_: bool;
    var phi_4408_: bool;
    var phi_4414_: bool;
    var phi_4420_: bool;
    var phi_4596_: bool;
    var phi_4853_: bool;
    var phi_4944_: bool;
    var phi_4992_: bool;
    var phi_5132_: bool;
    var phi_5431_: bool;
    var phi_5458_: bool;
    var phi_5459_: bool;
    var phi_5460_: bool;
    var phi_5471_: bool;
    var phi_5493_: bool;
    var phi_5494_: bool;
    var phi_5495_: bool;
    castHeadvColor = (castHeadcolor_1 * castHeadinstanceColor_1);
    castHeadskyPoint = vec3<f32>(0f, 0f, 0f);
    objectNormal = castHeadnormal_1;
    let _e865 = (castHeadcolor_1[0u] > -0.3f);
    phi_37_ = _e865;
    if _e865 {
        phi_37_ = (castHeadcolor_1[0u] < 0.3f);
    }
    let _e870 = phi_37_;
    phi_53_ = _e870;
    if _e870 {
        let _e874 = floor((castHeadportraitFit_1[3u] / 32f));
        phi_53_ = ((_e874 - (floor((_e874 / 4f)) * 4f)) > 0.5f);
    }
    let _e881 = phi_53_;
    phi_65_ = _e881;
    if _e881 {
        phi_65_ = (dot(castHeadsnarl_1.zw, castHeadsnarl_1.zw) > 0.00001f);
    }
    let _e889 = phi_65_;
    if _e889 {
        let _e891 = castHeadsnarl_1.zw;
        objectNormal = vec3<f32>(_e891.x, _e891.y, sqrt(max(0.0001f, (1f - dot(castHeadsnarl_1.zw, castHeadsnarl_1.zw)))));
    }
    let keys: f32 = (fract((castHeadjawPose_1[1u] * 512f)) * 16384f);
    let _e908 = keys;
    let cheekLift: f32 = ((_e908 - (floor((_e908 / 128f)) * 128f)) / 127f);
    transformed = castHeadposition_1;
    let _e915 = castHeadposition_1;
    castHeadheadPoint = vec4<f32>(_e915.x, _e915.y, _e915.z, 0f);
    let level: f32 = (castHeadinstanceColor_1[2u] * 1024f);
    let _e923 = level;
    indexable = array<vec3<f32>, 16>(vec3<f32>(0.774f, 0.682f, 0.632f), vec3<f32>(0.976f, 0.952f, 0.887f), vec3<f32>(0.892f, 0.837f, 0.78f), vec3<f32>(1.046f, 1.018f, 0.986f), vec3<f32>(1.034f, 1.036f, 1.012f), vec3<f32>(0.913f, 0.868f, 0.799f), vec3<f32>(0.659f, 0.563f, 0.507f), vec3<f32>(0.911f, 0.902f, 0.861f), vec3<f32>(1.015f, 0.987f, 0.977f), vec3<f32>(0.846f, 0.765f, 0.684f), vec3<f32>(0.993f, 0.958f, 0.916f), vec3<f32>(0.806f, 0.746f, 0.713f), vec3<f32>(0.948f, 0.973f, 0.959f), vec3<f32>(1.021f, 0.964f, 0.89f), vec3<f32>(0.761f, 0.676f, 0.609f), vec3<f32>(0.906f, 0.844f, 0.821f));
    let _e928 = indexable[i32((16f * fract(_e923)))];
    castHeadtintSkin = vec4<f32>(_e928.x, _e928.y, _e928.z, ((castHeadinstanceColor_1[1u] - 0.92f) * 9.09f));
    castHeadvColor[0u] = (5f * castHeadcolor_1[0u]);
    castHeadvColor[1u] = (castHeadvColor[1u] * 2f);
    castHeadvColor[2u] = (castHeadcolor_1[2u] * (floor(level) / 512f));
    let _e954 = (castHeadcolor_1[1u] > 0.55f);
    phi_231_ = _e954;
    if _e954 {
        phi_231_ = (castHeadcolor_1[0u] == 0f);
    }
    let _e959 = phi_231_;
    if _e959 {
        castHeadvColor[1u] = (2f * castHeadcolor_1[1u]);
    }
    let chart: vec4<f32> = floor((castHeadfittedStudy_1 / vec4(256f)));
    study = ((chart - vec4(127f)) / vec4(127f));
    let reliefFit: vec4<f32> = (((castHeadfittedStudy_1 - (chart * 256f)) - vec4(127f)) / vec4(127f));
    let pair: vec2<i32> = vec2<i32>(floor((vec2(128f) + (castHeadportraitFit_1.xy * 127.5f))));
    let _e989 = pair[0u];
    let _e991 = pair[1u];
    profile = ((f32(((_e989 ^ _e991) & 31i)) / 15.5f) - 1f);
    fitted = step(0.001f, abs(castHeadportraitFit_1[0u]));
    profile = (profile * (fitted * (1.5f - ((0.5f * profile) * profile))));
    let _e1011 = pair[0u];
    let _e1013 = pair[1u];
    jawline = (1f - (f32(((_e1011 ^ (_e1013 >> bitcast<u32>(1i))) & 31i)) / 15.5f));
    lowerFit = smoothstep(0.021f, 0.066f, -(castHeadposition_1[1u]));
    let form: f32 = mix(profile, (jawline * fitted), (0.48f * lowerFit));
    transformed = (transformed + (reliefFit.xyz * (form * 0.012f)));
    castHeadvColor[2u] = (castHeadvColor[2u] * (1f + ((0.32f * reliefFit[3u]) * form)));
    let silver: f32 = fract(castHeadportraitFit_1[3u]);
    let code: f32 = floor(castHeadportraitFit_1[3u]);
    let _e1055 = code;
    let pattern: f32 = (_e1055 - (floor((_e1055 / 32f)) * 32f));
    let _e1062 = floor((code / 32f));
    let variation: f32 = (_e1062 - (floor((_e1062 / 4f)) * 4f));
    let _e1069 = floor((code / 128f));
    let tension: f32 = (((_e1069 - (floor((_e1069 / 16f)) * 16f)) / 7.5f) - 1f);
    let regionCode: f32 = floor((code / 2048f));
    let packedShade: f32 = floor(((127f * castHeadboneShape_1[3u]) + 0.5f));
    let _e1084 = packedShade;
    let intact: f32 = ((_e1084 - (floor((_e1084 / 8f)) * 8f)) / 7f);
    layer = step(1.5f, variation);
    if (regionCode > 1.5f) {
        if (regionCode < 3.5f) {
            let above: f32 = smoothstep(-0.017f, 0.005f, castHeadposition_1[1u]);
            let _e1099 = intact;
            let _e1100 = layer;
            if (regionCode < 2.5f) {
                local = above;
            } else {
                local = (1f - above);
            }
            layer = mix(_e1099, _e1100, local);
        } else {
            if (regionCode < 4.5f) {
                layer = intact;
            } else {
                let right: f32 = smoothstep(-0.006f, 0.011f, castHeadposition_1[0u]);
                let _e1114 = intact;
                let _e1115 = layer;
                if (layer > 0.5f) {
                    local_1 = right;
                } else {
                    local_1 = (1f - right);
                }
                layer = mix(_e1114, _e1115, local_1);
            }
        }
    }
    let pressure: f32 = (floor((fract(castHeadjawPose_1[3u]) * 64f)) / 63f);
    let effort: f32 = (fract((castHeadjawPose_1[3u] * 64f)) * 1.032258f);
    let dart: f32 = ((floor((keys / 128f)) - 63f) / 63f);
    let _e1145 = pattern;
    let restBrow: f32 = smoothstep(-0.78f, 0.81f, (((0.81f * castHeadportraitFit_1[1u]) - (0.155f * tension)) + (0.085f * (_e1145 - (floor((_e1145 / 4f)) * 4f)))));
    let knit: f32 = (clamp((castHeadposition_1[0u] * 46f), -1f, 1f) * castHeadjawPose_1[1u]);
    let relaxBrow: f32 = clamp((((((0.734f + (0.286f * restBrow)) - (0.041f * cheekLift)) - ((0.114f * knit) * (0.28f + cheekLift))) - (effort * (0.786f - (0.118f * profile)))) + ((0.114f * dart) * sign(castHeadposition_1[0u]))), 0.072f, 0.98f);
    castHeadplate = vec4<f32>(variation, layer, relaxBrow, profile);
    if (variation > 0.5f) {
        local_2 = mix(study[0u], study[1u], layer);
    } else {
        local_2 = 0f;
    }
    sink = local_2;
    if (castHeadportraitFit_1[2u] >= 2f) {
        local_3 = (floor(((castHeadportraitFit_1[2u] * 25f) + 0.05f)) / 25f);
    } else {
        local_3 = castHeadportraitFit_1[2u];
    }
    let cutLength: f32 = local_3;
    let shape: f32 = floor((max(cutLength, 0f) * 0.5f));
    if (castHeadvColor[0u] > 1.5f) {
        sink = 0f;
        if (study[3u] > 0.75f) {
            if (shape > 2.5f) {
                local_4 = (0.99f + (0.15f * tension));
            } else {
                local_4 = ((0.25f + (0.15f * castHeadportraitFit_1[1u])) - (0.21f * tension));
            }
            let sweep: f32 = local_4;
            transformed = (transformed + (study.xyz * (0.112f * sweep)));
            let freeEnd: f32 = smoothstep(-0.011f, 0.118f, -(transformed[1u]));
            let sway: f32 = (freeEnd * (castHeadinstanceColor_1[0u] - 1f));
            let _e1260 = (transformed.xz + (vec2<f32>((0.036f * sign(castHeadposition_1[0u])), 0.054f) * sway));
            transformed = vec3<f32>(_e1260.x, transformed.y, _e1260.y);
            let _e1266 = castHeadaxisA_1;
            let _e1267 = castHeadaxisB_1;
            let _e1268 = castHeadaxisC_1;
            let _e1292 = castHeadaxisA_1;
            let _e1293 = castHeadaxisB_1;
            let _e1294 = castHeadaxisC_1;
            let tilt: vec2<f32> = vec2<f32>(mat4x4<f32>(vec4<f32>(_e1266.x, _e1266.y, _e1266.z, _e1266.w), vec4<f32>(_e1267.x, _e1267.y, _e1267.z, _e1267.w), vec4<f32>(_e1268.x, _e1268.y, _e1268.z, _e1268.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[0].y, mat4x4<f32>(vec4<f32>(_e1292.x, _e1292.y, _e1292.z, _e1292.w), vec4<f32>(_e1293.x, _e1293.y, _e1293.z, _e1293.w), vec4<f32>(_e1294.x, _e1294.y, _e1294.z, _e1294.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[2].y);
            let _e1332 = (transformed.xz + ((vec2<f32>((0.005f * castHeadjawPose_1[1u]), (-0.003f * pressure)) - (tilt * 0.049f)) * freeEnd));
            transformed = vec3<f32>(_e1332.x, transformed.y, _e1332.y);
        }
    } else {
        let _e1345 = (transformed.xy + ((study.zw * vec2<f32>(0.008f, 0.009f)) * tension));
        transformed = vec3<f32>(_e1345.x, _e1345.y, transformed.z);
    }
    let side: f32 = (castHeadposition_1[0u] * 8.2f);
    let _e1366 = (transformed.xz + ((vec2<f32>(side, (1f - ((0.49f * side) * side))) * sink) * 0.012f));
    transformed = vec3<f32>(_e1366.x, transformed.y, _e1366.y);
    castHeadvColor[2u] = (castHeadvColor[2u] * (1f + (0.245f * sink)));
    let _e1379 = pattern;
    let beard: f32 = (clamp((((_e1379 - (floor((_e1379 / 4f)) * 4f)) - 0.45f) * 0.365f), 0f, 1f) * (0.8f + (0.2f * step(0.5f, castHeaduv_1[0u]))));
    let _e1395 = floor((pattern * 0.25f));
    castHeadrecovery = vec4<f32>((_e1395 - (floor((_e1395 / 4f)) * 4f)), step(16f, pattern), 0f, 0f);
    blink = 0f;
    unfocused = 0f;
    acquire = 0f;
    castHeadskyPoint = vec3<f32>(0f, 0f, 0f);
    parallax = vec2<f32>(0f, 0f);
    let _e1406 = (abs(castHeadposition_1[1u]) < 0.022f);
    phi_807_ = _e1406;
    if _e1406 {
        phi_807_ = (castHeadposition_1[2u] > 0.03f);
    }
    let _e1411 = phi_807_;
    if _e1411 {
        lids = floor((castHeadjawPose_1[3u] / 16f));
        let _e1416 = lids;
        blink = ((_e1416 - (floor((_e1416 / 64f)) * 64f)) / 63f);
        blink = clamp((blink + (((0.66f * knit) * blink) * (1f - blink))), 0f, 1f);
        unfocused = (floor((lids / 64f)) / 7f);
        let _e1438 = castHeadaxisA_1;
        let _e1439 = castHeadaxisB_1;
        let _e1440 = castHeadaxisC_1;
        toEye = (castHeadtoCamera_1.xyz - mat4x4<f32>(vec4<f32>(_e1438.x, _e1438.y, _e1438.z, _e1438.w), vec4<f32>(_e1439.x, _e1439.y, _e1439.z, _e1439.w), vec4<f32>(_e1440.x, _e1440.y, _e1440.z, _e1440.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[3].xyz);
        range2_ = dot(toEye, toEye);
        let _e1468 = toEye;
        let _e1469 = castHeadaxisA_1;
        let _e1470 = castHeadaxisB_1;
        let _e1471 = castHeadaxisC_1;
        let _e1492 = mat4x4<f32>(vec4<f32>(_e1469.x, _e1469.y, _e1469.z, _e1469.w), vec4<f32>(_e1470.x, _e1470.y, _e1470.z, _e1470.w), vec4<f32>(_e1471.x, _e1471.y, _e1471.z, _e1471.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w));
        aim = ((_e1468 * mat3x3<f32>(_e1492[0].xyz, _e1492[1].xyz, _e1492[2].xyz)) * inverseSqrt(max(0.001f, range2_)));
        let _e1505 = castHeadaxisA_1;
        let _e1506 = castHeadaxisB_1;
        let _e1507 = castHeadaxisC_1;
        let _e1528 = mat4x4<f32>(vec4<f32>(_e1505.x, _e1505.y, _e1505.z, _e1505.w), vec4<f32>(_e1506.x, _e1506.y, _e1506.z, _e1506.w), vec4<f32>(_e1507.x, _e1507.y, _e1507.z, _e1507.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w));
        sky = (vec3<f32>(-4.41f, 4.97f, 1.43f) * mat3x3<f32>(_e1528[0].xyz, _e1528[1].xyz, _e1528[2].xyz));
        let _e1543 = (vec2<f32>(1f, -1f) * ((aim.xy * 12.3f) + sky.xy));
        castHeadskyPoint = vec3<f32>(_e1543.x, _e1543.y, castHeadskyPoint.z);
        gaze = (fract((castHeadjawPose_1[2u] * 256f)) * 65536f);
        attend = ((floor((gaze / 4096f)) * (1f - unfocused)) / 15f);
        focus = (((0.39f * castHeadportraitFit_1[0u]) + (0.33f * castHeadportraitFit_1[1u])) + (0.28f * tension));
        side_1 = sign(castHeadposition_1[0u]);
        wander = (smoothstep(0.32f, 0.91f, abs(castHeadportraitFit_1[1u])) * step(0f, (side_1 * castHeadportraitFit_1[1u])));
        drift = vec2<f32>(((4.8f * castHeadportraitFit_1[0u]) - (2.5f * tension)), ((2.4f * castHeadportraitFit_1[1u]) - (1.8f * pressure)));
        drift = (drift + (vec2<f32>((2.3f * side_1), -1.6f) * wander));
        glance = smoothstep(0.18f, 0.88f, (effort + (0.38f * dart)));
        drift = (drift + (vec2<f32>((3.8f * tension), -2.3f) * (glance - 0.45f)));
        let _e1617 = gaze;
        let _e1624 = floor((gaze / 64f));
        aimAt = (vec2<f32>((_e1617 - (floor((_e1617 / 64f)) * 64f)), (_e1624 - (floor((_e1624 / 64f)) * 64f))) - vec2(31.5f));
        aimAt = (aimAt * vec2<f32>(0.424f, 0.207f));
        if (gaze == 0f) {
            aimAt = (vec2<f32>(23.1f, -21f) * aim.xy);
            attend = ((smoothstep(0.41f, 0.86f, aim[2u]) * (1f - smoothstep(4.2f, 10.24f, range2_))) * (1f - unfocused));
        }
        searching = (0.5f + (0.5f * clamp((((0.134f * aimAt[0u]) * side_1) + (0.38f * knit)), -1f, 1f)));
        acquire = (((attend * searching) * (0.76f + (0.24f * pressure))) * (1f - (0.63f * abs(dart))));
        blink = (blink * (1f - ((0.91f * acquire) * (1f - smoothstep(0.23f, 0.69f, blink)))));
        aimAt = (aimAt + vec2<f32>((-(side_1) * 0.83f), 1.16f));
        drift = (drift + (vec2<f32>((side_1 * 2.3f), -3.4f) * unfocused));
        let _e1713 = mix(drift, clamp(aimAt, vec2<f32>(-10.4f, -4.7f), vec2<f32>(10.4f, 4.9f)), vec2(min(1f, (attend * ((((1.006f - (0.101f * wander)) - (0.095f * focus)) + (0.075f * pressure)) + (0.162f * effort))))));
        let _e1714 = castHeadrecovery;
        castHeadrecovery = vec4<f32>(_e1714.x, _e1714.y, _e1713.x, _e1713.y);
        let _e1735 = (castHeadrecovery.zw + (vec2<f32>((8.7f * dart), (abs(dart) * ((2.1f * tension) + 2.72f))) * (1f - (0.25f * attend))));
        let _e1736 = castHeadrecovery;
        castHeadrecovery = vec4<f32>(_e1736.x, _e1736.y, _e1735.x, _e1735.y);
        let _e1744 = clamp(castHeadrecovery.zw, vec2<f32>(-11.9f, -6.1f), vec2<f32>(11.9f, 5.6f));
        let _e1745 = castHeadrecovery;
        castHeadrecovery = vec4<f32>(_e1745.x, _e1745.y, _e1744.x, _e1744.y);
        castHeadrecovery[3u] = (castHeadrecovery[3u] - ((3.5f * blink) * blink));
        parallax = ((vec2<f32>(2.58f, -2.58f) * aim.xy) - (castHeadrecovery.zw * 0.103f));
    }
    hair = max(0f, (cutLength - (2f * shape)));
    if (castHeadportraitFit_1[2u] < 0f) {
        let peak: f32 = (smoothstep(0.012f, 0.071f, castHeadposition_1[2u]) * step(-1.5f, castHeadportraitFit_1[2u]));
        let rim: f32 = (castHeadposition_1[1u] - (0.176f * castHeadposition_1[2u]));
        let shade: f32 = smoothstep((-0.018f - (0.019f * peak)), 0.034f, rim);
        let contact: f32 = smoothstep(0.012f, 0.033f, rim);
        castHeadvColor[2u] = (castHeadvColor[2u] * ((1f - ((0.26f + (0.17f * peak)) * shade)) - (0.235f * contact)));
    }
    let growth: f32 = select(hair, beard, (castHeadgroom_1[3u] < 0f));
    let opening: f32 = mix(-0.53f, 0.29f, smoothstep(-0.76f, 1f, (castHeadportraitFit_1[1u] - (0.62f * pressure))));
    let pose: f32 = mix(opening, castHeadjawPose_1[0u], smoothstep(0.012f, 0.04f, -(castHeadposition_1[1u])));
    let contact_1: f32 = smoothstep(0.47f, 0.97f, -(castHeadjawPose_1[0u]));
    height = growth;
    let _e1834 = (shape >= 2f);
    phi_1330_ = _e1834;
    if _e1834 {
        phi_1330_ = (castHeadgroom_1[3u] >= 0f);
    }
    let _e1839 = phi_1330_;
    if _e1839 {
        let _e1842 = (castHeaduv_1[0u] > 0.5f);
        phi_1343_ = _e1842;
        if _e1842 {
            phi_1343_ = (castHeaduv_1[1u] > 0.5f);
        }
        let _e1847 = phi_1343_;
        phi_1349_ = _e1847;
        if _e1847 {
            phi_1349_ = (castHeadvColor[0u] < 1.5f);
        }
        bob = phi_1349_;
        let _e1853 = bob;
        if _e1853 {
            local_5 = 0.08f;
        } else {
            if (shape < 3f) {
                local_6 = (select(0.86f, 0.48f, (hair < 0.94f)) + (0.23f * castHeadportraitFit_1[1u]));
            } else {
                local_6 = (1.2f + (0.29f * castHeadportraitFit_1[0u]));
            }
            local_5 = local_6;
        }
        height = local_5;
    }
    transformed = (transformed + (((castHeadboneShape_1.xyz * (castHeadportraitFit_1[0u] * 0.012f)) + ((castHeadexpression_1.xyz * vec3<f32>(0.016f, 0.036f, 0.016f)) * pose)) + (castHeadgroom_1.xyz * (height * 0.048f))));
    castHeadvColor[2u] = (castHeadvColor[2u] * ((1f + (floor((packedShade * 0.125f)) * (0.015625f * castHeadportraitFit_1[0u]))) + (castHeadexpression_1[3u] * castHeadportraitFit_1[1u])));
    let pullCode: f32 = (fract((castHeadjawPose_1[0u] * 1024f)) * 128f);
    let curl: vec2<f32> = (vec2<f32>(floor(pullCode), (fract(pullCode) * 128f)) / vec2(127f));
    let contraction: f32 = mix(curl[0u], curl[1u], smoothstep(-0.013f, 0.013f, castHeadposition_1[0u]));
    let compression: f32 = smoothstep(0.12f, 0.88f, (((((0.49f * cheekLift) * (1f + (0.36f * knit))) + (0.39f * pressure)) + (0.4f * contraction)) - (0.089f * contact_1)));
    castHeadplate[0u] = (castHeadplate[0u] + (0.0625f + (0.3125f * compression)));
    let sway_1: f32 = (curl[1u] - curl[0u]);
    let slide: f32 = ((castHeadjawPose_1[1u] * (0.0024f + (0.0036f * pressure))) + (sway_1 * (0.0025f - (0.00084f * contact_1))));
    let _e1970 = (castHeadposition_1[1u] < -0.051f);
    phi_1511_ = _e1970;
    if _e1970 {
        phi_1511_ = (castHeadcolor_1[1u] >= -0.5f);
    }
    let _e1975 = phi_1511_;
    if _e1975 {
        transformed[0u] = (transformed[0u] + ((slide * smoothstep(0.051f, 0.094f, -(castHeadposition_1[1u]))) * smoothstep(-0.018f, 0.055f, castHeadposition_1[2u])));
    }
    let _e1992 = (castHeadposition_1[2u] > 0.034f);
    phi_1540_ = _e1992;
    if _e1992 {
        phi_1540_ = (castHeadposition_1[1u] < -0.034f);
    }
    let _e1997 = phi_1540_;
    phi_1546_ = _e1997;
    if _e1997 {
        phi_1546_ = (castHeadvColor[0u] < 1.5f);
    }
    let _e2002 = phi_1546_;
    if _e2002 {
        midline = ((1f - smoothstep(0.008f, 0.044f, abs(castHeadposition_1[0u]))) * smoothstep(0.034f, 0.067f, castHeadposition_1[2u]));
        seat = (0.243f + (0.757f * smoothstep(-0.37f, 0.87f, profile)));
        muzzle = (1f - smoothstep(0.008f, 0.032f, abs((castHeadposition_1[1u] + 0.068f))));
        chin = (smoothstep(0.075f, 0.099f, -(castHeadposition_1[1u])) * (1f - smoothstep(0.106f, 0.132f, -(castHeadposition_1[1u]))));
        transformed[2u] = (transformed[2u] + ((midline * seat) * ((chin * (0.0018f + (0.0038f * castHeadjawPose_1[0u]))) - (0.0027f * muzzle))));
    }
    if (castHeadcolor_1[1u] < 0f) {
        let purse: f32 = (floor((castHeadjawPose_1[2u] * 16f)) / 15f);
        let _e2060 = floor((castHeadjawPose_1[2u] * 256f));
        let seal: f32 = ((_e2060 - (floor((_e2060 / 16f)) * 16f)) / 15f);
        let lift: f32 = contraction;
        let mark: f32 = (-2f * castHeadcolor_1[1u]);
        if (mark > 1f) {
            let dentalCode: f32 = (((mark - 1f) * 16f) + 0.005f);
            let tooth: f32 = (floor(dentalCode) - 1f);
            let tip: f32 = (fract(dentalCode) * 1.333f);
            castHeadvColor[1u] = (-1f - tip);
            let lower: f32 = step(0.03f, -(castHeadexpression_1[1u]));
            transformed[0u] = (transformed[0u] + (lower * slide));
            transformed[2u] = (transformed[2u] - (lower * (0.00034f + (0.00226f * contact_1))));
            let _e2107 = floor(castHeadjawPose_1[3u]);
            let wearSeed: f32 = (_e2107 - (floor((_e2107 / 16f)) * 16f));
            let wear: f32 = fract(((tooth + 2f) * (0.731f + (0.083f * wearSeed))));
            let lost: f32 = (1f - step(0.5f, abs((tooth - wearSeed))));
            let arc: f32 = smoothstep(0.007f, 0.021f, abs(castHeadposition_1[0u]));
            let extra: f32 = max(0f, castHeadjawPose_1[0u]);
            let reveal: f32 = smoothstep(0.07f, 0.47f, (1f + castHeadjawPose_1[0u]));
            transformed[1u] = (transformed[1u] + (((lower * extra) * 0.0007f) - ((0.00119f + (0.00055f * lower)) * reveal)));
            transformed[2u] = (transformed[2u] + (reveal * (0.00071f - (0.00123f * lower))));
            let tuck: f32 = smoothstep(0.13f, 0.91f, -(castHeadjawPose_1[0u]));
            transformed[2u] = (transformed[2u] - ((((0.006f * seal) + ((0.0009f * extra) * lower)) + (0.0035f * contact_1)) + (0.0015f * tuck)));
            let bare: f32 = (pressure * smoothstep(0.11f, 0.64f, abs(castHeadjawPose_1[1u])));
            let raise: f32 = (bare * max(0f, (0.47f + clamp(((castHeadjawPose_1[1u] * castHeadposition_1[0u]) * 82f), -0.7f, 0.83f))));
            transformed[2u] = (transformed[2u] + ((1f - lower) * ((0.0037f * raise) + (((0.0017f + (0.0029f * arc)) * pressure) * (1f - contact_1)))));
            if (tooth > 13.5f) {
                castHeadvColor[1u] = (-2.2f - tip);
                let pad: f32 = (((tip * (1f - tip)) * 4f) * (1f - arc));
                let rise: f32 = ((pad * (1f - contact_1)) * ((0.36f + (0.37f * pressure)) + (0.42f * purse)));
                transformed[1u] = (transformed[1u] + (((0.00094f * pressure) * tip) + (0.00227f * rise)));
                transformed[0u] = (transformed[0u] + ((0.0051f * castHeadjawPose_1[1u]) * rise));
                transformed[2u] = (transformed[2u] + (0.0014f * rise));
                castHeadvColor[2u] = (castHeadvColor[2u] * (1f + (0.286f * rise)));
            } else {
                if (tooth > 11.5f) {
                    castHeadvColor[1u] = (-0.717f - (0.21f * tip));
                    transformed[2u] = (transformed[2u] - (0.0024f * purse));
                }
            }
            if (tooth < 11.5f) {
                transformed[2u] = (transformed[2u] - ((0.0032f * lost) + ((0.00048f * wear) * wear)));
                transformed[1u] = (transformed[1u] + (((0.5f - lower) * tip) * ((0.00121f + (0.00158f * wear)) + (0.00376f * lost))));
                castHeadvColor[2u] = (castHeadvColor[2u] * (1f + ((lift * tip) * (0.34f - (0.22f * lower)))));
                castHeadvColor[2u] = (castHeadvColor[2u] * ((((1f - (0.46f * lost)) * (0.971f + (0.089f * wear))) * (0.537f + (0.527f * tip))) * ((1f - (0.091f * lower)) - (0.323f * arc))));
            }
            castHeadvColor[2u] = (castHeadvColor[2u] * ((((1f - (0.32f * arc)) * (1f - ((0.56f * contact_1) * (1f - bare)))) * (1f - (0.185f * purse))) * (0.988f - (0.074f * lower))));
        } else {
            let key: f32 = (mark * 128f);
            let roll: f32 = (floor(key) / 126f);
            let lining: f32 = clamp(((fract(key) - 0.5f) * 2.17f), -1f, 1f);
            let shade_1: f32 = max(0f, lining);
            transformed[2u] = (transformed[2u] + ((0.0007f * purse) * (roll - shade_1)));
            castHeadvColor[2u] = (castHeadvColor[2u] * (1f - ((0.29f * contact_1) * shade_1)));
            if (castHeadvColor[0u] > -0.5f) {
                castHeadvColor[1u] = ((max(-(lining), 0f) * ((0.51f + (0.34f * contact_1)) + (0.14f * purse))) - (0.42f * shade_1));
                transformed[2u] = (transformed[2u] + ((0.00063f * contact_1) * castHeadvColor[1u]));
                transformed[0u] = (transformed[0u] + (((0.079f * contact_1) * castHeadposition_1[0u]) * roll));
            }
            let hook: f32 = (clamp((castHeadposition_1[0u] * 45f), -1f, 1f) * castHeadjawPose_1[1u]);
            let corner: f32 = (smoothstep(0.009f, 0.026f, abs(castHeadposition_1[0u])) * roll);
            let stretch: f32 = ((0.59f * castHeadportraitFit_1[0u]) + (0.41f * tension));
            let brace: f32 = (pressure * purse);
            transformed[1u] = (transformed[1u] + (roll * (((0.0048f * hook) + (0.0005f * abs(hook))) - (0.0013f * purse))));
            let part: f32 = (clamp((castHeadexpression_1[1u] * 10f), -1f, 1f) * (1f - contact_1));
            let draw: f32 = (pressure * (0.59f + (0.41f * hook)));
            transformed[1u] = (transformed[1u] + ((roll * part) * ((0.0023f - (0.0032f * purse)) + (0.0021f * draw))));
            transformed[1u] = (transformed[1u] + (corner * ((((0.0018f * stretch) - (0.0017f * purse)) + (0.0021f * draw)) - ((castHeadexpression_1[1u] * 0.0148f) * max(0f, castHeadjawPose_1[0u])))));
            transformed[0u] = (transformed[0u] + (roll * ((castHeadjawPose_1[1u] * 0.0013f) + (castHeadposition_1[0u] * (((0.131f + (0.074f * stretch)) + (0.087f * brace)) - (0.029f * purse))))));
            let pinch: f32 = (contact_1 * roll);
            let taut: f32 = (pinch * abs(castHeadjawPose_1[1u]));
            transformed[0u] = (transformed[0u] + ((castHeadposition_1[0u] * pinch) * (0.061f + (0.111f * pressure))));
            let bow: f32 = (smoothstep(0.002f, 0.011f, abs(castHeadposition_1[0u])) - (1.7f * smoothstep(0.009f, 0.03f, abs(castHeadposition_1[0u]))));
            let peel: f32 = ((pressure * max(0f, (hook + (0.38f * abs(castHeadjawPose_1[1u]))))) * roll);
            let edge: f32 = clamp((castHeadexpression_1[1u] * 8f), -1f, 1f);
            let above_1: f32 = max(0f, edge);
            let below: f32 = max(0f, -(edge));
            transformed[1u] = (transformed[1u] + (((pinch * (((0.0012f + (0.00115f * bow)) + (0.0013f * hook)) + (0.00021f * edge))) - ((0.00139f * contact_1) * corner)) + (((0.0007f + (0.0071f * above_1)) - (0.0011f * below)) * peel)));
            transformed[1u] = (transformed[1u] + (((pressure * pinch) * ((0.0027f * above_1) - (0.0013f * below))) * max(0f, (0.45f + (1.16f * hook)))));
            let shortLip: f32 = (step(0.5f, castHeaduv_1[0u]) * step(0.5f, castHeaduv_1[1u]));
            let release: f32 = (1f - cheekLift);
            let span: f32 = (roll * smoothstep(0.002f, 0.017f, abs(castHeadposition_1[0u])));
            let spread: f32 = ((0.0012f + (0.0019f * shortLip)) * ((0.71f + (0.69f * contact_1)) + (0.48f * cheekLift)));
            transformed[0u] = (transformed[0u] + (((sign(castHeadposition_1[0u]) * span) * spread) + ((taut * castHeadposition_1[0u]) * 0.16f)));
            transformed[1u] = (transformed[1u] + (span * (((0.0025f * hook) - (0.0011f * release)) - ((0.0015f * shortLip) * contact_1))));
            transformed[2u] = (transformed[2u] - (span * ((0.0017f + (0.0035f * shortLip)) + (0.0014f * abs(hook)))));
            transformed[1u] = (transformed[1u] + ((pinch * shortLip) * ((0.0016f - (0.0027f * bow)) - (0.0018f * above_1))));
            transformed[2u] = (transformed[2u] - ((pinch * shortLip) * 0.0025f));
            transformed[2u] = (transformed[2u] + ((pinch * (((-0.0025f + (0.00045f * bow)) + (0.001f * above_1)) - (0.0028f * below))) - (0.0017f * taut)));
            transformed[2u] = (transformed[2u] - (roll * (((0.0018f * below) + (0.0016f * shade_1)) + (0.0027f * contact_1))));
            castHeadvColor[2u] = (castHeadvColor[2u] * (1f - (((0.129f * above_1) * roll) * (0.57f + (0.43f * contact_1)))));
            castHeadheadPoint[3u] = contact_1;
            transformed[2u] = (transformed[2u] - ((0.0026f * roll) * brace));
            let lipTurn: f32 = ((roll * (1f - shade_1)) * below);
            let tuck_1: f32 = (smoothstep(0.36f, 0.81f, purse) * (1f - contact_1));
            let soft: f32 = smoothstep(-0.24f, 0.76f, profile);
            transformed[2u] = (transformed[2u] - (lipTurn * ((0.0016f * soft) + (0.0032f * tuck_1))));
            transformed[1u] = (transformed[1u] + ((lipTurn * ((0.0028f * tuck_1) - (0.00136f * soft))) + ((corner * soft) * (0.00142f + (0.00114f * purse)))));
            transformed[1u] = (transformed[1u] - (((roll * above_1) * soft) * 0.00109f));
            transformed[2u] = (transformed[2u] - ((((roll * roll) * above_1) * (0.00167f + (0.00121f * soft))) * (1f - (0.7f * contact_1))));
            transformed[0u] = (transformed[0u] + (((castHeadposition_1[0u] * roll) * soft) * (0.083f + (0.104f * tuck_1))));
            let cell: vec2<f32> = step(vec2<f32>(0.5f, 0.5f), castHeaduv_1);
            if (cell[1u] > 0.5f) {
                local_7 = select(vec4<f32>(332f, 458f, 64f, 36f), vec4<f32>(324f, 470f, 51f, 18f), vec4((cell[0u] > 0.5f)));
            } else {
                local_7 = select(vec4<f32>(332f, 458f, 67f, 60f), vec4<f32>(338f, 433f, 58f, 18f), vec4((cell[0u] > 0.5f)));
            }
            let arc_1: vec4<f32> = local_7;
            let q: vec2<f32> = (((fract((vec2<f32>(castHeaduv_1[0u], (1f - castHeaduv_1[1u])) * 2f)) * 627f) - arc_1.xy) / arc_1.zw);
            let s: f32 = abs(q[0u]);
            let pad_1: f32 = (roll * (1f - smoothstep(1.13f, 1.86f, s)));
            let wing: f32 = smoothstep(0.18f, 0.84f, s);
            let cusp: f32 = (1f - smoothstep(0.06f, 0.58f, abs((s - 0.42f))));
            let ridge: f32 = clamp((-1.59f * q[1u]), -1f, 1f);
            let gather: f32 = (pad_1 * ((0.81f * lift) + (0.19f * pressure)));
            let broad: f32 = (1f - cell[0u]);
            let meet: f32 = ((pad_1 * seal) * (1f - smoothstep(0.56f, 1.15f, s)));
            transformed[1u] = (transformed[1u] - ((meet * ridge) * (0.00252f + (0.00069f * broad))));
            transformed[1u] = (transformed[1u] + ((pad_1 * seal) * ((((0.0032f + (0.00052f * cell[1u])) * wing) - 0.00102f) + (0.00126f * hook))));
            transformed[0u] = (transformed[0u] + (((seal * pad_1) * castHeadposition_1[0u]) * (0.035f - (0.065f * broad))));
            transformed[2u] = (transformed[2u] + (meet * (0.0018f - (0.00031f * ridge))));
            transformed[2u] = (transformed[2u] + ((((pad_1 * contact_1) * ((0.00126f * max(0f, -(ridge))) - (0.00167f * max(0f, ridge)))) * (1f - (0.6f * broad))) * (1f - (0.63f * wing))));
            transformed[1u] = (transformed[1u] - ((((pad_1 * contact_1) * max(0f, -(ridge))) * 0.00084f) * (1f - wing)));
            let margin: f32 = ((abs(q[1u]) - sqrt(max(0f, (1f - (q[0u] * q[0u]))))) * arc_1[3u]);
            let vermilion: f32 = ((pad_1 * (1f - smoothstep(0.57f, 1.04f, s))) * (1f - smoothstep(1f, 13f, abs((margin - 9f)))));
            transformed[2u] = (transformed[2u] + (vermilion * ((0.00073f + (0.00069f * contact_1)) + (0.00053f * max(0f, -(ridge))))));
            let tight: f32 = (1f - contact_1);
            let gape: f32 = mix((0.0062f + (0.0021f * shortLip)), (0.039f - (0.014f * cell[1u])), broad);
            let room: f32 = smoothstep(0.003f, 0.024f, ((gape * (1f + castHeadjawPose_1[0u])) + ((0.029f + (0.016f * shortLip)) * max(0f, (castHeadinstanceColor_1[0u] - 1f)))));
            let spreadSide: f32 = (((pad_1 * wing) * (0.78f + (0.25f * shortLip))) * (1f - (0.71f * contact_1)));
            transformed[0u] = (transformed[0u] + ((sign(q[0u]) * spreadSide) * (((0.0013f + (0.0036f * lift)) + (0.0009f * tight)) - ((0.0022f * broad) * cell[1u]))));
            transformed[2u] = (transformed[2u] - (spreadSide * (0.0007f + (0.0013f * lift))));
            let slant: f32 = ((0.58f * profile) + (0.42f * castHeadportraitFit_1[1u]));
            transformed[1u] = (transformed[1u] + ((gather * (((0.0054f * wing) + ((0.0015f + (0.0032f * cusp)) * max(0f, ridge))) - (0.0006f * max(0f, -(ridge))))) - (((pad_1 * wing) * (0.00152f + (0.00117f * slant))) * (1f - lift))));
            transformed[1u] = (transformed[1u] + ((pad_1 * wing) * (((0.00167f * q[0u]) * slant) + (0.00142f * sway_1))));
            let drawIn: f32 = ((((pad_1 * wing) * room) * (1f - (0.67f * lift))) * (0.69f - (0.31f * slant)));
            transformed[0u] = (transformed[0u] - ((sign(q[0u]) * drawIn) * (0.0043f + (0.0018f * shortLip))));
            transformed[1u] = (transformed[1u] + (drawIn * ((0.0022f * hook) - 0.0014f)));
            transformed[2u] = (transformed[2u] - (drawIn * 0.0019f));
            transformed[1u] = (transformed[1u] - (((((pad_1 * ridge) * wing) * (0.0037f + (0.0016f * broad))) * room) * (1f - (0.41f * lift))));
            transformed[2u] = (transformed[2u] - ((gather * cusp) * (0.0009f + (0.0025f * max(0f, ridge)))));
            transformed[2u] = (transformed[2u] + (((pad_1 * max(0f, -(ridge))) * shortLip) * (0.00118f + (0.00126f * contact_1))));
            let slack: f32 = max(0f, ((curl[0u] + curl[1u]) - (2f * lift)));
            let lowerPad: f32 = (pad_1 * max(0f, -(ridge)));
            let lowerTurn: f32 = ((slack * lowerPad) * room);
            transformed[1u] = (transformed[1u] + (lowerTurn * (0.0059f - (0.0028f * wing))));
            transformed[0u] = (transformed[0u] + ((lowerPad * sway_1) * 0.0017f));
            transformed[2u] = (transformed[2u] + (0.0022f * lowerTurn));
            let slackJaw: f32 = ((pad_1 * room) * (1f - seal));
            let outer: f32 = (slackJaw * wing);
            let curve: f32 = (slackJaw * (1f - wing));
            transformed[1u] = (transformed[1u] + (outer * ((-0.00368f * ridge) + (0.0036f * (lift - 0.48f)))));
            transformed[1u] = (transformed[1u] - ((curve * max(0f, ridge)) * (0.00235f - (0.00174f * cusp))));
            transformed[1u] = (transformed[1u] + ((curve * max(0f, -(ridge))) * (0.00127f + ((0.0029f * slant) * q[0u]))));
            transformed[2u] = (transformed[2u] + ((outer * (0.00358f - (0.00118f * lift))) + ((curve * 0.0012f) * ridge)));
            transformed[0u] = (transformed[0u] + ((sign(q[0u]) * outer) * ((0.0037f * lift) - 0.00147f)));
            transformed[1u] = (transformed[1u] + ((outer * hook) * 0.0036f));
            let fold: f32 = (((pad_1 * smoothstep(0.43f, 1.17f, s)) * max(0f, ridge)) * lift);
            transformed[1u] = (transformed[1u] + (0.0028f * fold));
            transformed[2u] = (transformed[2u] + (fold * ((0.0049f * wing) - 0.0027f)));
            castHeadvColor[2u] = (castHeadvColor[2u] * ((1f - (((0.145f * pad_1) * wing) * (1f - lift))) - (0.09f * fold)));
            castHeadvColor[2u] = (castHeadvColor[2u] * (1f - (shade_1 * ((0.47f * purse) - (0.31f * contact_1)))));
            castHeadvColor[2u] = max(castHeadvColor[2u], ((0.53f * pinch) * shade_1));
        }
    }
    tone = mix(growth, 1f, ((step(0.5f, castHeaduv_1[0u]) * step(0.01f, castHeadgroom_1[3u])) * smoothstep(0.51f, 0.96f, silver)));
    scalp = castHeadgroom_1[3u];
    let _e3483 = (castHeadvColor[0u] > 2.5f);
    phi_3307_ = _e3483;
    if _e3483 {
        phi_3307_ = (castHeadvColor[0u] < 3f);
    }
    let tuft: bool = phi_3307_;
    let _e3491 = (castHeadgroom_1[3u] >= 0f);
    phi_3318_ = _e3491;
    if _e3491 {
        phi_3318_ = ((castHeadvColor[0u] < 1.5f) || tuft);
    }
    let _e3498 = phi_3318_;
    if _e3498 {
        masks = floor(((127f * castHeadgroom_1[3u]) + 0.5f));
        let _e3504 = masks;
        clip = ((_e3504 - (floor((_e3504 / 16f)) * 16f)) / 15f);
        if (shape >= 2f) {
            local_8 = (floor((masks / 16f)) / 7f);
        } else {
            local_8 = clip;
        }
        scalp = local_8;
        let _e3519 = (shape < 0.5f);
        phi_3350_ = _e3519;
        if _e3519 {
            phi_3350_ = (castHeadportraitFit_1[2u] >= 0f);
        }
        let _e3524 = phi_3350_;
        phi_3356_ = _e3524;
        if _e3524 {
            phi_3356_ = (castHeaduv_1[0u] > 0.5f);
        }
        let _e3529 = phi_3356_;
        phi_3362_ = _e3529;
        if _e3529 {
            phi_3362_ = (castHeaduv_1[1u] < 0.5f);
        }
        let _e3534 = phi_3362_;
        phi_3369_ = _e3534;
        if _e3534 {
            phi_3369_ = (castHeadvColor[1u] < 1.1f);
        }
        let _e3539 = phi_3369_;
        phi_3375_ = _e3539;
        if _e3539 {
            phi_3375_ = (castHeadcolor_1[1u] >= 0f);
        }
        let _e3544 = phi_3375_;
        phi_3381_ = _e3544;
        if _e3544 {
            phi_3381_ = (castHeadcolor_1[0u] >= 0f);
        }
        let _e3549 = phi_3381_;
        if _e3549 {
            temple = smoothstep(0.011f, 0.076f, castHeadposition_1[2u]);
            arch = (1f - smoothstep(0.004f, 0.041f, abs((castHeadposition_1[2u] + 0.008f))));
            nape = (1f - smoothstep(-0.086f, -0.016f, castHeadposition_1[2u]));
            corner_1 = (smoothstep(0.027f, 0.052f, abs(castHeadposition_1[0u])) * (1f - smoothstep(0.049f, 0.071f, abs(castHeadposition_1[0u]))));
            burn = (1f - smoothstep(0.002f, 0.018f, abs((castHeadposition_1[2u] - 0.023f))));
            rim_1 = (((((((((0.008f + (0.047f * temple)) + (0.019f * arch)) - (0.027f * nape)) - (0.012f * burn)) + (0.006f * tension)) + ((0.04f * castHeadposition_1[0u]) * castHeadportraitFit_1[0u])) + ((0.006f * corner_1) * temple)) + (0.0026f * sin(((124f * castHeadposition_1[0u]) + (61f * castHeadposition_1[2u]))))) + (0.0017f * sin(((177f * castHeadposition_1[2u]) - (83f * castHeadposition_1[0u])))));
            edge_1 = smoothstep((rim_1 - 0.017f), (rim_1 + 0.033f), castHeadposition_1[1u]);
            buzz = max(smoothstep((rim_1 - 0.023f), (rim_1 + 0.007f), castHeadposition_1[1u]), smoothstep(0.09f, 0.86f, castHeadvColor[1u]));
            castHeadvColor[0u] = mix(castHeadvColor[0u], 1f, (0.98f * buzz));
            castHeadvColor[1u] = mix(castHeadvColor[1u], (0.118f + (0.106f * edge_1)), buzz);
            castHeadvColor[2u] = (castHeadvColor[2u] * (1f + ((0.112f * buzz) * arch)));
            shadow = (0.35f + (0.65f * smoothstep(-0.047f, 0.017f, castHeadposition_1[1u])));
            castHeadvColor[2u] = mix(castHeadvColor[2u], (castHeadinstanceColor_1[2u] * shadow), (0.81f * nape));
            scalp = edge_1;
            tone = (((0.438f + (4.56f * hair)) - (0.049f * silver)) + (0.069f * smoothstep(0.025f, 0.099f, castHeadposition_1[1u])));
            hair = -1f;
        }
        if (shape >= 2f) {
            frontHair = smoothstep(0.027f, 0.067f, castHeadposition_1[2u]);
            recession = (((0.29f * castHeadportraitFit_1[1u]) - (0.22f * tension)) * frontHair);
            part_1 = smoothstep(0.015f, 0.064f, (castHeadposition_1[0u] * sign(tension)));
            thinCut = select(0.04f, 0.46f, (hair < 0.94f));
            scalp = mix(scalp, clip, (frontHair * min(0.83f, (thinCut + ((0.55f * part_1) * smoothstep(0.22f, 0.91f, castHeadportraitFit_1[1u]))))));
            scalp = clamp((scalp + (((recession * scalp) * (1f - scalp)) * 3.4f)), 0f, 1f);
            let _e3740 = scalp;
            let _e3743 = (castHeaduv_1[0u] > 0.5f);
            phi_3621_ = _e3743;
            if _e3743 {
                phi_3621_ = (castHeaduv_1[1u] > 0.5f);
            }
            castHeadvColor[2u] = (castHeadvColor[2u] * (1f - (_e3740 * select(0.15f, 0.43f, phi_3621_))));
            tone = 1f;
        }
    }
    let _e3757 = (shape >= 2f);
    phi_3636_ = _e3757;
    if _e3757 {
        phi_3636_ = (castHeaduv_1[0u] > 0.5f);
    }
    let _e3762 = phi_3636_;
    phi_3642_ = _e3762;
    if _e3762 {
        phi_3642_ = (castHeaduv_1[1u] > 0.5f);
    }
    let _e3767 = phi_3642_;
    phi_3648_ = _e3767;
    if _e3767 {
        phi_3648_ = (castHeadvColor[1u] > 1.1f);
    }
    let _e3772 = phi_3648_;
    phi_3655_ = _e3772;
    if _e3772 {
        phi_3655_ = (castHeadvColor[0u] < 0.1f);
    }
    let _e3777 = phi_3655_;
    if _e3777 {
        castHeadvColor[2u] = (castHeadvColor[2u] * (1f - (0.18f * smoothstep(-0.044f, 0.011f, castHeadposition_1[1u]))));
    }
    let _e3789 = (castHeaduv_1[0u] > 0.5f);
    phi_3676_ = _e3789;
    if _e3789 {
        phi_3676_ = (castHeaduv_1[1u] > 0.5f);
    }
    let _e3794 = phi_3676_;
    phi_3682_ = _e3794;
    if _e3794 {
        phi_3682_ = (castHeadvColor[0u] < 1.5f);
    }
    let _e3799 = phi_3682_;
    phi_3688_ = _e3799;
    if _e3799 {
        phi_3688_ = (castHeadgroom_1[3u] >= 0f);
    }
    let _e3804 = phi_3688_;
    let _e3805 = shape;
    let _e3807 = (_e3804 && (_e3805 < 2f));
    phi_3697_ = _e3807;
    if _e3807 {
        phi_3697_ = (castHeadportraitFit_1[2u] >= 0f);
    }
    let _e3812 = phi_3697_;
    if _e3812 {
        tone = max(tone, (0.72f + (0.097f * silver)));
    }
    let _e3820 = (castHeaduv_1[0u] < 0.5f);
    phi_3715_ = _e3820;
    if _e3820 {
        phi_3715_ = (castHeaduv_1[1u] > 0.5f);
    }
    let _e3825 = phi_3715_;
    phi_3721_ = _e3825;
    if _e3825 {
        phi_3721_ = (castHeadvColor[0u] < 1.5f);
    }
    let _e3830 = phi_3721_;
    phi_3727_ = _e3830;
    if _e3830 {
        phi_3727_ = (castHeadgroom_1[3u] >= 0f);
    }
    let _e3835 = phi_3727_;
    let _e3836 = shape;
    if (_e3835 && (_e3836 == 1f)) {
        tone = max(tone, 0.833f);
    }
    castHeadfibers = vec3<f32>((scalp * tone), silver, hair);
    let _e3848 = castHeadvColor[0u];
    let _e3850 = tuft;
    if ((_e3848 > 1.5f) && !(_e3850)) {
        shade_2 = ((0.105f + (0.136f * silver)) + (0.151f * smoothstep(0.55f, 1f, silver)));
        if (castHeadvColor[0u] > 4f) {
            shade_2 = (shade_2 + (0.032f - (0.021f * silver)));
        }
        castHeadvColor[1u] = mix(castHeadvColor[1u], (shade_2 * (0.713f + (1.83f * castHeadcolor_1[1u]))), (tone * 0.95f));
        if (study[3u] > 0.75f) {
            castHeadvColor[1u] = (castHeadvColor[1u] * ((0.989f + (0.33f * castHeadcolor_1[1u])) + (0.031f * step(3f, shape))));
        } else {
            let _e3897 = (castHeadvColor[0u] > 4f);
            phi_3815_ = _e3897;
            if _e3897 {
                phi_3815_ = (abs(castHeadsnarl_1[2u]) < 0.5f);
            }
            let _e3903 = phi_3815_;
            if _e3903 {
                castHeadvColor[1u] = (castHeadvColor[1u] * (0.839f + (0.161f * growth)));
            } else {
                if (castHeadvColor[0u] > 4f) {
                    castHeadvColor[1u] = (castHeadvColor[1u] * (1f + (select(-0.09f, 0.073f, (castHeadcolor_1[1u] > 0.16f)) * (1f - growth))));
                }
            }
        }
    }
    let acting: f32 = (pressure * (0.765f + ((0.55f * clamp((castHeadposition_1[0u] * 52f), -1f, 1f)) * castHeadjawPose_1[1u])));
    let pull: f32 = (smoothstep(-0.063f, -0.027f, castHeadposition_1[1u]) * smoothstep(0.027f, 0.069f, castHeadposition_1[2u]));
    let _e3966 = (transformed.yz + (castHeadsnarl_1.xy * mix((((castHeadinstanceColor_1[0u] - 1f) * 0.06f) * (1f - (0.81f * contact_1))), ((0.0037f * (castHeadinstanceColor_1[0u] - 1f)) + (0.017f * acting)), pull)));
    transformed = vec3<f32>(transformed.x, _e3966.x, _e3966.y);
    let _e3972 = castHeadaxisA_1;
    let _e3973 = castHeadaxisB_1;
    let _e3974 = castHeadaxisC_1;
    let build: f32 = clamp(((length(mat4x4<f32>(vec4<f32>(_e3972.x, _e3972.y, _e3972.z, _e3972.w), vec4<f32>(_e3973.x, _e3973.y, _e3973.z, _e3973.w), vec4<f32>(_e3974.x, _e3974.y, _e3974.z, _e3974.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[0].xyz) - 0.91f) * 5.5f), 0f, 1f);
    let jawWeight: f32 = smoothstep(0.008f, 0.055f, -(castHeadposition_1[1u]));
    let cheek: f32 = (jawWeight * (1f - smoothstep(0.047f, 0.098f, -(castHeadposition_1[1u]))));
    let sag: f32 = ((1.018f - castHeadinstanceColor_1[1u]) * jawWeight);
    let jowl: f32 = smoothstep(0.014f, 0.054f, abs(castHeadposition_1[0u]));
    let fullness: f32 = (castHeadportraitFit_1[1u] * smoothstep(-0.018f, 0.042f, castHeadposition_1[2u]));
    transformed[0u] = (transformed[0u] * (((1f + (((0.046f * jawWeight) + (0.088f * cheek)) * (build - 0.5f))) - (0.073f * sag)) + (fullness * ((0.052f * jawWeight) + (((0.092f * cheek) - (0.071f * jawWeight)) * jowl)))));
    transformed[2u] = (transformed[2u] + (((((0.009f * jawWeight) + ((0.01f * cheek) * jowl)) * (build - 0.5f)) - ((0.015f * sag) * jowl)) + (((0.006f * fullness) * cheek) * jowl)));
    transformed[1u] = (transformed[1u] + (((0.0051f * fullness) * jawWeight) - ((0.031f * sag) * jowl)));
    let type_27: f32 = clamp(((castHeadinstanceColor_1[1u] - 0.92f) * 8.2f), -1f, 1f);
    let browLine: f32 = (1f - smoothstep(0.009f, 0.043f, abs((castHeadposition_1[1u] - 0.016f))));
    let facePlane: f32 = smoothstep(0.042f, 0.084f, castHeadposition_1[2u]);
    transformed[2u] = (transformed[2u] + (facePlane * (((0.0046f * browLine) * type_27) - ((0.004f * jawWeight) * type_27))));
    transformed[1u] = (transformed[1u] + (type_27 * ((0.058f * max(0f, castHeadposition_1[1u])) - (0.0031f * jawWeight))));
    let ax: f32 = abs(castHeadposition_1[0u]);
    let release_1: f32 = (facePlane * (1f - smoothstep(0.013f, 0.048f, abs((castHeadposition_1[1u] - 0.014f)))));
    let inner: f32 = (1f - smoothstep(0.009f, 0.044f, ax));
    let restLift: f32 = castHeadplate[2u];
    let highArch: f32 = (step(0.5f, castHeaduv_1[0u]) * step(0.5f, castHeaduv_1[1u]));
    let highRoot: f32 = ((1f - step(0.5f, castHeaduv_1[0u])) * step(0.5f, castHeaduv_1[1u]));
    let bias: f32 = clamp((castHeadposition_1[0u] * 53f), -1f, 1f);
    let raised: f32 = ((restLift * (0.57f + ((0.28f * bias) * tension))) - (highArch * 0.089f));
    let knot: f32 = (effort * ((0.69f + (0.27f * knit)) + ((0.21f * bias) * tension)));
    let browMask: f32 = smoothstep(-0.005f, 0.014f, castHeadposition_1[1u]);
    let arch_1: f32 = (smoothstep(0.003f, 0.017f, castHeadposition_1[1u]) * (1f - smoothstep(0.023f, 0.054f, castHeadposition_1[1u])));
    let tail: f32 = (smoothstep(0.012f, 0.04f, ax) * (1f - smoothstep(0.044f, 0.068f, ax)));
    let lift_1: f32 = (((((0.00011f + (0.0048f * raised)) - (0.0059f * knot)) + ((0.00209f * bias) * dart)) + ((0.0013f * bias) * profile)) - (0.00036f * blink));
    let lateral: f32 = (((((0.00066f + (0.0022f * restLift)) + (0.0019f * profile)) + ((0.00157f * bias) * tension)) - (0.0011f * knot)) - (0.0018f * highRoot));
    transformed[1u] = (transformed[1u] + ((release_1 * arch_1) * ((inner * lift_1) + (tail * lateral))));
    transformed[0u] = (transformed[0u] + ((((release_1 * arch_1) * inner) * bias) * ((0.00198f * restLift) - (0.00332f * knot))));
    transformed[2u] = (transformed[2u] + ((release_1 * arch_1) * ((inner * ((0.0018f * knot) - (0.00123f * restLift))) - (tail * (0.0012f + (0.0013f * restLift))))));
    let outerLid: f32 = ((release_1 * (1f - browMask)) * smoothstep(0.022f, 0.044f, ax));
    transformed[2u] = (transformed[2u] + (outerLid * (0.00105f + (0.00085f * cheekLift))));
    let nose: f32 = ((facePlane * (1f - smoothstep(0.008f, 0.031f, ax))) * (1f - smoothstep(0.005f, 0.028f, abs((castHeadposition_1[1u] + 0.036f)))));
    transformed[2u] = (transformed[2u] + (nose * ((0.0015f * castHeadportraitFit_1[1u]) + (0.00097f * tension))));
    transformed[1u] = (transformed[1u] + (nose * ((0.0016f * castHeadportraitFit_1[1u]) - (0.0011f * castHeadportraitFit_1[0u]))));
    let wing_1: f32 = (smoothstep(0.004f, 0.014f, ax) * nose);
    let flare: f32 = (wing_1 * (1f - smoothstep(0.013f, 0.024f, ax)));
    transformed[0u] = (transformed[0u] + ((nose * castHeadposition_1[0u]) * (0.09f - (0.061f * profile))));
    transformed[0u] = (transformed[0u] + (castHeadposition_1[0u] * ((nose * ((0.063f * acting) - (0.048f * castHeadportraitFit_1[1u]))) + (((0.069f * compression) - 0.041f) * wing_1))));
    transformed[1u] = (transformed[1u] + (flare * ((0.00246f * compression) - 0.0007f)));
    transformed[2u] = (transformed[2u] + (flare * ((0.0011f + (0.00069f * type_27)) + (0.00067f * compression))));
    let _e4417 = (castHeadposition_1[2u] > 0.033f);
    phi_4401_ = _e4417;
    if _e4417 {
        phi_4401_ = (castHeadposition_1[1u] < 0.003f);
    }
    let _e4422 = phi_4401_;
    phi_4408_ = _e4422;
    if _e4422 {
        phi_4408_ = (castHeadposition_1[1u] > -0.096f);
    }
    let _e4427 = phi_4408_;
    phi_4414_ = _e4427;
    if _e4427 {
        phi_4414_ = (castHeadvColor[0u] < 1.5f);
    }
    let _e4432 = phi_4414_;
    phi_4420_ = _e4432;
    if _e4432 {
        phi_4420_ = (castHeadcolor_1[1u] >= -0.5f);
    }
    let _e4437 = phi_4420_;
    if _e4437 {
        down = -(castHeadposition_1[1u]);
        tissue = ((smoothstep(0.033f, 0.063f, castHeadposition_1[2u]) * smoothstep(-0.003f, 0.016f, down)) * (1f - smoothstep(0.064f, 0.096f, down)));
        low = smoothstep(0.03f, 0.067f, down);
        path = ((ax - 0.025f) - (0.43f * (down - 0.039f)));
        pad_2 = (tissue * (1f - smoothstep(0.004f, 0.03f, abs((path - 0.014f)))));
        fold_1 = ((tissue * (1f - smoothstep(0.001f, 0.011f, abs(path)))) * smoothstep(0.016f, 0.032f, down));
        load = (compression - 0.19f);
        slack_1 = (((1f - compression) * low) * (1f - contact_1));
        transformed[1u] = (transformed[1u] + (pad_2 * (((load * (0.0063f - (0.0028f * low))) + (((low * 0.0025f) * bias) * castHeadjawPose_1[1u])) - (0.0021f * slack_1))));
        transformed[0u] = (transformed[0u] + (bias * (((load * ((0.0027f * pad_2) + (0.0016f * wing_1))) + (((0.0014f * pad_2) * low) * contact_1)) - ((0.00162f * pad_2) * slack_1))));
        transformed[2u] = (transformed[2u] + (((0.00132f + (load * 0.0046f)) * pad_2) - ((0.0027f * fold_1) * compression)));
        castHeadvColor[2u] = (castHeadvColor[2u] * ((1f + ((0.061f * load) * pad_2)) - ((0.137f * compression) * fold_1)));
    }
    let jawSide: f32 = (smoothstep(0.025f, 0.071f, ax) * smoothstep(0.062f, 0.122f, -(castHeadposition_1[1u])));
    transformed[0u] = (transformed[0u] * (1f - ((0.048f + (0.018f * contact_1)) * jawSide)));
    transformed[1u] = (transformed[1u] + (jawSide * (0.0034f + (0.0027f * contact_1))));
    let _e4588 = (abs(castHeadposition_1[1u]) < 0.022f);
    phi_4596_ = _e4588;
    if _e4588 {
        phi_4596_ = (castHeadposition_1[2u] > 0.042f);
    }
    let _e4593 = phi_4596_;
    if _e4593 {
        lid = ((facePlane * (1f - smoothstep(0.0055f, 0.018f, abs(castHeadposition_1[1u])))) * (1f - smoothstep(0.008f, 0.021f, abs((ax - 0.034f)))));
        span_1 = ((facePlane * (1f - smoothstep(0.009f, 0.022f, abs(castHeadposition_1[1u])))) * (1f - smoothstep(0.015f, 0.032f, abs((ax - 0.034f)))));
        cant = (span_1 * smoothstep(-0.21f, 0.58f, ((-0.7f * castHeadportraitFit_1[0u]) - (0.3f * castHeadportraitFit_1[1u]))));
        transformed[1u] = (transformed[1u] + (cant * ((0.062f * (0.034f - ax)) + (0.073f * castHeadposition_1[1u]))));
        tilt_1 = (sign(castHeadposition_1[0u]) * type_27);
        narrow = abs((step(0.5f, castHeaduv_1[0u]) - step(0.5f, castHeaduv_1[1u])));
        stare = step(0f, (castHeadposition_1[0u] * (1f - (2f * narrow))));
        weight = smoothstep(0.24f, 0.89f, abs(castHeadportraitFit_1[0u]));
        hood = (weight * step(0f, (castHeadposition_1[0u] * castHeadportraitFit_1[0u])));
        load_1 = (((0.079f * acting) + (0.041f * pressure)) + (0.106f * cheekLift));
        openingScale = (((((((((0.076f + (0.028f * tilt_1)) + (0.051f * tension)) + (0.041f * restLift)) - (0.085f * hood)) + (stare * (0.014f + (0.039f * pressure)))) - load_1) + (0.071f * effort)) - (0.048f * knot)) + (acquire * (0.094f + (1.17f * load_1))));
        openingScale = clamp(openingScale, -0.154f, 0.364f);
        closeEye = clamp(((blink * ((0.96f + ((0.146f * tilt_1) * (1f - blink))) + (0.04f * blink))) + (unfocused * (0.47f - (0.18f * tilt_1)))), 0f, 1f);
        castHeadskyPoint[2u] = closeEye;
        upper = smoothstep(-0.005f, 0.007f, castHeadposition_1[1u]);
        followEye = ((((((0.00071f * acquire) + (0.00037f * effort)) - (0.000194f * castHeadrecovery[3u])) + (0.00081f * tilt_1)) + (0.00078f * restLift)) - (0.00114f * hood));
        lower_1 = ((((0.00162f * cheekLift) + (0.00053f * knot)) + (0.00098f * smoothstep(0.034f, 0.048f, ax))) - 0.00052f);
        transformed[1u] = (transformed[1u] + (lid * (((((openingScale * castHeadposition_1[1u]) - (0.00041f * (0.47f - (0.54f * tilt_1)))) - (0.00018f * acting)) + (((0.019f - (0.047f * restLift)) + (0.041f * castHeadportraitFit_1[1u])) * (0.032f - ax))) + mix(lower_1, followEye, upper))));
        transformed[2u] = (transformed[2u] - (lid * (0.00119f - (0.00051f * tilt_1))));
        let _e4813 = (castHeadvColor[0u] < -1.5f);
        phi_4853_ = _e4813;
        if _e4813 {
            phi_4853_ = (castHeadvColor[0u] > -1.84f);
        }
        let _e4818 = phi_4853_;
        if _e4818 {
            top = (castHeadvColor[0u] < -1.66f);
            open = (1f - closeEye);
            travel = (0.028f * castHeadcolor_1[1u]);
            scale = ((((1.036f + (lid * openingScale)) - (0.079f * tension)) - (0.046f * profile)) + (0.062f * cant));
            offset = ((travel * scale) + (((lid * select(0.18f, 0.61f, top)) * min(1f, (travel * select(516f, 153f, top)))) * (followEye - lower_1)));
            let _e4858 = open;
            let _e4859 = top;
            if _e4859 {
                local_9 = offset;
            } else {
                local_9 = -(offset);
            }
            transformed[1u] = (transformed[1u] + (_e4858 * local_9));
            transformed[2u] = (transformed[2u] + (open * ((0.008f * castHeadsnarl_1[2u]) + ((0.024f * castHeadsnarl_1[3u]) * closeEye))));
        } else {
            let _e4886 = (castHeadvColor[0u] < -1.84f);
            phi_4944_ = _e4886;
            if _e4886 {
                phi_4944_ = (castHeadvColor[0u] > -2.5f);
            }
            let _e4891 = phi_4944_;
            if _e4891 {
                transformed[1u] = (transformed[1u] + ((0.00148f * closeEye) * castHeadvColor[1u]));
                transformed[2u] = (transformed[2u] - (0.0038f * smoothstep(0.41f, 0.827f, closeEye)));
            }
        }
        castHeadheadPoint[3u] = (((lid * (openingScale + (0.122f * profile))) - (0.16f * tension)) + (0.073f * cant));
        let _e4924 = (castHeadrecovery.zw + parallax);
        let _e4925 = castHeadrecovery;
        castHeadrecovery = vec4<f32>(_e4925.x, _e4925.y, _e4924.x, _e4924.y);
    }
    let _e4933 = (castHeadvColor[0u] > 1.5f);
    phi_4992_ = _e4933;
    if _e4933 {
        phi_4992_ = (castHeadportraitFit_1[2u] >= 2f);
    }
    let _e4938 = phi_4992_;
    if _e4938 {
        pulse = floor((0.5f + ((castHeadportraitFit_1[2u] - cutLength) * 2097152f)));
        if (pulse > 64f) {
            let _e4948 = pulse;
            let _e4955 = floor((pulse / 64f));
            swing = (vec2<f32>((_e4948 - (floor((_e4948 / 64f)) * 64f)), (_e4955 - (floor((_e4955 / 64f)) * 64f))) - vec2(32f));
            turn = ((floor((pulse / 4096f)) - 7f) * 0.025f);
            fall = smoothstep(-0.059f, 0.075f, -(transformed[1u]));
            sweep_1 = (0.49f + (4.13f * (study[3u] - 0.76f)));
            if (study[3u] > 0.75f) {
                local_10 = ((fall * sweep_1) + (0.16f * abs(castHeadsnarl_1[1u])));
            } else {
                local_10 = (0.91f * abs(castHeadsnarl_1[1u]));
            }
            free = local_10;
            radius = (castHeadposition_1.xz + vec2<f32>(0f, 0.022f));
            arc_2 = ((swing * 0.001f) + ((vec2<f32>(radius[1u], -(radius[0u])) - (radius * (0.5f * turn))) * turn));
            arc_2[0u] = (arc_2[0u] * (1f - ((0.58f * step((arc_2[0u] * castHeadposition_1[0u]), 0f)) * smoothstep(0.02f, 0.07f, castHeadposition_1[2u]))));
            let _e5033 = (transformed.xz + (arc_2 * free));
            transformed = vec3<f32>(_e5033.x, transformed.y, _e5033.y);
            transformed[1u] = (transformed[1u] + (free * ((3.74f * dot(arc_2, arc_2)) + ((0.72f * castHeadposition_1[0u]) * arc_2[0u]))));
        }
    }
    let _e5058 = (castHeadvColor[0u] > 1.95f);
    phi_5132_ = _e5058;
    if _e5058 {
        phi_5132_ = (castHeadvColor[0u] < 2.5f);
    }
    let _e5063 = phi_5132_;
    if (_e5063 && !bwCastCompact()) {
        let t: vec2<f32> = castHeadsnarl_1.zw;
        let _e5066 = t;
        axis = vec3<f32>(_e5066.x, _e5066.y, ((1f - abs(t[0u])) - abs(t[1u])));
        let _e5087 = (axis.xy - (sign(t) * max(0f, -(axis[2u]))));
        axis = vec3<f32>(_e5087.x, _e5087.y, axis.z);
        let _e5093 = castHeadaxisA_1;
        let _e5094 = castHeadaxisB_1;
        let _e5095 = castHeadaxisC_1;
        let _e5116 = mat4x4<f32>(vec4<f32>(_e5093.x, _e5093.y, _e5093.z, _e5093.w), vec4<f32>(_e5094.x, _e5094.y, _e5094.z, _e5094.w), vec4<f32>(_e5095.x, _e5095.y, _e5095.z, _e5095.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w));
        castHeadskyPoint = ((mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f)) * mat3x3<f32>(_e5116[0].xyz, _e5116[1].xyz, _e5116[2].xyz)) * normalize(axis));
    }
    if (castHeadvColor[0u] > 4f) {
        castHeadheadPoint[3u] = castHeadsnarl_1[2u];
        if (abs(castHeadheadPoint[3u]) > 0.5f) {
            let _e5138 = castHeadaxisA_1;
            let _e5139 = castHeadaxisB_1;
            let _e5140 = castHeadaxisC_1;
            let delta: vec2<f32> = (mat4x4<f32>(vec4<f32>(_e5138.x, _e5138.y, _e5138.z, _e5138.w), vec4<f32>(_e5139.x, _e5139.y, _e5139.z, _e5139.w), vec4<f32>(_e5140.x, _e5140.y, _e5140.z, _e5140.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[3].xz - castHeadtoCamera_1.xz);
            castHeadvColor[0u] = mix(castHeadvColor[0u], 4.01f, smoothstep(5.12f, 8.46f, dot(delta, delta)));
        }
        castHeadvColor[1u] = (castHeadvColor[1u] * (1f + ((0.29f - (0.19f * castHeadfibers[2u])) * type_27)));
        let lengthen: f32 = (smoothstep(0.036f, 0.123f, -(castHeadposition_1[1u])) * abs(castHeadsnarl_1[1u]));
        transformed[1u] = (transformed[1u] - ((0.048f * lengthen) * (0.46f + (0.54f * type_27))));
        transformed[0u] = (transformed[0u] + ((0.015f * lengthen) * (build - 0.5f)));
        let _e5213 = castHeadaxisA_1;
        let _e5214 = castHeadaxisB_1;
        let _e5215 = castHeadaxisC_1;
        let _e5239 = castHeadaxisA_1;
        let _e5240 = castHeadaxisB_1;
        let _e5241 = castHeadaxisC_1;
        let tilt_2: vec2<f32> = vec2<f32>(mat4x4<f32>(vec4<f32>(_e5213.x, _e5213.y, _e5213.z, _e5213.w), vec4<f32>(_e5214.x, _e5214.y, _e5214.z, _e5214.w), vec4<f32>(_e5215.x, _e5215.y, _e5215.z, _e5215.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[0].y, mat4x4<f32>(vec4<f32>(_e5239.x, _e5239.y, _e5239.z, _e5239.w), vec4<f32>(_e5240.x, _e5240.y, _e5240.z, _e5240.w), vec4<f32>(_e5241.x, _e5241.y, _e5241.z, _e5241.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w))[2].y);
        let lag: vec2<f32> = (vec2<f32>((0.55f * castHeadjawPose_1[1u]), (1f - castHeadinstanceColor_1[0u])) - tilt_2);
        let bend: f32 = (abs(castHeadsnarl_1[1u]) + (0.22f * smoothstep(0.026f, 0.091f, -(castHeadposition_1[1u]))));
        let _e5290 = (transformed.xz + ((lag * 0.027f) * bend));
        transformed = vec3<f32>(_e5290.x, transformed.y, _e5290.y);
    }
    if (castHeadvColor[0u] > 1.5f) {
        if (study[3u] > 0.75f) {
            local_11 = (shape < 2f);
        } else {
            if (study[3u] > 0.25f) {
                local_12 = (shape > 0f);
            } else {
                if (study[3u] < -0.75f) {
                    local_13 = (shape >= 2f);
                } else {
                    let _e5315 = study[3u];
                    let _e5317 = shape;
                    local_13 = ((_e5315 < -0.25f) && (_e5317 != 1f));
                }
                local_12 = local_13;
            }
            local_11 = local_12;
        }
        hidden = local_11;
        let _e5325 = (castHeadvColor[0u] > 4f);
        phi_5431_ = _e5325;
        if _e5325 {
            phi_5431_ = (abs(castHeadheadPoint[3u]) > 0.5f);
        }
        let _e5331 = phi_5431_;
        let _e5332 = shape;
        if (_e5331 && (_e5332 < 1f)) {
            hidden = true;
        }
        let _e5335 = hidden;
        phi_5460_ = _e5335;
        if !(_e5335) {
            let _e5339 = (castHeadportraitFit_1[2u] < 0f);
            phi_5459_ = _e5339;
            if _e5339 {
                let _e5342 = (castHeadvColor[0u] > 1.9f);
                phi_5458_ = _e5342;
                if !(_e5342) {
                    phi_5458_ = (abs(study[3u]) > 0.25f);
                }
                phi_5459_ = phi_5458_;
            }
            phi_5460_ = phi_5459_;
        }
        let _e5353 = phi_5460_;
        if _e5353 {
            transformed = vec3<f32>(0f, 0f, 0f);
        }
        let _e5356 = (castHeadvColor[0u] > 2.5f);
        phi_5471_ = _e5356;
        if _e5356 {
            phi_5471_ = (castHeadvColor[0u] < 3f);
        }
        let _e5361 = phi_5471_;
        if _e5361 {
            castHeadvColor[0u] = 1f;
        }
        // The original compact mesh has six darker raised hair sections.
        if(bwCastCompact()&&study.w>.999&&castHeadvColor.r>2.14&&castHeadvColor.r<2.5){
            castHeadvColor[1u]*=.76;
        }
    }
    let _e5364 = (variation > 0.5f);
    phi_5495_ = _e5364;
    if _e5364 {
        let _e5367 = (castHeadvColor[0u] < -2.5f);
        phi_5494_ = _e5367;
        if !(_e5367) {
            let _e5371 = (castHeadvColor[0u] < -0.5f);
            phi_5493_ = _e5371;
            if _e5371 {
                phi_5493_ = (castHeadvColor[0u] > -1.5f);
            }
            phi_5494_ = phi_5493_;
        }
        phi_5495_ = phi_5494_;
    }
    let _e5380 = phi_5495_;
    if _e5380 {
        transformed = vec3<f32>(0f, 0f, 0f);
    }
    let _e5381 = castHeadaxisA_1;
    let _e5382 = castHeadaxisB_1;
    let _e5383 = castHeadaxisC_1;
    let _e5404 = mat4x4<f32>(vec4<f32>(_e5381.x, _e5381.y, _e5381.z, _e5381.w), vec4<f32>(_e5382.x, _e5382.y, _e5382.z, _e5382.w), vec4<f32>(_e5383.x, _e5383.y, _e5383.z, _e5383.w), vec4<f32>(vec4<f32>(0f, 0f, 0f, 1f).x, vec4<f32>(0f, 0f, 0f, 1f).y, vec4<f32>(0f, 0f, 0f, 1f).z, vec4<f32>(0f, 0f, 0f, 1f).w));
    castHeadskinTravel = (mat3x3<f32>(vec3<f32>(1f, 0f, 0f), vec3<f32>(0f, 1f, 0f), vec3<f32>(0f, 0f, 1f)) * (mat3x3<f32>(_e5404[0].xyz, _e5404[1].xyz, _e5404[2].xyz) * (transformed - castHeadposition_1)));
    castHeadpoint = transformed;
    castHeadsurface = objectNormal;
    let _e5419 = transformed;
    return;
}

struct castHeadArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,msnarl:vec4f,mboneShape:vec4f,mexpression:vec4f,mgroom:vec4f,mfittedStudy:vec4f,mportraitFit:vec4f,mjawPose:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mtoCamera:vec4f}
struct castHeadResult {mpoint:vec3f,msurface:vec3f,mvColor:vec3f,mheadPoint:vec4f,mplate:vec4f,mrecovery:vec4f,mfibers:vec3f,mtintSkin:vec4f,mskinTravel:vec3f,mskyPoint:vec3f}
fn castHeadWarp(args:castHeadArgs)->castHeadResult{
castHeadposition_1=args.mposition;
castHeadnormal_1=args.mnormal;
castHeaduv_1=args.muv;
castHeadcolor_1=args.mcolor;
castHeadinstanceColor_1=args.minstanceColor;
castHeadsnarl_1=args.msnarl;
castHeadboneShape_1=args.mboneShape;
castHeadexpression_1=args.mexpression;
castHeadgroom_1=args.mgroom;
castHeadfittedStudy_1=args.mfittedStudy;
castHeadportraitFit_1=args.mportraitFit;
castHeadjawPose_1=args.mjawPose;
castHeadaxisA_1=args.maxisA;
castHeadaxisB_1=args.maxisB;
castHeadaxisC_1=args.maxisC;
castHeadtoCamera_1=args.mtoCamera;
castHeadmain_1();
var value:castHeadResult;
value.mpoint=castHeadpoint;
value.msurface=castHeadsurface;
value.mvColor=castHeadvColor;
value.mheadPoint=castHeadheadPoint;
value.mplate=castHeadplate;
value.mrecovery=castHeadrecovery;
value.mfibers=castHeadfibers;
value.mtintSkin=castHeadtintSkin;
value.mskinTravel=castHeadskinTravel;
value.mskyPoint=castHeadskyPoint;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvColor:vec3f,mheadPoint:vec4f,mplate:vec4f,mrecovery:vec4f,mfibers:vec3f,mtintSkin:vec4f,mskinTravel:vec3f,mskyPoint:vec3f,mUv:vec2f,rideRow:f32}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castHeadArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;var bwChannel5=0u;var bwChannel6=0u;var bwChannel7=0u;var bwChannel8=0u;
{ let end=u32(castPose[106u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/30u;
let sampleId=(block%30u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(5700u,${farCount(45)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(411860u,${farStart(45)}u,light)+vi);
bwPickedPose=u32(castPose[44u])+id*27u;
bwChannel0=191278u;bwChannel1=389318u;bwChannel2=391572u;bwChannel3=789908u;bwChannel4=397208u;bwChannel5=801180u;bwChannel6=805688u;bwChannel7=810196u;bwChannel8=407352u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[107u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(1021u,${Math.ceil(farCount(45)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<195942u);
 bwPickedIndex=castBothU(6398414u+vi);
 bwChannel0=2693819u;bwChannel1=5620894u;bwChannel2=5698646u;bwChannel3=11630548u;bwChannel4=5893026u;bwChannel5=12019308u;bwChannel6=12174812u;bwChannel7=12330316u;bwChannel8=6242910u;
}else{
 if(sampleId>=select(5700u,${farCount(45)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(411860u,${farStart(45)}u,light)+sampleId);
 bwChannel0=191278u;bwChannel1=389318u;bwChannel2=391572u;bwChannel3=789908u;bwChannel4=397208u;bwChannel5=801180u;bwChannel6=805688u;bwChannel7=810196u;bwChannel8=407352u;
}
bwPickedPose=u32(castPose[45u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[108u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/36u;
let sampleId=(block%36u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(6876u,${farCount(47)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(456224u,${farStart(47)}u,light)+vi);
bwPickedPose=u32(castPose[46u])+id*27u;
bwChannel0=208780u;bwChannel1=426482u;bwChannel2=429456u;bwChannel3=867836u;bwChannel4=436892u;bwChannel5=882708u;bwChannel6=888656u;bwChannel7=894604u;bwChannel8=450276u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[109u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(1161u,${Math.ceil(farCount(47)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<222786u);
 bwPickedIndex=castBothU(7787964u+vi);
 bwChannel0=3297178u;bwChannel1=6869804u;bwChannel2=6961620u;bwChannel3=14198688u;bwChannel4=7191160u;bwChannel5=14657768u;bwChannel6=14841400u;bwChannel7=15025032u;bwChannel8=7604332u;
}else{
 if(sampleId>=select(6876u,${farCount(47)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(456224u,${farStart(47)}u,light)+sampleId);
 bwChannel0=208780u;bwChannel1=426482u;bwChannel2=429456u;bwChannel3=867836u;bwChannel4=436892u;bwChannel5=882708u;bwChannel6=888656u;bwChannel7=894604u;bwChannel8=450276u;
}
bwPickedPose=u32(castPose[47u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[110u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/29u;
let sampleId=(block%29u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(5556u,${farCount(49)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(490844u,${farStart(49)}u,light)+vi);
bwPickedPose=u32(castPose[48u])+id*27u;
bwChannel0=231550u;bwChannel1=469502u;bwChannel2=471636u;bwChannel3=949676u;bwChannel4=476972u;bwChannel5=960348u;bwChannel6=964616u;bwChannel7=968884u;bwChannel8=486576u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[111u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(909u,${Math.ceil(farCount(49)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<174444u);
 bwPickedIndex=castBothU(8908038u+vi);
 bwChannel0=4005375u;bwChannel1=8217816u;bwChannel2=8286838u;bwChannel3=16780744u;bwChannel4=8459394u;bwChannel5=17125856u;bwChannel6=17263900u;bwChannel7=17401944u;bwChannel8=8769994u;
}else{
 if(sampleId>=select(5556u,${farCount(49)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(490844u,${farStart(49)}u,light)+sampleId);
 bwChannel0=231550u;bwChannel1=469502u;bwChannel2=471636u;bwChannel3=949676u;bwChannel4=476972u;bwChannel5=960348u;bwChannel6=964616u;bwChannel7=968884u;bwChannel8=486576u;
}
bwPickedPose=u32(castPose[49u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[112u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/30u;
let sampleId=(block%30u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(5700u,${farCount(51)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(525704u,${farStart(51)}u,light)+vi);
bwPickedPose=u32(castPose[50u])+id*27u;
bwChannel0=248200u;bwChannel1=503162u;bwChannel2=505416u;bwChannel3=1017596u;bwChannel4=511052u;bwChannel5=1028868u;bwChannel6=1033376u;bwChannel7=1037884u;bwChannel8=521196u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[113u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(948u,${Math.ceil(farCount(51)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<181914u);
 bwPickedIndex=castBothU(10033538u+vi);
 bwChannel0=4541241u;bwChannel1=9301956u;bwChannel2=9375114u;bwChannel3=18969704u;bwChannel4=9558010u;bwChannel5=19335496u;bwChannel6=19481812u;bwChannel7=19628128u;bwChannel8=9887222u;
}else{
 if(sampleId>=select(5700u,${farCount(51)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(525704u,${farStart(51)}u,light)+sampleId);
 bwChannel0=248200u;bwChannel1=503162u;bwChannel2=505416u;bwChannel3=1017596u;bwChannel4=511052u;bwChannel5=1028868u;bwChannel6=1033376u;bwChannel7=1037884u;bwChannel8=521196u;
}
bwPickedPose=u32(castPose[51u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
if(bwUseRow){
let castId=bwPickedIndex;
let castOffset=bwPickedPose;
let castModel=castMatrix(castOffset);
let castTint=castFour(castOffset+15u).yzw;
let modelPosition=vec3f(castBothF(bwChannel0+3u*castId),castBothF((bwChannel0+1u)+3u*castId),castBothF((bwChannel0+2u)+3u*castId));
let modelUv=vec2f(castBothUV(bwChannel1+2u*castId),castBothUV((bwChannel1+1u)+2u*castId));
let modelColor=vec3f(castBothSN(bwChannel2+3u*castId),castBothSN((bwChannel2+1u)+3u*castId),castBothSN((bwChannel2+2u)+3u*castId));
let modelSnarl=vec4f(castBothByte(bwChannel3+4u*castId),castBothByte((bwChannel3+1u)+4u*castId),castBothByte((bwChannel3+2u)+4u*castId),castBothByte((bwChannel3+3u)+4u*castId));
let modelNormal=vec3f(castBothSN(bwChannel4+3u*castId),castBothSN((bwChannel4+1u)+3u*castId),castBothSN((bwChannel4+2u)+3u*castId));
let modelBoneShape=vec4f(castBothByte(bwChannel5+4u*castId),castBothByte((bwChannel5+1u)+4u*castId),castBothByte((bwChannel5+2u)+4u*castId),castBothByte((bwChannel5+3u)+4u*castId));
let modelExpression=vec4f(castBothByte(bwChannel6+4u*castId),castBothByte((bwChannel6+1u)+4u*castId),castBothByte((bwChannel6+2u)+4u*castId),castBothByte((bwChannel6+3u)+4u*castId));
let modelGroom=vec4f(castBothByte(bwChannel7+4u*castId),castBothByte((bwChannel7+1u)+4u*castId),castBothByte((bwChannel7+2u)+4u*castId),castBothByte((bwChannel7+3u)+4u*castId));
let modelFittedStudy=vec4f(castBothH(bwChannel8+4u*castId),castBothH((bwChannel8+1u)+4u*castId),castBothH((bwChannel8+2u)+4u*castId),castBothH((bwChannel8+3u)+4u*castId));
let poseJawPose=castFour(castOffset+19u);
let posePortraitFit=castFour(castOffset+23u);
var attributes:castHeadArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.msnarl=modelSnarl;
attributes.mboneShape=modelBoneShape;
attributes.mexpression=modelExpression;
attributes.mgroom=modelGroom;
attributes.mfittedStudy=modelFittedStudy;
attributes.mportraitFit=posePortraitFit;
attributes.mjawPose=poseJawPose;
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mtoCamera=vec4f(eye-castModel[3].xyz,0.);

model=castModel;args=attributes;
}
}
var result:VertexOutput;
result.rideRow=floor(args.mportraitFit.w/16384.);
args.mportraitFit.w-=result.rideRow*16384.;
let warped=castHeadWarp(args);
result.at=(model*vec4f(warped.mpoint,1.)).xyz;
if(model[0].w>0.){result.at.y=max(result.at.y,model[0].w-1024.012);}
let a=model[0].xyz;let b=model[1].xyz;let c=model[2].xyz;
let lengths=vec3f(dot(a,a),dot(b,b),dot(c,c));
result.coatNormal=normalize(mat3x3f(a,b,c)*(warped.msurface/lengths));
result.mUv=args.muv;
result.mvColor=warped.mvColor;
result.mheadPoint=warped.mheadPoint;
result.mplate=warped.mplate;
result.mrecovery=warped.mrecovery;
result.mfibers=warped.mfibers;
result.mtintSkin=warped.mtintSkin;
result.mskinTravel=skinInView(warped.mskinTravel);
result.mskyPoint=select(warped.mskyPoint,skinInView(warped.mskyPoint),warped.mvColor.r>1.95&&warped.mvColor.r<2.5);
return result;}
fn stirShade(c:VertexOutput)->bool{return true;}

${surface}`;
