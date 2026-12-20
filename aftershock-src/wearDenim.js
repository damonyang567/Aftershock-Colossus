import {textures as images,surface} from "./outbreak/cast/art/denim.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearDenim_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<private> castDenimposition_1: vec3<f32>;
var<private> castDenimanchor_1: vec4<f32>;
var<private> castDenimyokeX_1: vec4<f32>;
var<private> castDenimstride_1: vec4<f32>;
var<private> castDenimuv_1: vec2<f32>;
var<private> castDenimnormal_1: vec3<f32>;
var<private> castDenimyokeZ_1: vec4<f32>;
var<private> castDenimyokeY_1: vec4<f32>;
var<private> castDenimaxisA_1: vec4<f32>;
var<private> castDenimaxisB_1: vec4<f32>;
var<private> castDenimaxisC_1: vec4<f32>;
var<private> castDenimcenter_1: vec4<f32>;
var<private> castDenimvMapUv: vec2<f32>;
var<private> castDenimvColor: vec3<f32>;
var<private> castDenimcolor_1: vec3<f32>;
var<private> castDeniminstanceColor_1: vec3<f32>;
var<private> castDenimbloodCoord_1: vec3<f32>;
var<private> castDenimtransfer: vec3<f32>;
var<private> castDenimwashOut: vec3<f32>;
var<private> castDenimpiping: vec2<f32>;
var<private> castDenimpoint_1: vec3<f32>;
var<private> castDenimsurface_1: vec3<f32>;

var<private> castDenimvClothCut: vec4<f32>;

fn castDenimarmholevf2f1_(d: ptr<function, vec2<f32>>, side: ptr<function, f32>) -> vec3<f32> {
    var up: f32;
    up = ((*side) * (*d)[0u]);
    return vec3<f32>(((*side) * (((0.156f - (0.015f * up)) - ((0.013f * (*d)[1u]) * (*d)[1u])) - (0.002f * (*d)[1u]))), (((0.069f * up) - 0.009f) + (0.004f * (*d)[1u])), ((0.081f * (*d)[1u]) + ((0.008f * (*d)[1u]) * (*d)[1u])));
}

fn castDenimclothCofactormf33_(m: ptr<function, mat3x3<f32>>) -> mat3x3<f32> {
    let _e522 = (*m)[1];
    let _e524 = (*m)[2];
    let _e525 = cross(_e522, _e524);
    let _e527 = (*m)[2];
    let _e529 = (*m)[0];
    let _e530 = cross(_e527, _e529);
    let _e532 = (*m)[0];
    let _e534 = (*m)[1];
    let _e535 = cross(_e532, _e534);
    return mat3x3<f32>(vec3<f32>(_e525.x, _e525.y, _e525.z), vec3<f32>(_e530.x, _e530.y, _e530.z), vec3<f32>(_e535.x, _e535.y, _e535.z));
}

fn castDenimshoulderBlend() -> vec4<f32> {
    return normalize(mix(vec4<f32>(0f, 0f, 0f, 1f), castDenimyokeX_1, vec4(-(castDenimanchor_1[3u]))));
}

fn castDenimtuckEdgef1_(d_1: ptr<function, f32>) -> vec2<f32> {
    var profile: vec2<f32>;
    var slope: vec2<f32>;
    let x: vec2<f32> = vec2<f32>((*d_1), ((1.36f * (*d_1)) - 1.65f));
    profile = (vec2(1f) / (vec2(1f) + (x * x)));
    slope = (((x * -2f) * profile) * profile);
    return vec2<f32>((profile[0u] - (0.72f * profile[1u])), (slope[0u] - (0.9792f * slope[1u])));
}

fn castDenimsleeveFoldvf2f1f1_(station: ptr<function, vec2<f32>>, side_1: ptr<function, f32>, t: ptr<function, f32>) -> vec2<f32> {
    var param: f32;
    let hang: f32 = (((*side_1) * 2f) * ((castDenimyokeX_1[0u] * castDenimyokeX_1[1u]) + (castDenimyokeX_1[2u] * castDenimyokeX_1[3u])));
    let pit: f32 = (1f - smoothstep(-0.82f, 0.21f, ((*side_1) * (*station)[0u])));
    let slack: f32 = (((pit * (*t)) * (1f - (*t))) * (0.024f + (0.019f * hang)));
    let _e557 = slack;
    param = (24f * ((((*t) - 0.42f) + (0.092f * (*station)[1u])) - (0.074f * hang)));
    let _e568 = castDenimtuckEdgef1_((&param));
    return (_e568 * _e557);
}

fn castDenimsleeveStation() -> vec2<f32> {
    return ((castDenimanchor_1.xy - vec2<f32>(0.12f, -0.134f)) * 50f);
}

fn castDenimyardagevf2_(st: ptr<function, vec2<f32>>) -> vec2<f32> {
    if (castDenimstride_1[0u] > 1f) {
        let leg: f32 = step(0.5f, (*st)[0u]);
        let wear: f32 = fract(((0.381966f * castDenimstride_1[0u]) + (0.329f * leg)));
        if (wear < 0.39f) {
            let _e539 = leg;
            let _e542 = (*st)[0u];
            (*st)[0u] = (_e542 + (0.5f - _e539));
        }
        let lap: f32 = (smoothstep(0.034f, 0.283f, (*st)[1u]) * (1f - smoothstep(0.519f, 0.754f, (*st)[1u])));
        let _e553 = lap;
        let _e554 = wear;
        let _e559 = (*st)[1u];
        (*st)[1u] = (_e559 + ((_e553 * (_e554 - 0.5f)) * 0.189f));
    }
    return (*st);
}

fn castDenimshoulderTurnvf4vf3_(q: ptr<function, vec4<f32>>, p: ptr<function, vec3<f32>>) -> vec3<f32> {
    return ((*p) + (cross((*q).xyz, (cross((*q).xyz, (*p)) + ((*p) * (*q)[3u]))) * 2f));
}

fn castDenimjerseyPullvf2vf3f1f1f1_(n: ptr<function, vec2<f32>>, down: ptr<function, vec3<f32>>, cut: ptr<function, f32>, bend: ptr<function, f32>, side_2: ptr<function, f32>) -> f32 {
    var pull: f32;
    var caught: f32;
    let slack_1: f32 = clamp((1f + (*down)[1u]), 0f, 1f);
    let high: f32 = max(0f, -(dot((*n), (*down).xz)));
    pull = (((((0.066f * (*cut)) + (0.006f * dot((*n), (*down).xz))) - (slack_1 * (0.011f + (0.008f * high)))) - ((0.012f * (*bend)) * max(0f, (*n)[1u]))) + ((0.006f * (*side_2)) * (*n)[0u]));
    caught = min(0f, (pull + 0.034f));
    return (pull + ((caught * caught) / (0.009f - caught)));
}

fn castDenimfabricAge() -> f32 {
    return 1f;
}

fn castDenimelbowStation() -> f32 {
    return dot((castDenimposition_1.yz + vec2<f32>(0.305f, 0f)), vec2<f32>(-0.950796f, 0.309816f));
}

fn castDenimarmTurnf1_(a: ptr<function, f32>) -> mat2x2<f32> {
    return mat2x2<f32>(vec2<f32>(cos((*a)), -(sin((*a)))), vec2<f32>(sin((*a)), cos((*a))));
}

fn castDenimelbowTurnf1_(rate: ptr<function, f32>) -> mat2x2<f32> {
    var param_1: f32;
    (*rate) = 0f;
    if true {
        return mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));
    }
    let _e523 = castDenimelbowStation();
    let t_1: f32 = clamp((0.5f + (_e523 / 0.212f)), 0f, 1f);
    let _e527 = t_1;
    let _e529 = t_1;
    (*rate) = ((0f * _e527) * (1f - _e529));
    param_1 = (((0f * t_1) * t_1) * (3f - (2f * t_1)));
    let _e540 = castDenimarmTurnf1_((&param_1));
    return _e540;
}

fn castDenimmain_1() {
    var param_2: f32;
    var fitted: vec3<f32>;
    var clothSlope: vec3<f32>;
    var occlusion: f32;
    var waistband: f32;
    var fastened: f32;
    var overcoat: f32;
    var looseTop: f32;
    var size: f32;
    var t_2: f32;
    var upper: f32;
    var lower: f32;
    var biceps: f32;
    var forearm: f32;
    var growth: f32;
    var radial: vec2<f32>;
    var depth: f32;
    var m_1: vec4<f32>;
    var r: vec2<f32>;
    var axis: vec2<f32>;
    var lobe: vec2<f32>;
    var weight: vec2<f32>;
    var slope_1: vec2<f32>;
    var flank: f32;
    var rise: vec2<f32>;
    var arch: f32;
    var pitch: f32;
    var y: f32;
    var param_3: f32;
    var param_4: f32;
    var local: f32;
    var local_1: f32;
    var param_5: f32;
    var param_6: f32;
    var param_7: f32;
    var param_8: f32;
    var param_9: f32;
    var param_10: f32;
    var param_11: f32;
    var path: f32;
    var back_2: f32;
    var blade_2: f32;
    var shoulder: f32;
    var bias_2: f32;
    var ridge_3: vec2<f32>;
    var param_12: f32;
    var shape: f32;
    var hand: f32;
    var tail_1: f32;
    var coat: f32;
    var wind: f32;
    var vent: f32;
    var edge: f32;
    var loose: f32;
    var hip: f32;
    var bits: vec3<f32>;
    var motion: vec3<f32>;
    var back_3: f32;
    var free: f32;
    var leaf: f32;
    var split: f32;
    var leg_1: f32;
    var lag: f32;
    var flare_1: f32;
    var lift_1: f32;
    var flute: f32;
    var fold_1: vec2<f32>;
    var param_13: f32;
    var depth_1: f32;
    var gather: f32;
    var sideRoll: vec2<f32>;
    var param_14: f32;
    var seam: f32;
    var local_2: f32;
    var band_1: vec2<f32>;
    var param_15: f32;
    var side_4: f32;
    var pull_3: f32;
    var pitch_1: f32;
    var pin: f32;
    var local_3: f32;
    var local_4: vec3<f32>;
    var cut_2: f32;
    var reach: f32;
    var down_1: vec3<f32>;
    var bend_1: f32;
    var n_2: vec2<f32>;
    var low: f32;
    var edge_2: f32;
    var ease_1: f32;
    var drift: f32;
    var axial: f32;
    var param_16: vec2<f32>;
    var param_17: vec3<f32>;
    var param_18: f32;
    var param_19: f32;
    var param_20: f32;
    var hem_1: f32;
    var lie: f32;
    var taper: f32;
    var seat_1: f32;
    var bias_4: vec2<f32>;
    var d_3: f32;
    var free_1: f32;
    var fold_2: vec2<f32>;
    var param_21: f32;
    var bulk: f32;
    var surface: f32;
    var outer: f32;
    var radius: f32;
    var forward: vec2<f32>;
    var t_3: f32;
    var slack_3: f32;
    var hang_1: f32;
    var section: f32;
    var along: vec2<f32>;
    var across_1: vec2<f32>;
    var offset: vec2<f32>;
    var radial_1: vec2<f32>;
    var inside: f32;
    var hand_1: f32;
    var sag: f32;
    var station_2: f32;
    var compression: f32;
    var roll_2: f32;
    var local_5: f32;
    var pinch_1: f32;
    var slack_4: f32;
    var valley: f32;
    var lip: f32;
    var fan: f32;
    var high_2: vec2<f32>;
    var param_22: f32;
    var low_1: vec2<f32>;
    var param_23: f32;
    var dart_1: vec2<f32>;
    var param_24: f32;
    var fold_3: f32;
    var slope_3: f32;
    var n_3: vec3<f32>;
    var point: f32;
    var turn_2: f32;
    var slide: f32;
    var h: f32;
    var fit: f32;
    var shortHem: f32;
    var style: f32;
    var side_5: f32;
    var drop: f32;
    var sock: f32;
    var tissue: f32;
    var belly: f32;
    var back_4: f32;
    var bend_2: f32;
    var param_25: f32;
    var param_26: f32;
    var b_1: f32;
    var fold_4: f32;
    var lift_2: vec3<f32>;
    var span_1: f32;
    var u: vec3<f32>;
    var press_1: f32;
    var grip_1: f32;
    var q_1: vec4<f32>;
    var param_27: vec4<f32>;
    var param_28: vec3<f32>;
    var param_29: vec4<f32>;
    var param_30: vec3<f32>;
    var param_31: vec2<f32>;
    var objectNormal: vec3<f32>;
    var local_6: vec3<f32>;
    var n_4: vec3<f32>;
    var param_32: vec2<f32>;
    var param_33: f32;
    var param_34: f32;
    var param_35: vec4<f32>;
    var param_36: vec3<f32>;
    var outward: vec3<f32>;
    var lift_3: f32;
    var m_2: mat3x3<f32>;
    var lengths: vec3<f32>;
    var lockWeight: f32;
    var raised: vec3<f32>;
    var local_7: vec3<f32>;
    var param_37: mat3x3<f32>;
    var transformedNormal: vec3<f32>;
    var param_38: mat3x3<f32>;
    var transformed: vec3<f32>;
    var param_39: vec2<f32>;
    var param_40: f32;
    var ring: vec3<f32>;
    var param_41: vec2<f32>;
    var param_42: f32;
    var param_43: f32;
    var centre: vec3<f32>;
    var param_44: vec4<f32>;
    var param_45: vec3<f32>;
    var param_46: vec4<f32>;
    var param_47: vec3<f32>;
    var p_2: vec4<f32>;
    var local_8: vec3<f32>;
    var pin_1: f32;
    var face: f32;
    var bend_4: f32;
    var flesh: vec3<f32>;
    var sock_1: vec3<f32>;
    var local_9: vec3<f32>;
    var local_10: f32;
    var phi_504_: bool;
    var phi_510_: bool;
    var phi_516_: bool;
    var phi_528_: bool;
    var phi_542_: bool;
    var phi_543_: bool;
    var phi_2610_: bool;
    var phi_2775_: bool;
    var phi_2781_: bool;
    var phi_3577_: bool;
    var phi_3583_: bool;
    var phi_3589_: bool;
    var phi_4437_: bool;
    var phi_4943_: bool;
    var phi_5069_: bool;
    var phi_5076_: bool;
    var phi_5204_: bool;
    var phi_5294_: bool;
    var phi_5373_: bool;
    var phi_5526_: bool;
    var phi_5527_: bool;
    var phi_5528_: bool;
    var phi_5553_: bool;
    var phi_5737_: bool;
    let _e919 = castDenimelbowTurnf1_((&param_2));
    let bendRate: f32 = param_2;
    let hinge: mat2x2<f32> = _e919;
    let contact: vec4<f32> = vec4<f32>(0f, 0f, 0f, 0f);
    let sweep: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    fitted = castDenimposition_1;
    clothSlope = vec3<f32>(0f, 0f, 0f);
    occlusion = 1f;
    let bareArm: bool = false;
    phi_504_ = false;
    if false {
        phi_504_ = (castDenimuv_1[1u] < 0.5f);
    }
    let _e926 = phi_504_;
    phi_510_ = _e926;
    if _e926 {
        phi_510_ = (castDenimanchor_1[3u] == 0f);
    }
    let _e931 = phi_510_;
    phi_516_ = _e931;
    if _e931 {
        phi_516_ = (castDenimanchor_1[1u] != 0f);
    }
    let _e936 = phi_516_;
    phi_528_ = _e936;
    if _e936 {
        phi_528_ = ((abs(castDenimanchor_1[0u]) + abs(castDenimanchor_1[2u])) > 0.02f);
    }
    let hood: bool = phi_528_;
    waistband = 1f;
    fastened = 0f;
    overcoat = 0f;
    looseTop = 0f;
    phi_543_ = false;
    if !(false) {
        let _e948 = bareArm;
        phi_542_ = _e948;
        if _e948 {
            phi_542_ = (castDenimanchor_1[3u] == 0f);
        }
        phi_543_ = phi_542_;
    }
    let _e955 = phi_543_;
    if _e955 {
        size = select(-0.32f, -1f, bareArm);
        let _e958 = castDenimelbowStation();
        t_2 = _e958;
        upper = smoothstep(-0.292f, -0.165f, t_2);
        lower = (1f - smoothstep(0.093f, 0.224f, t_2));
        biceps = (1f - smoothstep(-0.134f, 0.007f, t_2));
        forearm = smoothstep(-0.026f, 0.069f, t_2);
        growth = (((size * upper) * lower) * ((0.37f + (0.63f * biceps)) + (0.36f * forearm)));
        radial = mix(vec2<f32>(0f, 1f), vec2<f32>(0.589145f, 0.808028f), vec2(smoothstep(-0.06f, 0.06f, t_2)));
        depth = dot((castDenimposition_1.yz + vec2<f32>(0.305f, 0f)), radial);
        fitted[0u] = (fitted[0u] + (castDenimposition_1[0u] * growth));
        let _e1005 = (fitted.yz + ((radial * depth) * growth));
        fitted = vec3<f32>(fitted.x, _e1005.x, _e1005.y);
        let _e1011 = bareArm;
        if _e1011 {
            let _e1020 = (fitted.xz * (0.69f + (0.31f * smoothstep(0.097f, 0.139f, -(castDenimposition_1[1u])))));
            fitted = vec3<f32>(_e1020.x, fitted.y, _e1020.y);
        }
    } else {
        let _e1026 = bareArm;
        if (false && !(_e1026)) {
            let cut_1: f32 = ((0f - (floor((0f / 2f)) * 2f)) - 0.46f);
            let hem: f32 = smoothstep(0.204f, 0.507f, -(castDenimposition_1[1u]));
            let waist: f32 = smoothstep(0.057f, 0.277f, -(castDenimposition_1[1u]));
            let side_3: f32 = (castDenimposition_1[0u] * 5f);
            let flare: f32 = (waist * (0.236f - (0.116f * hem)));
            fitted[0u] = (fitted[0u] * (1f + (cut_1 * flare)));
            fitted[2u] = (fitted[2u] * (1f + ((cut_1 * waist) * (0.255f - (0.145f * hem)))));
            let tuck: f32 = max(0f, -(cut_1));
            fitted[1u] = (fitted[1u] + ((tuck * hem) * (0.072f + (0.059f * smoothstep(-0.07f, 0.095f, castDenimposition_1[2u])))));
            fitted[0u] = (fitted[0u] * (1f - (((tuck * 0.116f) * waist) * (1f - hem))));
            if false {
                const _e1098 = vec4(64f);
                m_1 = ((vec4<f32>(0f, 0f, 0f, 0f) - (floor((vec4<f32>(0f, 0f, 0f, 0f) / _e1098)) * _e1098)) - vec4<f32>(32f, 18f, 16f, 32f));
                r = vec2<f32>(0.197f, 0.12f);
                axis = clamp(((vec2(castDenimposition_1[1u]) + vec2<f32>(0.241f, 0.094f)) / r), vec2(-1f), vec2(1f));
                lobe = (vec2(1f) - (axis * axis));
                weight = (lobe * lobe);
                slope_1 = (((axis * -4f) * lobe) / r);
                flank = ((0.01f * m_1[0u]) * castDenimposition_1[0u]);
                rise = ((m_1.yz * 0.001f) * smoothstep(-0.032f, 0.117f, castDenimposition_1[2u]));
                fitted[0u] = (fitted[0u] + (flank * weight[0u]));
                fitted[2u] = (fitted[2u] + dot(rise, weight));
                clothSlope[1u] = (clothSlope[1u] - (((flank * slope_1[0u]) * castDenimnormal_1[0u]) + (dot(rise, slope_1) * castDenimnormal_1[2u])));
                arch = clamp(((abs(castDenimposition_1[0u]) - 0.079f) / 0.109f), 0f, 1f);
                pitch = ((0.001f * m_1[3u]) * smoothstep(-0.15f, -0.015f, castDenimposition_1[1u]));
                fitted[1u] = (fitted[1u] + (((pitch * arch) * arch) * (3f - (2f * arch))));
                clothSlope[0u] = (clothSlope[0u] - (((((55f * pitch) * arch) * (1f - arch)) * sign(castDenimposition_1[0u])) * castDenimnormal_1[1u]));
            }
            if (castDenimposition_1[1u] > -0.214f) {
                let x_1: f32 = abs(castDenimposition_1[0u]);
                let _e1228 = floor((0f / select(512f, 16f, (castDenimposition_1[0u] < 0f))));
                let lift: f32 = (((1.25f * (_e1228 - (floor((_e1228 / 32f)) * 32f))) / 31f) - 0.25f);
                y = castDenimposition_1[1u];
                let span: f32 = (smoothstep(0.042f, 0.173f, x_1) * smoothstep(-0.214f, -0.057f, y));
                let press: f32 = (span * lift);
                let pit_1: f32 = (1f - smoothstep(-0.123f, 0.041f, y));
                let back: f32 = (1f - smoothstep(-0.113f, 0.025f, castDenimposition_1[2u]));
                let blade: f32 = (back * (1f - smoothstep(0.023f, 0.126f, abs(((y + 0.038f) - (0.32f * x_1))))));
                fitted[1u] = (fitted[1u] + (press * (0.044f + (0.006f * pit_1))));
                fitted[0u] = (fitted[0u] + ((sign(castDenimposition_1[0u]) * press) * (((0.011f * blade) - 0.009f) - (0.011f * pit_1))));
                fitted[2u] = (fitted[2u] + (press * ((0.039f - (0.012f * pit_1)) - (0.017f * blade))));
                let s: f32 = clamp(((x_1 - 0.042f) / 0.131f), 0f, 1f);
                clothSlope[0u] = (clothSlope[0u] - ((sign(castDenimposition_1[0u]) * ((((45.8015f * s) * (1f - s)) * lift) * smoothstep(-0.214f, -0.057f, y))) * (((0.044f + (0.006f * pit_1)) * castDenimnormal_1[1u]) + (((0.039f - (0.012f * pit_1)) - (0.017f * blade)) * castDenimnormal_1[2u]))));
                let front: f32 = smoothstep(0.009f, 0.109f, castDenimposition_1[2u]);
                let ridge: f32 = clamp(((x_1 - 0.032f) / 0.12f), 0f, 1f);
                let arch_1: f32 = ((4f * ridge) * (1f - ridge));
                let trap: f32 = ((lift * smoothstep(-0.046f, 0.092f, y)) * (0.35f + (0.65f * back)));
                fitted[1u] = (fitted[1u] + ((0.017f * trap) * arch_1));
                clothSlope[0u] = (clothSlope[0u] - ((((((sign(castDenimposition_1[0u]) * 0.567f) * trap) * (1f - (2f * ridge))) * castDenimnormal_1[1u]) * step(0.032f, x_1)) * step(x_1, 0.152f)));
                let _e1390 = y;
                let _e1393 = x_1;
                let _e1396 = hood;
                if (((false && (_e1390 > -0.043f)) && (_e1393 < 0.14f)) && !(_e1396)) {
                    const _e1399 = vec2(32f);
                    let neck: vec2<f32> = (((vec2<f32>(262144f, 8192f) - (floor((vec2<f32>(262144f, 8192f) / _e1399)) * _e1399)) - vec2(16f)) / vec2(15f));
                    let tee: f32 = 0f;
                    let bind: f32 = ((smoothstep(-0.043f, 0.061f, y) * (1f - smoothstep(0.077f, 0.14f, x_1))) * (0.76f + (0.24f * tee)));
                    let lateral: f32 = clamp((12f * castDenimposition_1[0u]), -1f, 1f);
                    let tilt: f32 = clamp(((0.73f * neck[0u]) + (1.54f * neck[1u])), -1f, 1f);
                    let shortSide: f32 = (tilt * lateral);
                    let crown: f32 = (1f - smoothstep(0.019f, 0.094f, abs(castDenimposition_1[2u])));
                    let nearSide: f32 = (max(0f, shortSide) + ((0.41f * lift) * crown));
                    let tug: f32 = ((0.003f * neck[0u]) + (0.009f * neck[1u]));
                    let pull_1: f32 = (lift * smoothstep(0f, 0.069f, x_1));
                    fitted[0u] = (fitted[0u] + (bind * ((tug * (0.42f + (0.58f * front))) + (lateral * ((0.003f + (0.003f * crown)) - (0.002f * pull_1))))));
                    fitted[1u] = (fitted[1u] + (bind * (((((0.003f * front) - 0.002f) + (0.002f * crown)) - (0.008f * shortSide)) + ((0.003f * pull_1) * front))));
                    fitted[2u] = (fitted[2u] + (bind * ((((-0.006f * front) + (0.003f * back)) - ((0.005f * neck[0u]) * lateral)) - (0.002f * pull_1))));
                    let line: f32 = ((((y - 0.019f) - (0.44f * x_1)) - (0.017f * shortSide)) - (0.016f * lift));
                    param_3 = (66f * line);
                    let _e1529 = castDenimtuckEdgef1_((&param_3));
                    let tuck_1: vec2<f32> = (_e1529 * (((0.0069f * bind) * nearSide) * front));
                    fitted[2u] = (fitted[2u] + tuck_1[0u]);
                    let _e1557 = (clothSlope.xy + (vec2<f32>((0.44f * sign(castDenimposition_1[0u])), -1f) * ((66f * tuck_1[1u]) * castDenimnormal_1[2u])));
                    clothSlope = vec3<f32>(_e1557.x, _e1557.y, clothSlope.z);
                    occlusion = (occlusion + (26f * tuck_1[0u]));
                }
                let crease: f32 = (((y + 0.148f) - (0.67f * x_1)) - (0.073f * press));
                param_4 = (crease * 39f);
                let _e1578 = castDenimtuckEdgef1_((&param_4));
                let tug_1: vec2<f32> = (_e1578 * (((0.004f + (0.016f * lift)) * front) * smoothstep(0.011f, 0.116f, x_1)));
                fitted[2u] = (fitted[2u] + tug_1[0u]);
                let _e1608 = (clothSlope.xy + (vec2<f32>((0.67f * sign(castDenimposition_1[0u])), -1f) * ((39f * tug_1[1u]) * castDenimnormal_1[2u])));
                clothSlope = vec3<f32>(_e1608.x, _e1608.y, clothSlope.z);
                occlusion = (occlusion + (22f * tug_1[0u]));
            }
            let lead: f32 = (castDenimstride_1[1u] - castDenimstride_1[3u]);
            let slip: f32 = ((hem * (0.58f + cut_1)) * lead);
            fitted[0u] = (fitted[0u] + (0.013f * slip));
            fitted[1u] = (fitted[1u] + ((0.016f * slip) * side_3));
            fitted[2u] = (fitted[2u] - ((0.009f * abs(slip)) * (1f - smoothstep(-0.09f, 0.05f, castDenimposition_1[2u]))));
            let _e1656 = hem;
            if (cut_1 < 0f) {
                local = (0.44f * cut_1);
            } else {
                local = cut_1;
            }
            let _e1662 = local;
            let _e1664 = side_3;
            let _e1666 = castDenimfabricAge();
            fitted[1u] = (fitted[1u] + (_e1656 * ((_e1662 * -0.098f) + ((_e1664 * 0.025f) * (_e1666 - 0.5f)))));
            if (castDenimanchor_1[3u] > 0f) {
                let n_1: vec3<f32> = normalize((castDenimposition_1 * vec3<f32>(1f, 0f, 1.42f)));
                let front_1: f32 = smoothstep(-0.07f, 0.11f, castDenimposition_1[2u]);
                let twist: f32 = clamp((0.42f * (castDenimyokeX_1[2u] - castDenimyokeZ_1[0u])), -0.59f, 0.59f);
                let across: f32 = smoothstep(-0.116f, 0.116f, castDenimposition_1[0u]);
                let load: f32 = mix(castDenimstride_1[1u], castDenimstride_1[3u], across);
                let rise_1: f32 = (load * ((1.37f * front_1) - 0.37f));
                let _e1705 = castDenimfabricAge();
                let wear_1: f32 = (_e1705 - 0.5f);
                const _e1707 = vec2(32f);
                let arms: vec2<f32> = ((vec2<f32>(0f, 0f) - (floor((vec2<f32>(0f, 0f) / _e1707)) * _e1707)) / vec2(31f));
                let pull_2: f32 = mix(arms[0u], arms[1u], across);
                let pivot: f32 = (arms[1u] - arms[0u]);
                let up_1: f32 = -(castDenimposition_1[1u]);
                let flank_1: f32 = smoothstep(0.061f, 0.165f, abs(castDenimposition_1[0u]));
                let back_1: f32 = (1f - smoothstep(-0.12f, -0.009f, castDenimposition_1[2u]));
                let light: f32 = 0f;
                let knit: f32 = 0f;
                let closed: bool = true;
                let _e1736 = closed;
                if _e1736 {
                    local_1 = step(-0.139f, cut_1);
                } else {
                    local_1 = 0f;
                }
                let untucked: f32 = local_1;
                let trail: f32 = (((16777216f - (floor((16777216f / 64f)) * 64f)) - 32f) / 31f);
                let high_1: f32 = clamp(((pull_2 + (0.53f * load)) + ((0.33f * side_3) * twist)), -0.2f, 1f);
                let tight: f32 = (smoothstep(0.063f, 0.22f, up_1) * (1f - smoothstep(0.24f, 0.408f, up_1)));
                let pinch: f32 = (flank_1 * tight);
                let beltPoint: vec4<f32> = vec4<f32>((0.152f * n_1[0u]), -0.417f, (0.123f * n_1[2u]), 1f);
                let warp: vec3<f32> = (vec3<f32>((0.16f * n_1[0u]), ((0.054f * pull_2) - 0.071f), ((0.129f * n_1[2u]) + (0.036f * pull_2))) - vec3<f32>(dot(castDenimyokeX_1, beltPoint), dot(castDenimyokeY_1, beltPoint), dot(castDenimyokeZ_1, beltPoint)));
                let tension: f32 = smoothstep(0.081f, 0.177f, dot(warp, warp));
                let swing: f32 = (((0.53f * trail) + (0.34f * lead)) - (0.37f * twist));
                let snag: f32 = clamp((4.7f * wear_1), -1f, 1f);
                let corner: f32 = smoothstep(-0.047f, 0.145f, ((snag * castDenimposition_1[0u]) + (0.043f * front_1)));
                let _e1819 = untucked;
                let _e1821 = up_1;
                if ((_e1819 > 0f) && (_e1821 > 0.087f)) {
                    let tip: f32 = clamp(-(castDenimyokeZ_1[1u]), 0f, 1f);
                    let bias: f32 = clamp(((((0.41f * side_3) * lead) - ((0.28f * side_3) * trail)) + (0.34f * pull_2)), -1f, 1f);
                    let station_1: f32 = clamp((((up_1 - 0.292f) + (0.017f * bias)) * 5.35f), -1f, 1f);
                    let lobe_1: f32 = (1f - (station_1 * station_1));
                    let intake: f32 = ((0.065f + (0.041f * high_1)) + (0.023f * light));
                    let draw: vec2<f32> = vec2<f32>((-(castDenimposition_1[0u]) * intake), ((((0.012f + (0.01f * tip)) + (0.003f * light)) * back_1) - (0.009f * front_1)));
                    let _e1882 = (fitted.xz + ((draw * lobe_1) * lobe_1));
                    fitted = vec3<f32>(_e1882.x, fitted.y, _e1882.y);
                    clothSlope[1u] = (clothSlope[1u] - (((21.4f * station_1) * lobe_1) * dot(draw, castDenimnormal_1.xz)));
                    occlusion = (occlusion * (1f - (((0.147f * flank_1) * lobe_1) * lobe_1)));
                    looseTop = smoothstep(0.135f, 0.328f, up_1);
                    let take: f32 = (0.73f + (0.27f * light));
                    let grip: f32 = (smoothstep(0.174f, 0.505f, up_1) * take);
                    let roll: f32 = (smoothstep(0.371f, 0.511f, up_1) * take);
                    let caught_1: f32 = clamp(((((0.46f * corner) + (0.31f * pull_2)) + (0.32f * load)) + ((0.12f * side_3) * trail)), 0f, 1f);
                    let wave: f32 = ((((0.006f * side_3) * side_3) + (0.022f * corner)) + ((0.014f * trail) * side_3));
                    let catchUp: f32 = (((0.019f * tension) + (0.019f * pull_2)) + (0.033f * caught_1));
                    fitted[0u] = (fitted[0u] + (grip * ((0.009f * swing) - ((0.216f + (0.042f * knit)) * castDenimposition_1[0u]))));
                    fitted[1u] = (fitted[1u] + (grip * (((((((0.014f + (0.007f * light)) + (0.022f * cut_1)) + wave) + catchUp) + (0.026f * front_1)) + ((0.017f + (0.02f * tip)) * back_1)) + (0.018f * flank_1))));
                    fitted[2u] = (fitted[2u] - ((grip * ((0.033f * front_1) - (0.012f * back_1))) * (0.75f + (0.25f * light))));
                    let _e2025 = (fitted.xz - (castDenimposition_1.xz * (roll * (0.049f + (0.024f * knit)))));
                    fitted = vec3<f32>(_e2025.x, fitted.y, _e2025.y);
                    fitted[1u] = (fitted[1u] + (roll * ((((0.015f * back_1) - (0.018f * front_1)) + ((0.014f * side_3) * swing)) - ((0.014f * light) * flank_1))));
                    let line_1: f32 = ((up_1 - ((0.483f + (0.023f * light)) - (0.004f * knit))) - ((0.012f * side_3) * trail));
                    let facing: f32 = (1f - smoothstep(0.003f, 0.012f, abs(line_1)));
                    let stitch: f32 = (1f - smoothstep(0.002f, 0.008f, abs((line_1 + 0.012f))));
                    occlusion = (occlusion * (((1f - (roll * (0.31f + (0.13f * knit)))) + (0.18f * stitch)) - (0.22f * facing)));
                }
                let tilt_1: f32 = (((((0.41f * lead) - (0.69f * twist)) - (0.51f * pivot)) + (0.34f * wear_1)) - (0.24f * trail));
                let angle: f32 = (((0.12f + (0.41f * tilt_1)) + (0.31f * snag)) - (0.29f * pull_2));
                let bow: f32 = (side_3 * side_3);
                let upper_1: f32 = (((((castDenimposition_1[1u] + 0.215f) + (0.038f * wear_1)) - (0.085f * bow)) - (0.053f * rise_1)) + (tilt_1 * castDenimposition_1[0u]));
                let lower_1: f32 = ((((((castDenimposition_1[1u] + 0.357f) - (0.023f * wear_1)) - (0.039f * bow)) - (0.033f * rise_1)) - (((0.67f * angle) + (0.14f * trail)) * castDenimposition_1[0u])) - (0.047f * castDenimposition_1[2u]));
                let weight_1: f32 = (smoothstep(0.118f, 0.233f, up_1) * (1f - smoothstep(0.365f, 0.47f, up_1)));
                let slack_2: f32 = ((weight_1 * ((0.89f + (0.39f * cut_1)) + (0.27f * rise_1))) * (0.38f + (0.62f * front_1)));
                param_5 = (upper_1 * 39f);
                let _e2176 = castDenimtuckEdgef1_((&param_5));
                let a_1: vec2<f32> = ((_e2176 * slack_2) * ((0.014f + (0.004f * side_3)) + (0.003f * flank_1)));
                param_6 = (lower_1 * 45f);
                let _e2188 = castDenimtuckEdgef1_((&param_6));
                let b: vec2<f32> = ((_e2188 * slack_2) * ((0.013f - (0.004f * side_3)) + (0.004f * corner)));
                fitted = (fitted + (n_1 * (a_1[0u] + b[0u])));
                let dx: f32 = (((a_1[1u] * 39f) * (tilt_1 - (0.85f * side_3))) - ((b[1u] * 45f) * (((0.67f * angle) + (0.14f * trail)) + (0.39f * side_3))));
                let crease_1: vec3<f32> = vec3<f32>(-(dx), ((-(a_1[1u]) * 39f) - (b[1u] * 45f)), ((0.047f * b[1u]) * 45f));
                clothSlope = (clothSlope + ((crease_1 - (n_1 * dot(n_1, crease_1))) * dot(castDenimnormal_1, n_1)));
                occlusion = (occlusion + ((24f * a_1[0u]) + (31f * b[0u])));
                let _e2265 = untucked;
                let _e2267 = up_1;
                if ((_e2265 > 0f) && (_e2267 > 0.18f)) {
                    let turn: f32 = clamp(((((0.31f * trail) - (0.59f * twist)) - (0.67f * pivot)) + (0.34f * snag)), -1f, 1f);
                    let band: f32 = (((((castDenimposition_1[1u] + 0.419f) - (0.038f * corner)) - (0.033f * pull_2)) + (((0.45f * turn) + (0.15f * side_3)) * castDenimposition_1[0u])) + (0.068f * castDenimposition_1[2u]));
                    let tail: f32 = (smoothstep(0.18f, 0.367f, up_1) * (1f - smoothstep(0.406f, 0.5f, up_1)));
                    let bunch: f32 = (tail * ((0.6f + (0.33f * corner)) + (0.34f * high_1)));
                    param_7 = (56f * band);
                    let _e2320 = castDenimtuckEdgef1_((&param_7));
                    let fold: vec2<f32> = ((_e2320 * bunch) * ((0.006f + (0.007f * back_1)) + (0.005f * flank_1)));
                    fitted = (fitted + (n_1 * fold[0u]));
                    clothSlope = (clothSlope - (vec3<f32>(((0.45f * turn) + (0.3f * side_3)), 1f, 0.068f) * ((56f * fold[1u]) * dot(castDenimnormal_1, n_1))));
                    occlusion = (occlusion + ((36f * fold[0u]) - (0.15f * tail)));
                }
                let _e2360 = closed;
                let _e2361 = up_1;
                if (_e2360 && (_e2361 < 0.408f)) {
                    let slope_2: f32 = ((0.84f + (0.32f * pivot)) + ((0.19f * side_3) * swing));
                    let line_2: f32 = ((((castDenimposition_1[1u] + 0.249f) + (slope_2 * castDenimposition_1[2u])) - (0.078f * high_1)) - ((0.024f * side_3) * swing));
                    param_8 = (46f * line_2);
                    let _e2390 = castDenimtuckEdgef1_((&param_8));
                    let ridge_1: vec2<f32> = ((_e2390 * pinch) * ((0.024f - (0.008f * tension)) - (0.01f * pull_2)));
                    fitted[0u] = (fitted[0u] + ((sign(castDenimposition_1[0u]) * ridge_1[0u]) - ((pinch * (0.054f + (0.075f * high_1))) * castDenimposition_1[0u])));
                    let _e2434 = (clothSlope.yz - ((vec2<f32>(1f, slope_2) * (castDenimnormal_1[0u] * sign(castDenimposition_1[0u]))) * (46f * ridge_1[1u])));
                    clothSlope = vec3<f32>(clothSlope.x, _e2434.x, _e2434.y);
                    occlusion = (occlusion + (22f * ridge_1[0u]));
                    let strength: f32 = (smoothstep(0.036f, 0.145f, up_1) * (1f - smoothstep(0.183f, 0.321f, up_1)));
                    if (castDenimposition_1[2u] < -0.009f) {
                        let blade_1: f32 = (1f - smoothstep(0.01f, 0.099f, abs((abs(castDenimposition_1[0u]) - 0.082f))));
                        let hollow: f32 = (back_1 * ((0.024f * tight) + ((0.003f - (0.013f * blade_1)) * strength)));
                        let dart: f32 = (((((castDenimposition_1[1u] + 0.194f) + (0.063f * pull_2)) - (0.6f * abs(castDenimposition_1[0u]))) + ((0.042f * twist) * side_3)) - (0.032f * swing));
                        param_9 = (37f * dart);
                        let _e2492 = castDenimtuckEdgef1_((&param_9));
                        let draw_1: vec2<f32> = ((((_e2492 * strength) * (0.012f + (0.003f * light))) * (0.69f + (0.42f * pull_2))) * back_1);
                        let skew: f32 = clamp((((((0.31f * lead) - (0.39f * twist)) - (0.92f * pivot)) - (0.26f * trail)) + (0.39f * snag)), -0.93f, 0.93f);
                        let bias_1: f32 = (((castDenimposition_1[1u] + 0.261f) - (0.036f * rise_1)) + (skew * castDenimposition_1[0u]));
                        param_10 = (44f * bias_1);
                        let _e2533 = castDenimtuckEdgef1_((&param_10));
                        let ridge_2: vec2<f32> = (((_e2533 * tight) * back_1) * (0.009f + (0.009f * abs(skew))));
                        fitted[2u] = (fitted[2u] + ((hollow - draw_1[0u]) - ridge_2[0u]));
                        let _e2578 = (clothSlope.xy + (((vec2<f32>(((-0.6f * sign(castDenimposition_1[0u])) + (0.21f * twist)), 1f) * (37f * draw_1[1u])) + (vec2<f32>(skew, 1f) * (44f * ridge_2[1u]))) * castDenimnormal_1[2u]));
                        clothSlope = vec3<f32>(_e2578.x, _e2578.y, clothSlope.z);
                        occlusion = (occlusion + ((27f * draw_1[0u]) + (34f * ridge_2[0u])));
                    } else {
                        let _e2594 = castDenimposition_1[2u];
                        let _e2596 = up_1;
                        if ((_e2594 > 0.06f) && (_e2596 < 0.321f)) {
                            let chest: f32 = (smoothstep(0.06f, 0.133f, castDenimposition_1[2u]) * strength);
                            let c: f32 = (0.566f + (0.31f * pull_2));
                            let crosswise: f32 = ((((castDenimposition_1[1u] + 0.194f) - (c * abs(castDenimposition_1[0u]))) - (0.053f * pull_2)) + ((0.033f * side_3) * twist));
                            param_11 = (53f * crosswise);
                            let _e2626 = castDenimtuckEdgef1_((&param_11));
                            let drag: vec2<f32> = ((_e2626 * chest) * (0.022f - (0.009f * tension)));
                            fitted[2u] = (fitted[2u] + drag[0u]);
                            let _e2657 = (clothSlope.xy + ((vec2<f32>(((c * sign(castDenimposition_1[0u])) - (0.165f * twist)), -1f) * castDenimnormal_1[2u]) * (53f * drag[1u])));
                            clothSlope = vec3<f32>(_e2657.x, _e2657.y, clothSlope.z);
                            occlusion = (occlusion + (28f * drag[0u]));
                        }
                    }
                }
                phi_2610_ = false;
                if false {
                    phi_2610_ = (castDenimposition_1[2u] < -0.033f);
                }
                let _e2672 = phi_2610_;
                if _e2672 {
                    path = abs(castDenimposition_1[0u]);
                    back_2 = smoothstep(0.033f, 0.135f, -(castDenimposition_1[2u]));
                    let _e2685 = floor((0f / select(512f, 16f, (castDenimposition_1[0u] < 0f))));
                    blade_2 = ((_e2685 - (floor((_e2685 / 32f)) * 32f)) / 31f);
                    shoulder = ((back_2 * smoothstep(0.03f, 0.155f, -(castDenimposition_1[1u]))) * (1f - smoothstep(0.188f, 0.34f, -(castDenimposition_1[1u]))));
                    bias_2 = ((((castDenimposition_1[1u] + 0.203f) - (0.66f * path)) + ((0.041f * twist) * side_3)) + (0.026f * blade_2));
                    param_12 = (bias_2 * 36f);
                    let _e2719 = castDenimtuckEdgef1_((&param_12));
                    ridge_3 = _e2719;
                    shape = ((shoulder * (0.007f + (0.009f * blade_2))) * smoothstep(0.008f, 0.077f, path));
                    fitted[2u] = (fitted[2u] - (shape * ridge_3[0u]));
                    let _e2755 = (clothSlope.xy + ((vec2<f32>(((-0.66f * sign(castDenimposition_1[0u])) + (0.205f * twist)), 1f) * castDenimnormal_1[2u]) * ((36f * shape) * ridge_3[1u])));
                    clothSlope = vec3<f32>(_e2755.x, _e2755.y, clothSlope.z);
                    occlusion = (occlusion + ((16f * shape) * ridge_3[0u]));
                }
                fitted[1u] = (fitted[1u] + (((hem * ((0.068f + (0.036f * cut_1)) - (0.026f * untucked))) * front_1) * smoothstep(-0.18f, 0.89f, rise_1)));
                if false {
                    hand = sign(castDenimposition_1[0u]);
                    tail_1 = smoothstep(0.144f, 0.49f, -(castDenimposition_1[1u]));
                    coat = smoothstep(-0.064f, 0.19f, cut_1);
                    wind = clamp(((((0.46f * hand) * lead) + (0.52f * load)) - ((0.58f * hand) * twist)), -1f, 1f);
                    let _e2809 = (castDenimuv_1[0u] > 0.5f);
                    phi_2775_ = _e2809;
                    if _e2809 {
                        phi_2775_ = (castDenimuv_1[0u] < 0.75f);
                    }
                    let _e2814 = phi_2775_;
                    phi_2781_ = _e2814;
                    if _e2814 {
                        phi_2781_ = (castDenimuv_1[1u] > 0.5f);
                    }
                    let _e2819 = phi_2781_;
                    if _e2819 {
                        fitted[1u] = mix(fitted[1u], (castDenimposition_1[1u] + (0.067f * tail_1)), tail_1);
                        fitted[0u] = (fitted[0u] * (1f - (0.19f * tail_1)));
                        fitted[2u] = (fitted[2u] - (0.02f * tail_1));
                        fastened = tail_1;
                    } else {
                        vent = ((smoothstep(0.362f, 0.475f, -(castDenimposition_1[1u])) * (1f - front_1)) * (1f - smoothstep(0.001f, 0.116f, abs(castDenimposition_1[0u]))));
                        edge = (front_1 * (1f - smoothstep(0.052f, 0.156f, abs(castDenimposition_1[0u]))));
                        loose = (tail_1 * edge);
                        overcoat = (smoothstep(0.182f, 0.355f, -(castDenimposition_1[1u])) * (0.35f + (0.65f * coat)));
                        hip = ((overcoat * smoothstep(0.092f, 0.177f, abs(castDenimposition_1[0u]))) * (1f - smoothstep(0.383f, 0.471f, -(castDenimposition_1[1u]))));
                        fitted[0u] = (fitted[0u] + ((hand * hip) * (0.005f + (0.013f * max(0f, load)))));
                        fitted[0u] = (fitted[0u] + ((((hand * 0.005f) * (1f - coat)) * tail_1) * smoothstep(0.124f, 0.191f, abs(castDenimposition_1[0u]))));
                        fitted[2u] = (fitted[2u] - ((overcoat * (1f - front_1)) * 0.004f));
                        bits = vec3<f32>(16777216f, 262144f, 8192f);
                        let _e2924 = bits;
                        motion = (((_e2924 - (floor((_e2924 / vec3<f32>(64f, 32f, 32f))) * vec3<f32>(64f, 32f, 32f))) - vec3<f32>(32f, 16f, 16f)) / vec3<f32>(31f, 15f, 15f));
                        back_3 = smoothstep(0.006f, 0.142f, -(castDenimposition_1[2u]));
                        free = (coat * smoothstep(0.231f, 0.475f, -(castDenimposition_1[1u])));
                        leaf = (coat * smoothstep(0.326f, 0.481f, -(castDenimposition_1[1u])));
                        split = mix(((smoothstep(-0.099f, 0.099f, castDenimposition_1[0u]) * 2f) - 1f), hand, vent);
                        leg_1 = mix(castDenimstride_1[1u], castDenimstride_1[3u], (0.5f + (0.5f * split)));
                        lag = (split * ((((0.71f * twist) + (0.24f * lead)) + (0.67f * motion[0u])) - (0.45f * motion[1u])));
                        flare_1 = (leaf * ((0.48f * motion[0u]) + (0.78f * motion[1u])));
                        lift_1 = clamp((leg_1 - 0.18f), -0.8f, 0.82f);
                        fitted[1u] = (fitted[1u] - ((tail_1 * coat) * ((0.119f + (0.021f * (1f - front_1))) - (0.024f * edge))));
                        fitted[1u] = (fitted[1u] + ((loose * (0.011f + (0.037f * wind))) + ((vent * coat) * (0.014f + (0.01f * lag)))));
                        fitted[0u] = (fitted[0u] + (hand * ((loose * (0.014f + (0.032f * wind))) + ((vent * coat) * (0.013f + (0.007f * wind))))));
                        fitted[0u] = (fitted[0u] + (tail_1 * (((0.058f * coat) * castDenimposition_1[0u]) + (0.006f * lead))));
                        fitted[2u] = (fitted[2u] + (loose * (0.029f - (0.022f * wind))));
                        fitted[0u] = (fitted[0u] + ((free * (((-0.173f * castDenimposition_1[0u]) + (0.011f * twist)) + (0.004f * lead))) + (0.026f * flare_1)));
                        fitted[2u] = (fitted[2u] - (free * (((0.004f * back_3) + (0.016f * front_1)) + 0.004f)));
                        fitted[2u] = (fitted[2u] + (leaf * (((((0.018f * lift_1) + (0.026f * lag)) - (0.041f * motion[2u])) * back_3) + ((0.027f * motion[1u]) * split))));
                        fitted[1u] = (fitted[1u] + (leaf * ((((((0.032f * lift_1) + (0.017f * lag)) - 0.014f) * back_3) + (0.022f * motion[2u])) + (0.009f * lag))));
                        flute = (((abs(castDenimposition_1[0u]) - 0.092f) + (0.214f * (castDenimposition_1[1u] + 0.48f))) + (0.034f * lag));
                        param_13 = (53f * flute);
                        let _e3152 = castDenimtuckEdgef1_((&param_13));
                        fold_1 = _e3152;
                        depth_1 = ((free * back_3) * (0.024f - (0.009f * clamp(lag, -1f, 1f))));
                        fitted[2u] = (fitted[2u] - (depth_1 * fold_1[0u]));
                        let _e3182 = (clothSlope.xy + ((vec2<f32>(hand, 0.214f) * castDenimnormal_1[2u]) * ((53f * depth_1) * fold_1[1u])));
                        clothSlope = vec3<f32>(_e3182.x, _e3182.y, clothSlope.z);
                        occlusion = (occlusion + ((18f * depth_1) * fold_1[0u]));
                        gather = ((((castDenimposition_1[1u] + 0.328f) + (0.54f * castDenimposition_1[2u])) - (0.038f * lag)) + (0.034f * lift_1));
                        param_14 = (41f * gather);
                        let _e3210 = castDenimtuckEdgef1_((&param_14));
                        sideRoll = _e3210;
                        seam = (tail_1 * smoothstep(0.098f, 0.185f, abs(castDenimposition_1[0u])));
                        fitted[0u] = (fitted[0u] + ((hand * seam) * ((0.015f * sideRoll[0u]) - 0.007f)));
                        let _e3242 = (clothSlope.yz - ((vec2<f32>(1f, 0.54f) * ((castDenimnormal_1[0u] * hand) * seam)) * (0.615f * sideRoll[1u])));
                        clothSlope = vec3<f32>(clothSlope.x, _e3242.x, _e3242.y);
                        occlusion = (occlusion + ((0.31f * seam) * sideRoll[0u]));
                        clothSlope[0u] = (clothSlope[0u] + (((castDenimnormal_1[2u] * hand) * loose) * (0.41f - (0.27f * wind))));
                        occlusion = (occlusion + ((loose * (0.12f - (0.1f * wind))) - ((0.23f * vent) * coat)));
                    }
                } else {
                    if (cut_1 < -0.139f) {
                        let _e3284 = castDenimposition_1[1u];
                        if false {
                            local_2 = 0.444f;
                        } else {
                            local_2 = select(0.431f, 0.389f, (knit > 0f));
                        }
                        let d_2: f32 = (-(_e3284) - local_2);
                        let seat: f32 = smoothstep(-0.158f, -0.011f, d_2);
                        let rim: f32 = smoothstep(-0.014f, 0.001f, d_2);
                        let roll_1: f32 = (1f - smoothstep(0.004f, 0.068f, abs((d_2 + 0.047f))));
                        let welt: f32 = (1f - smoothstep(0.002f, 0.012f, abs((d_2 - 0.009f))));
                        let axis_1: vec2<f32> = normalize((castDenimposition_1.xz * vec2<f32>(1f, 1.24f)));
                        let edge_1: f32 = smoothstep(0.054f, 0.084f, d_2);
                        band_1 = (axis_1 * (((((vec2<f32>(0.148f, 0.118f) + vec2((0.007f * rim))) + vec2((0.003f * welt))) + vec2((0.011f * knit))) + vec2(((0.016f + (0.003f * knit)) * roll_1))) - vec2((0.016f * edge_1))));
                        band_1[1u] = (band_1[1u] - (0.013f - (0.005f * knit)));
                        let creaseHeight: f32 = (smoothstep(-0.171f, -0.095f, d_2) * (1f - smoothstep(-0.09f, 0.005f, d_2)));
                        band_1[1u] = (band_1[1u] + ((0.021f * back_1) * creaseHeight));
                        band_1[0u] = (band_1[0u] - (((castDenimposition_1[0u] * 0.067f) * flank_1) * creaseHeight));
                        if (knit > 0f) {
                            let bias_3: f32 = (((d_2 + 0.061f) + (((0.137f + (0.089f * lead)) - (0.16f * twist)) * castDenimposition_1[0u])) + (0.021f * rise_1));
                            param_15 = (49f * bias_3);
                            let _e3387 = castDenimtuckEdgef1_((&param_15));
                            let gather_1: vec2<f32> = _e3387;
                            let rear: f32 = (1f - front_1);
                            let rib: f32 = (smoothstep(-0.093f, -0.006f, d_2) * (1f - smoothstep(0.005f, 0.065f, d_2)));
                            let ease: f32 = (1f - smoothstep(0.004f, 0.063f, d_2));
                            band_1 = (band_1 + (axis_1 * vec2<f32>(((-0.007f * rib) + (0.008f * gather_1[0u])), ((-(rear) * ((0.021f * ease) + (0.006f * rib))) + (0.012f * gather_1[0u])))));
                            band_1[1u] = (band_1[1u] + ((rear * 0.006f) * ease));
                            clothSlope[1u] = (clothSlope[1u] + ((gather_1[1u] * dot(castDenimnormal_1.xz, (axis_1 * vec2<f32>(0.392f, 0.588f)))) * seat));
                            occlusion = (occlusion + ((0.29f * gather_1[0u]) * seat));
                        }
                        let turn_1: f32 = smoothstep(0.028f, 0.073f, (d_2 + (0.008f * front_1)));
                        band_1 = (band_1 * (1f - (0.124f * turn_1)));
                        let _e3466 = mix(fitted.xz, band_1, vec2(seat));
                        fitted = vec3<f32>(_e3466.x, fitted.y, _e3466.y);
                        fitted[1u] = mix(fitted[1u], ((((-0.362f - (0.817f * d_2)) - (0.003f * side_3)) - (0.005f * front_1)) - (0.004f * knit)), seat);
                        occlusion = (occlusion * (((1f + (0.16f * roll_1)) - (0.39f * (1f - smoothstep(0.002f, 0.015f, abs((d_2 + 0.007f)))))) + (0.19f * welt)));
                        waistband = d_2;
                        fastened = seat;
                    }
                }
            }
            let _e3508 = (castDenimanchor_1[3u] == 0f);
            phi_3577_ = _e3508;
            if _e3508 {
                phi_3577_ = (castDenimanchor_1[2u] < 0f);
            }
            let _e3513 = phi_3577_;
            phi_3583_ = _e3513;
            if _e3513 {
                phi_3583_ = (castDenimanchor_1[0u] == 0f);
            }
            let _e3518 = phi_3583_;
            phi_3589_ = _e3518;
            if _e3518 {
                phi_3589_ = (castDenimanchor_1[1u] == 0f);
            }
            let _e3523 = phi_3589_;
            if _e3523 {
                side_4 = sign(castDenimposition_1[0u]);
                let _e3531 = floor((0f / select(512f, 16f, (side_4 < 0f))));
                pull_3 = (((1.25f * (_e3531 - (floor((_e3531 / 32f)) * 32f))) / 31f) - 0.25f);
                pitch_1 = 0f;
                pin = (-(castDenimanchor_1[2u]) / 0.036f);
                fitted = mix(fitted, (castDenimposition_1 + vec3<f32>(((-0.012f * side_4) * pull_3), (pitch_1 + (0.044f * pull_3)), (0.038f * pull_3))), vec3(pin));
                clothSlope = (clothSlope * (1f - pin));
            } else {
                if (castDenimanchor_1[3u] == 0f) {
                    if false {
                        local_3 = smoothstep(0.313f, 0.535f, (0f - (floor((0f / 2f)) * 2f)));
                    } else {
                        local_3 = (cut_1 + 1.22f);
                    }
                    let unfold: f32 = local_3;
                    let _e3575 = hood;
                    if _e3575 {
                        local_4 = vec3<f32>((0.59f * castDenimposition_1[0u]), (0.81f * (castDenimposition_1[1u] - 0.021f)), (0.61f * castDenimposition_1[2u]));
                    } else {
                        local_4 = castDenimanchor_1.xyz;
                    }
                    let stow: vec3<f32> = local_4;
                    fitted = (fitted + ((castDenimanchor_1.xyz * unfold) - stow));
                }
            }
        }
    }
    if false {
        cut_2 = ((0f - (floor((0f / 2f)) * 2f)) - 0.46f);
        reach = -(castDenimposition_1[1u]);
        let _e3606 = castDenimaxisA_1;
        let _e3607 = castDenimaxisB_1;
        let _e3608 = castDenimaxisC_1;
        let _e3609 = castDenimcenter_1;
        let _e3633 = castDenimaxisA_1;
        let _e3634 = castDenimaxisB_1;
        let _e3635 = castDenimaxisC_1;
        let _e3636 = castDenimcenter_1;
        let _e3660 = castDenimaxisA_1;
        let _e3661 = castDenimaxisB_1;
        let _e3662 = castDenimaxisC_1;
        let _e3663 = castDenimcenter_1;
        down_1 = -(normalize(vec3<f32>(mat4x4<f32>(vec4<f32>(_e3606.x, _e3606.y, _e3606.z, _e3606.w), vec4<f32>(_e3607.x, _e3607.y, _e3607.z, _e3607.w), vec4<f32>(_e3608.x, _e3608.y, _e3608.z, _e3608.w), vec4<f32>(_e3609.x, _e3609.y, _e3609.z, _e3609.w))[0].y, mat4x4<f32>(vec4<f32>(_e3633.x, _e3633.y, _e3633.z, _e3633.w), vec4<f32>(_e3634.x, _e3634.y, _e3634.z, _e3634.w), vec4<f32>(_e3635.x, _e3635.y, _e3635.z, _e3635.w), vec4<f32>(_e3636.x, _e3636.y, _e3636.z, _e3636.w))[1].y, mat4x4<f32>(vec4<f32>(_e3660.x, _e3660.y, _e3660.z, _e3660.w), vec4<f32>(_e3661.x, _e3661.y, _e3661.z, _e3661.w), vec4<f32>(_e3662.x, _e3662.y, _e3662.z, _e3662.w), vec4<f32>(_e3663.x, _e3663.y, _e3663.z, _e3663.w))[2].y)));
        bend_1 = 0.16605847f;
        if false {
            n_2 = normalize(castDenimposition_1.xz);
            low = dot(n_2, down_1.xz);
            edge_2 = smoothstep(0.018f, 0.137f, reach);
            ease_1 = (0.52f + cut_2);
            drift = clamp((1f + down_1[1u]), 0f, 1f);
            let _e3706 = castDenimyokeY_1[3u];
            param_16 = n_2;
            param_17 = down_1;
            param_18 = cut_2;
            param_19 = bend_1;
            param_20 = sign(_e3706);
            let _e3712 = castDenimjerseyPullvf2vf3f1f1f1_((&param_16), (&param_17), (&param_18), (&param_19), (&param_20));
            axial = _e3712;
            fitted[1u] = (fitted[1u] - (edge_2 * axial));
            hem_1 = smoothstep(0.046f, 0.143f, reach);
            lie = smoothstep(-0.34f, 0.91f, low);
            taper = smoothstep(0.154f, 0.224f, -(fitted[1u]));
            seat_1 = (((0.0027f + (0.0013f * drift)) + (0.0038f * taper)) - (0.0011f * ease_1));
            let _e3750 = (fitted.xz + ((n_2 * hem_1) * ((lie * (0.002f + (0.0028f * ease_1))) - seat_1)));
            fitted = vec3<f32>(_e3750.x, fitted.y, _e3750.y);
            bias_4 = (vec2<f32>((0.032f * sign(castDenimyokeY_1[3u])), 0.053f) + (down_1.xz * 0.014f));
            d_3 = ((((reach - 0.064f) - dot(bias_4, n_2)) + (0.023f * drift)) - (0.016f * cut_2));
            free_1 = (smoothstep(-0.017f, 0.043f, reach) * (1f - smoothstep(0.097f, 0.139f, reach)));
            param_21 = (d_3 * 56f);
            let _e3785 = castDenimtuckEdgef1_((&param_21));
            fold_2 = (((_e3785 * free_1) * ((0.004f + (0.004f * drift)) + (0.005f * bend_1))) * (0.61f + (0.39f * lie)));
            let _e3805 = (fitted.xz + (n_2 * fold_2[0u]));
            fitted = vec3<f32>(_e3805.x, fitted.y, _e3805.y);
            clothSlope[1u] = (clothSlope[1u] + ((56f * fold_2[1u]) + ((hem_1 * (1f - hem_1)) * ((0.19f * lie) - 0.32f))));
            let _e3841 = (clothSlope.xz + ((bias_4 - (n_2 * dot(n_2, bias_4))) * ((56f * fold_2[1u]) * 15f)));
            clothSlope = vec3<f32>(_e3841.x, clothSlope.y, _e3841.y);
            occlusion = (occlusion + (30f * fold_2[0u]));
            bulk = 0.68f;
            surface = (bulk * (((0.0494f + ((0.0046f * n_2[1u]) * n_2[1u])) + (0.0013f * max(0f, n_2[1u]))) - (0.002f * taper)));
            outer = smoothstep(0.041f, 0.048f, dot(castDenimposition_1.xz, n_2));
            let _e3889 = (fitted.xz + ((n_2 * (hem_1 * outer)) * max(0f, (surface - dot(fitted.xz, n_2)))));
            fitted = vec3<f32>(_e3889.x, fitted.y, _e3889.y);
        } else {
            radius = (smoothstep(0.05f, 0.19f, reach) * (1f - smoothstep(0.327f, 0.48f, reach)));
            fitted[0u] = (fitted[0u] * (1f + ((0.014f + (max(cut_2, 0f) * 0.175f)) * radius)));
            let _e3916 = (transpose(hinge) * down_1.yz);
            down_1 = vec3<f32>(down_1.x, _e3916.x, _e3916.y);
            let _e3922 = reach;
            if (true && (_e3922 > 0.323f)) {
                forward = vec2<f32>(0.589145f, 0.808028f);
                t_3 = dot((castDenimposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
                slack_3 = max(0f, (1f - ((119f * (t_3 + 0.145f)) * (t_3 + 0.145f))));
                hang_1 = (slack_3 * slack_3);
                fitted[0u] = (fitted[0u] + ((0.01f * hang_1) * down_1[0u]));
                let _e3960 = (fitted.yz + ((forward * (0.01f * hang_1)) * dot(down_1.yz, forward)));
                fitted = vec3<f32>(fitted.x, _e3960.x, _e3960.y);
            }
            let _e3966 = reach;
            let _e3968 = reach;
            if ((_e3966 > 0.14f) && (_e3968 < 0.478f)) {
                section = smoothstep(0.228f, 0.378f, reach);
                along = normalize(mix(vec2<f32>(-1f, 0f), vec2<f32>(-0.808f, 0.589f), vec2(section)));
                across_1 = vec2<f32>(along[1u], -(along[0u]));
                offset = (castDenimposition_1.yz + vec2<f32>(0.305f, 0f));
                radial_1 = normalize(vec2<f32>(castDenimposition_1[0u], (dot(across_1, offset) + ((0.009f * section) * (1f - section)))));
                inside = smoothstep(-0.84f, 0.76f, radial_1[1u]);
                hand_1 = (sign(castDenimyokeY_1[3u]) * radial_1[0u]);
                let _e4008 = down_1;
                let _e4010 = radial_1[0u];
                let _e4014 = (across_1 * radial_1[1u]);
                sag = dot(_e4008, vec3<f32>(_e4010, _e4014.x, _e4014.y));
                let _e4019 = castDenimelbowStation();
                station_2 = _e4019;
                compression = (smoothstep(0.14f, 0.237f, reach) * (1f - smoothstep(0.408f, 0.478f, reach)));
                if false {
                    local_5 = (1f - smoothstep(0.32f, 0.376f, reach));
                } else {
                    local_5 = 1f;
                }
                roll_2 = local_5;
                pinch_1 = ((bend_1 * inside) * (1f - smoothstep(0.008f, 0.048f, abs(station_2))));
                slack_4 = ((((compression * roll_2) * (0.35f + (0.91f * bend_1))) * (0.17f + (0.83f * smoothstep(-0.94f, 0.08f, radial_1[1u])))) * (1f - (0.44f * smoothstep(0.29f, 0.92f, radial_1[1u]))));
                valley = ((((station_2 + 0.072f) - (0.042f * hand_1)) - (0.016f * sag)) - (0.022f * bend_1));
                lip = ((((station_2 - 0.104f) + (0.05f * hand_1)) - (0.022f * sag)) + (0.026f * bend_1));
                fan = (((station_2 + (0.026f * hand_1)) + (0.011f * sag)) + 0.009f);
                param_22 = (valley * 51f);
                let _e4089 = castDenimtuckEdgef1_((&param_22));
                high_2 = (_e4089 * 0.014f);
                param_23 = (-(lip) * 49f);
                let _e4094 = castDenimtuckEdgef1_((&param_23));
                low_1 = (_e4094 * 0.016f);
                param_24 = (fan * 63f);
                let _e4098 = castDenimtuckEdgef1_((&param_24));
                dart_1 = ((_e4098 * 0.009f) * bend_1);
                fold_3 = (slack_4 * ((high_2[0u] + low_1[0u]) + dart_1[0u]));
                slope_3 = (slack_4 * (((51f * high_2[1u]) - (49f * low_1[1u])) + (63f * dart_1[1u])));
                let _e4126 = radial_1[0u];
                let _e4130 = (across_1 * radial_1[1u]);
                n_3 = vec3<f32>(_e4126, _e4130.x, _e4130.y);
                point = ((bend_1 * (1f - inside)) * (1f - smoothstep(0.008f, 0.066f, abs((station_2 - 0.005f)))));
                fitted = (fitted + (n_3 * (((fold_3 + (((0.009f * sag) * compression) * roll_2)) - (0.008f * pinch_1)) + (0.004f * point))));
                fitted[0u] = (fitted[0u] * (1f + ((0.029f * bend_1) * compression)));
                let _e4176 = (clothSlope.yz - (along * slope_3));
                clothSlope = vec3<f32>(clothSlope.x, _e4176.x, _e4176.y);
                let _e4183 = radial_1[1u];
                let _e4188 = (across_1 * -(radial_1[0u]));
                clothSlope = (clothSlope + (vec3<f32>(_e4183, _e4188.x, _e4188.y) * ((((0.45f * sign(castDenimyokeY_1[3u])) * radial_1[1u]) * slack_4) * (((51f * high_2[1u]) + (49f * low_1[1u])) - (24f * dart_1[1u])))));
                occlusion = (occlusion + clamp(((37f * fold_3) - (0.56f * pinch_1)), -0.65f, 0.37f));
            }
            if false {
                turn_2 = smoothstep(0.232f, 0.404f, reach);
                slide = (cut_2 - (bend_1 * min(cut_2, 0f)));
                let _e4238 = (fitted.yz + ((vec2<f32>(-0.092f, 0.061f) * slide) * turn_2));
                fitted = vec3<f32>(fitted.x, _e4238.x, _e4238.y);
            }
        }
    }
    let _e4246 = (castDenimstride_1[0u] > 1f);
    phi_4437_ = _e4246;
    if _e4246 {
        phi_4437_ = (castDenimstride_1[2u] != 0f);
    }
    let _e4251 = phi_4437_;
    if _e4251 {
        h = castDenimposition_1[1u];
        fit = ((castDenimstride_1[0u] - 96f) / 256f);
        fitted = castDenimanchor_1.xyz;
        shortHem = (smoothstep(0.015f, 0.075f, h) * (1f - smoothstep(0.12f, 0.24f, h)));
        style = fract((castDenimstride_1[0u] * 0.381966f));
        side_5 = (step(0.5f, castDenimuv_1[0u]) - 0.5f);
        drop = (((0.102f * smoothstep(0.13f, 0.91f, style)) - 0.016f) + (0.011f * side_5));
        sock = (clamp(((fitted[1u] + 0.392f) / 0.123f), 0f, 1f) * (1f - smoothstep(-0.264f, -0.176f, fitted[1u])));
        tissue = (max(0f, -(fit)) * (1f - smoothstep(0.036f, 0.115f, h)));
        belly = ((0.5f - style) * (1f - smoothstep(0.014f, 0.121f, abs((fitted[1u] + 0.157f)))));
        let _e4325 = (fitted.xz * ((((1f + ((0.39f * fit) * shortHem)) - ((1.81f * drop) * sock)) + (0.51f * tissue)) + (0.12f * belly)));
        fitted = vec3<f32>(_e4325.x, fitted.y, _e4325.y);
        fitted[1u] = (fitted[1u] + ((((0.15f * fit) * shortHem) - (drop * sock)) - (0.016f * belly)));
        back_4 = (1f - smoothstep(-0.054f, 0.009f, castDenimanchor_1[2u]));
        bend_2 = ((castDenimstride_1[1u] / 255f) * (1f - smoothstep(0.009f, 0.105f, abs(fitted[1u]))));
        fitted[0u] = (fitted[0u] + ((side_5 * 0.016f) * bend_2));
        fitted[2u] = (fitted[2u] + (bend_2 * ((0.004f - (0.005f * back_4)) + (0.006f * smoothstep(0.052f, 0.08f, castDenimanchor_1[2u])))));
    } else {
        if (castDenimstride_1[0u] > 1f) {
            let h_1: f32 = castDenimposition_1[1u];
            let taper_1: f32 = ((castDenimstride_1[0u] - 96f) / 256f);
            let ankle: f32 = (1f - smoothstep(-0.34f, 0.14f, h_1));
            let calf: f32 = (smoothstep(-0.32f, -0.15f, h_1) * (1f - smoothstep(-0.15f, -0.052f, h_1)));
            let behind: f32 = (1f - smoothstep(-0.064f, 0.021f, castDenimposition_1[2u]));
            let flex: f32 = ((castDenimstride_1[1u] / 255f) * (1f - smoothstep(0f, 0.136f, abs(h_1))));
            let ease_2: f32 = (max(0f, -(taper_1)) * (1f - smoothstep(0.06f, 0.31f, h_1)));
            let cuff: f32 = (((h_1 + 0.339f) + (0.28f * castDenimposition_1[0u])) - (0.12f * castDenimposition_1[2u]));
            let stack: f32 = ((castDenimstride_1[1u] / 255f) * (1f - smoothstep(0.006f, 0.052f, abs(cuff))));
            let drop_1: f32 = (1f - smoothstep(-0.386f, -0.23f, h_1));
            let loose_1: f32 = smoothstep(-0.18f, 0.17f, taper_1);
            let knee: f32 = (1f - smoothstep(0.01f, 0.083f, abs(h_1)));
            let hollow_1: f32 = (1f - smoothstep(0.01f, 0.097f, abs((h_1 + 0.214f))));
            let _e4485 = (fitted.xz * ((((((1f + (taper_1 * ((0.67f * ankle) - (0.2f * calf)))) + (ease_2 * (0.42f + (0.42f * ankle)))) + (0.084f * stack)) - (drop_1 * (0.065f + (0.58f * max(0f, taper_1))))) - (0.061f * calf)) + ((0.078f * (loose_1 - 0.5f)) * hollow_1)));
            fitted = vec3<f32>(_e4485.x, fitted.y, _e4485.y);
            fitted[2u] = (fitted[2u] + (((((0.008f * calf) * behind) - (((0.012f * behind) * hollow_1) * loose_1)) + (((0.006f - (0.005f * flex)) * knee) * smoothstep(0.037f, 0.084f, castDenimposition_1[2u]))) - ((0.011f * behind) * drop_1)));
            fitted[1u] = (fitted[1u] + ((((0.007f * taper_1) * ankle) + ((0.012f * stack) * behind)) - (drop_1 * (0.013f + (0.009f * behind)))));
            fitted[0u] = (fitted[0u] + (((step(0.5f, castDenimuv_1[0u]) - 0.5f) * 0.012f) * flex));
            if (abs(h_1) < 0.18f) {
                let bend_3: f32 = (castDenimstride_1[1u] / 255f);
                let side_6: f32 = ((step(0.5f, castDenimuv_1[0u]) * 2f) - 1f);
                let high_3: f32 = (((h_1 - 0.051f) - (0.64f * castDenimposition_1[2u])) + (0.011f * side_6));
                let low_2: f32 = (((-(h_1) - 0.055f) - (0.43f * castDenimposition_1[2u])) - (0.009f * side_6));
                param_25 = (57f * high_3);
                let _e4583 = castDenimtuckEdgef1_((&param_25));
                let top: vec2<f32> = _e4583;
                param_26 = (62f * low_2);
                let _e4586 = castDenimtuckEdgef1_((&param_26));
                let bottom: vec2<f32> = _e4586;
                let flank_2: f32 = (1f - smoothstep(0.018f, 0.093f, castDenimposition_1[2u]));
                let gather_2: f32 = (((0.19f + (0.81f * bend_3)) * flank_2) * (1f - smoothstep(0.072f, 0.18f, abs(h_1))));
                let rise_2: f32 = ((0.014f * top[0u]) + (0.011f * bottom[0u]));
                let depth_2: f32 = (1f - smoothstep(-0.052f, 0.015f, castDenimposition_1[2u]));
                fitted[0u] = (fitted[0u] + (((gather_2 * rise_2) * castDenimposition_1[0u]) * 12f));
                let seam_1: f32 = (1f - smoothstep(0.009f, 0.099f, abs((h_1 + (0.018f * side_6)))));
                fitted[2u] = (fitted[2u] + (gather_2 * (((0.001f - (0.41f * rise_2)) * depth_2) - ((0.015f * seam_1) * (1f - depth_2)))));
                clothSlope[1u] = (clothSlope[1u] - (gather_2 * ((0.79f * top[1u]) - (0.68f * bottom[1u]))));
                clothSlope[2u] = (clothSlope[2u] + (gather_2 * ((0.51f * top[1u]) + (0.29f * bottom[1u]))));
                occlusion = (occlusion + (gather_2 * (((26f * rise_2) - (0.58f * depth_2)) - (0.19f * seam_1))));
            }
        }
    }
    let _e4687 = (castDenimstride_1[0u] > 1f);
    phi_4943_ = _e4687;
    if _e4687 {
        phi_4943_ = (castDenimposition_1[1u] > 0.231f);
    }
    let _e4692 = phi_4943_;
    if _e4692 {
        b_1 = (castDenimstride_1[1u] / 255f);
        fold_4 = (b_1 * (0.38f + (0.62f * b_1)));
        lift_2 = (vec3<f32>(castDenimyokeX_1[3u], castDenimyokeY_1[3u], castDenimyokeZ_1[3u]) + (vec3<f32>(castDenimyokeX_1[2u], castDenimyokeY_1[2u], castDenimyokeZ_1[2u]) * ((0.052f * fold_4) / (1f + (0.48f * fold_4)))));
        span_1 = length(lift_2);
        if (span_1 > 0.003f) {
            u = (lift_2 / vec3(span_1));
            press_1 = dot(u.xz, castDenimposition_1.xz);
            grip_1 = smoothstep(0.231f, 0.453f, (castDenimposition_1[1u] - (0.21f * max(press_1, 0f))));
            q_1 = normalize(vec4<f32>((grip_1 * u[2u]), 0f, (-(grip_1) * u[0u]), (2.03f + (grip_1 * (u[1u] - 1f)))));
            let _e4760 = fitted;
            param_27 = q_1;
            param_28 = (_e4760 - vec3<f32>(0f, 0.41f, 0f));
            let _e4763 = castDenimshoulderTurnvf4vf3_((&param_27), (&param_28));
            fitted = ((vec3<f32>(0f, 0.41f, 0f) + _e4763) + (u * ((0.47f * grip_1) * max(press_1, 0f))));
            fitted[1u] = (fitted[1u] - (0.68f * max(0f, (fitted[1u] - 0.464f))));
            param_29 = q_1;
            param_30 = castDenimnormal_1;
            let _e4784 = castDenimshoulderTurnvf4vf3_((&param_29), (&param_30));
            clothSlope = (_e4784 - castDenimnormal_1);
        }
    }
    castDenimvMapUv = castDenimuv_1;
    let _e4790 = (castDenimstride_1[0u] > 1f);
    phi_5069_ = _e4790;
    if _e4790 {
        phi_5069_ = (castDenimstride_1[0u] < 96f);
    }
    let _e4795 = phi_5069_;
    phi_5076_ = _e4795;
    if _e4795 {
        phi_5076_ = (castDenimvMapUv[0u] < 0.5f);
    }
    let _e4800 = phi_5076_;
    if _e4800 {
        castDenimvMapUv[0u] = (castDenimvMapUv[0u] + 0.5f);
        castDenimvMapUv[1u] = (castDenimvMapUv[1u] + ((0.091f * smoothstep(0f, 0.083f, castDenimposition_1[2u])) * (1f - smoothstep(0.12f, 0.27f, abs(castDenimposition_1[1u])))));
    }
    param_31 = castDenimvMapUv;
    let _e4820 = castDenimyardagevf2_((&param_31));
    castDenimvMapUv = _e4820;
    castDenimvColor = (castDenimcolor_1 * castDeniminstanceColor_1);
    if (castDenimanchor_1[3u] < 0f) {
        castDenimvColor = (castDenimvColor * (1f + ((0.46f * castDenimanchor_1[3u]) * smoothstep(0.14f, 0.92f, (-(sign(castDenimyokeY_1[3u])) * normalize(castDenimposition_1.xz).x)))));
    }
    objectNormal = castDenimnormal_1;
    if false {
        objectNormal = normalize((objectNormal + clothSlope));
    }
    if (bendRate != 0f) {
        let lever: vec2<f32> = vec2<f32>(castDenimposition_1[2u], (-(castDenimposition_1[1u]) - 0.305f));
        let gradient: vec2<f32> = (vec2<f32>(-0.950796f, 0.309816f) * bendRate);
        let area: f32 = max(0.18f, (1f + dot(lever, gradient)));
        let _e4875 = (objectNormal.yz - (gradient * (dot(lever, objectNormal.yz) / area)));
        objectNormal = vec3<f32>(objectNormal.x, _e4875.x, _e4875.y);
    }
    let _e4884 = (hinge * objectNormal.yz);
    objectNormal = vec3<f32>(objectNormal.x, _e4884.x, _e4884.y);
    if (castDenimstride_1[0u] < -1f) {
        objectNormal = normalize((objectNormal + (clothSlope * objectNormal[1u])));
    }
    if (castDenimstride_1[0u] > 1f) {
        let _e4905 = (castDenimstride_1[2u] != 0f);
        phi_5204_ = _e4905;
        if _e4905 {
            phi_5204_ = (castDenimposition_1[1u] < 0.206f);
        }
        let _e4910 = phi_5204_;
        if _e4910 {
            local_6 = castDenimbloodCoord_1;
        } else {
            local_6 = normalize((objectNormal + clothSlope));
        }
        objectNormal = local_6;
    }
    if (castDenimanchor_1[3u] < 0f) {
        let _e4920 = castDenimsleeveStation();
        let station_3: vec2<f32> = _e4920;
        let side_7: f32 = sign(castDenimyokeY_1[3u]);
        let up_2: f32 = (side_7 * station_3[0u]);
        let cap: vec3<f32> = vec3<f32>((station_3[0u] * (1f + (0.68f * min(up_2, 0f)))), (-0.52f - (0.47f * max(0f, -(up_2)))), (0.91f * station_3[1u]));
        n_4 = mix(objectNormal, normalize(cap), vec3(smoothstep(0.07f, 0.91f, -(castDenimanchor_1[3u]))));
        let _e4953 = station_3;
        let _e4955 = castDenimanchor_1[3u];
        param_32 = station_3;
        param_33 = side_7;
        param_34 = (1f + _e4955);
        let _e4959 = castDenimsleeveFoldvf2f1f1_((&param_32), (&param_33), (&param_34));
        let _e4965 = (n_4.xz + (_e4953 * (76f * _e4959.y)));
        n_4 = vec3<f32>(_e4965.x, n_4.y, _e4965.y);
        let _e4971 = castDenimshoulderBlend();
        let _e4972 = n_4;
        param_35 = _e4971;
        param_36 = normalize(_e4972);
        let _e4974 = castDenimshoulderTurnvf4vf3_((&param_35), (&param_36));
        objectNormal = _e4974;
    }
    let _e4977 = (castDenimanchor_1[3u] > 0f);
    phi_5294_ = _e4977;
    if _e4977 {
        phi_5294_ = (castDenimanchor_1[3u] <= 1f);
    }
    let _e4982 = phi_5294_;
    if _e4982 {
        if (contact[3u] > 0.002f) {
            outward = normalize((castDenimposition_1 * vec3<f32>(1f, 0f, 1.42f)));
            lift_3 = (0.82f * smoothstep(0.002f, 0.039f, contact[3u]));
            objectNormal = normalize((objectNormal + ((contact.xyz - outward) * (lift_3 * dot(objectNormal, outward)))));
        }
        let _e5007 = castDenimyokeX_1.xyz;
        let _e5009 = castDenimyokeY_1.xyz;
        let _e5011 = castDenimyokeZ_1.xyz;
        m_2 = transpose(mat3x3<f32>(vec3<f32>(_e5007.x, _e5007.y, _e5007.z), vec3<f32>(_e5009.x, _e5009.y, _e5009.z), vec3<f32>(_e5011.x, _e5011.y, _e5011.z)));
        let _e5027 = m_2[0];
        let _e5029 = m_2[0];
        let _e5032 = m_2[1];
        let _e5034 = m_2[1];
        let _e5037 = m_2[2];
        let _e5039 = m_2[2];
        lengths = vec3<f32>(dot(_e5027, _e5029), dot(_e5032, _e5034), dot(_e5037, _e5039));
        lockWeight = castDenimanchor_1[3u];
        let _e5046 = (castDenimstride_1[0u] > 1f);
        phi_5373_ = _e5046;
        if _e5046 {
            phi_5373_ = (castDenimstride_1[2u] != 0f);
        }
        let _e5051 = phi_5373_;
        if _e5051 {
            lockWeight = (1f - smoothstep(0f, (0.139f - (0.66f * castDenimanchor_1[2u])), abs(fitted[1u])));
        }
        if (castDenimstride_1[0u] > 1f) {
            param_37 = m_2;
            let _e5065 = castDenimclothCofactormf33_((&param_37));
            local_7 = (_e5065 * objectNormal);
        } else {
            local_7 = (m_2 * (objectNormal / lengths));
        }
        raised = local_7;
        objectNormal = normalize(mix(objectNormal, normalize(raised), vec3(lockWeight)));
    }
    let _e5081 = castDenimaxisA_1;
    let _e5082 = castDenimaxisB_1;
    let _e5083 = castDenimaxisC_1;
    let _e5084 = castDenimcenter_1;
    let _e5105 = mat4x4<f32>(vec4<f32>(_e5081.x, _e5081.y, _e5081.z, _e5081.w), vec4<f32>(_e5082.x, _e5082.y, _e5082.z, _e5082.w), vec4<f32>(_e5083.x, _e5083.y, _e5083.z, _e5083.w), vec4<f32>(_e5084.x, _e5084.y, _e5084.z, _e5084.w));
    let axis_2: mat3x3<f32> = mat3x3<f32>(_e5105[0].xyz, _e5105[1].xyz, _e5105[2].xyz);
    let _e5113 = axis_2;
    let _e5114 = objectNormal;
    let _e5116 = axis_2[0];
    let _e5118 = axis_2[0];
    let _e5121 = axis_2[1];
    let _e5123 = axis_2[1];
    let _e5126 = axis_2[2];
    let _e5128 = axis_2[2];
    transformedNormal = (_e5113 * (_e5114 / vec3<f32>(dot(_e5116, _e5118), dot(_e5121, _e5123), dot(_e5126, _e5128))));
    if (castDenimstride_1[0u] > 1f) {
        let _e5136 = castDenimaxisA_1;
        let _e5137 = castDenimaxisB_1;
        let _e5138 = castDenimaxisC_1;
        let _e5139 = castDenimcenter_1;
        let _e5160 = mat4x4<f32>(vec4<f32>(_e5136.x, _e5136.y, _e5136.z, _e5136.w), vec4<f32>(_e5137.x, _e5137.y, _e5137.z, _e5137.w), vec4<f32>(_e5138.x, _e5138.y, _e5138.z, _e5138.w), vec4<f32>(_e5139.x, _e5139.y, _e5139.z, _e5139.w));
        param_38 = mat3x3<f32>(_e5160[0].xyz, _e5160[1].xyz, _e5160[2].xyz);
        let _e5168 = castDenimclothCofactormf33_((&param_38));
        transformedNormal = (_e5168 * objectNormal);
    }
    transformed = castDenimposition_1;
    if false {
        transformed = fitted;
    }
    let _e5175 = (castDenimanchor_1[3u] == 0f);
    phi_5528_ = _e5175;
    if _e5175 {
        phi_5527_ = false;
        if !(false) {
            phi_5526_ = false;
            if false {
                phi_5526_ = (abs(castDenimyokeY_1[3u]) > 65535f);
            }
            phi_5527_ = phi_5526_;
        }
        phi_5528_ = phi_5527_;
    }
    let _e5186 = phi_5528_;
    if _e5186 {
        transformed = (transformed + castDenimanchor_1.xyz);
    }
    let _e5196 = ((hinge * (transformed.yz + vec2<f32>(0.305f, 0f))) - vec2<f32>(0.305f, 0f));
    transformed = vec3<f32>(transformed.x, _e5196.x, _e5196.y);
    let _e5205 = (abs(castDenimstride_1[0u]) > 1f);
    phi_5553_ = _e5205;
    if !(_e5205) {
        let _e5207 = bareArm;
        phi_5553_ = (false && !(_e5207));
    }
    let _e5211 = phi_5553_;
    if _e5211 {
        transformed = fitted;
    }
    if (castDenimanchor_1[3u] < 0f) {
        let root: f32 = -(castDenimanchor_1[3u]);
        let tip_1: f32 = (1f - root);
        let side_8: f32 = sign(castDenimyokeY_1[3u]);
        let _e5224 = castDenimsleeveStation();
        let d_4: vec2<f32> = _e5224;
        let _e5230 = floor((vec3(abs(castDenimyokeY_1[3u])) / vec3<f32>(1f, 256f, 65536f)));
        const _e5231 = vec3(256f);
        let size_1: vec3<f32> = ((_e5230 - (floor((_e5230 / _e5231)) * _e5231)) / vec3<f32>(144f, 112f, 144f));
        param_39 = d_4;
        param_40 = side_8;
        let _e5239 = castDenimarmholevf2f1_((&param_39), (&param_40));
        let p_1: vec3<f32> = _e5239;
        let cap_1: vec3<f32> = vec3<f32>(((side_8 * p_1[1u]) * size_1[1u]), ((0.157f - (side_8 * p_1[0u])) * size_1[0u]), (p_1[2u] * size_1[2u]));
        let head: f32 = (side_8 * d_4[0u]);
        let crown_1: f32 = smoothstep(-0.71f, 0.85f, head);
        let ease_3: f32 = (root * tip_1);
        ring = mix(vec3<f32>(fitted[0u], 0f, fitted[2u]), cap_1, vec3(root));
        ring = (ring + (vec3<f32>(d_4[0u], -0.72f, d_4[1u]) * castDenimanchor_1[2u]));
        let pit_2: f32 = (1f - smoothstep(-0.82f, 0.21f, head));
        let _e5300 = (ring.xz * (1f - (ease_3 * (0.25f + (0.36f * pit_2)))));
        ring = vec3<f32>(_e5300.x, ring.y, _e5300.y);
        ring[1u] = (ring[1u] - (ease_3 * (0.006f + (0.029f * crown_1))));
        param_41 = d_4;
        param_42 = side_8;
        param_43 = tip_1;
        let _e5318 = castDenimsleeveFoldvf2f1f1_((&param_41), (&param_42), (&param_43));
        ring[1u] = (ring[1u] + _e5318.x);
        centre = ((castDenimyokeY_1.xyz * (1f - (tip_1 * tip_1))) + (vec3<f32>(0f, (fitted[1u] - (0.192f * root)), 0f) * (tip_1 * tip_1)));
        let _e5342 = ease_3;
        let _e5344 = crown_1;
        param_44 = castDenimyokeX_1;
        param_45 = vec3<f32>(0f, (-(_e5342) * (0.062f + (0.032f * _e5344))), 0f);
        let _e5350 = castDenimshoulderTurnvf4vf3_((&param_44), (&param_45));
        centre = (centre + _e5350);
        let _e5353 = centre;
        let _e5354 = castDenimshoulderBlend();
        param_46 = _e5354;
        param_47 = ring;
        let _e5356 = castDenimshoulderTurnvf4vf3_((&param_46), (&param_47));
        transformed = (_e5353 + _e5356);
    }
    let _e5360 = (castDenimanchor_1[3u] > 0f);
    phi_5737_ = _e5360;
    if _e5360 {
        phi_5737_ = (castDenimanchor_1[3u] <= 1f);
    }
    let _e5365 = phi_5737_;
    if _e5365 {
        if (castDenimstride_1[0u] > 1f) {
            local_8 = fitted;
        } else {
            local_8 = ((castDenimanchor_1.xyz + (fitted - castDenimposition_1)) + (contact.xyz * contact[3u]));
        }
        let _e5382 = local_8;
        p_2 = vec4<f32>(_e5382.x, _e5382.y, _e5382.z, 1f);
        pin_1 = castDenimanchor_1[3u];
        if (castDenimstride_1[0u] > 1f) {
            face = clamp(((castDenimposition_1[2u] - 0.01f) * 10.7f), -1f, 1f);
            bend_4 = (castDenimstride_1[1u] / 255f);
            p_2[1u] = (p_2[1u] * (1f + (bend_4 * ((-0.39f + (0.46f * face)) + (0.34f * max(0f, face))))));
            if (castDenimstride_1[2u] != 0f) {
                pin_1 = (1f - smoothstep(0f, (0.139f - (0.66f * castDenimanchor_1[2u])), abs(fitted[1u])));
            }
        }
        transformed = (mix(transformed, vec3<f32>(dot(castDenimyokeX_1, p_2), dot(castDenimyokeY_1, p_2), dot(castDenimyokeZ_1, p_2)), vec3(pin_1)) + sweep);
    }
    castDenimtransfer = castDenimbloodCoord_1;
    castDenimwashOut = vec3<f32>(0f, 0f, 0f);
    castDenimpiping = vec2<f32>(0f, 0f);
    if (castDenimstride_1[0u] > 1f) {
        castDenimtransfer = vec3<f32>(0f, 0f, 0f);
        castDenimvColor = ((castDeniminstanceColor_1 * castDenimcolor_1[0u]) * occlusion);
        if (castDenimstride_1[2u] != 0f) {
            let skin: f32 = abs(castDenimstride_1[2u]);
            flesh = (mix(vec3<f32>(0.86f, 0.625f, 0.519f), vec3<f32>(0.94f, 0.86f, 0.807f), vec3(smoothstep(0.275f, 0.452f, skin))) * skin);
            let style_1: f32 = fract((castDenimstride_1[0u] * 0.381966f));
            if (castDenimstride_1[2u] < 0f) {
                local_9 = vec3<f32>(0.045f, 0.054f, 0.078f);
            } else {
                local_9 = mix(vec3<f32>(0.166f, 0.143f, 0.125f), vec3<f32>(0.53f, 0.508f, 0.452f), vec3(smoothstep(0.25f, 0.69f, style_1)));
            }
            sock_1 = local_9;
            let band_2: f32 = (1f - smoothstep(0.003f, 0.006f, abs((castDenimanchor_1[1u] + 0.288f))));
            sock_1 = (sock_1 * (1f + (band_2 * select(-0.53f, 0.89f, (style_1 < 0.4f)))));
            let abrasion: f32 = (smoothstep(0.049f, 0.078f, castDenimanchor_1[2u]) * (1f - smoothstep(0.006f, 0.04f, abs(castDenimanchor_1[1u]))));
            flesh = (flesh * mix(vec3<f32>(1f, 1f, 1f), vec3<f32>(0.96f, 0.74f, 0.68f), vec3(abrasion)));
            let bare: f32 = min(1f, castDenimcolor_1[2u]);
            let yarn: vec3<f32> = mix(flesh, sock_1, vec3(max(0f, (castDenimcolor_1[2u] - 1f))));
            castDenimvColor = (mix(castDeniminstanceColor_1, yarn, vec3(bare)) * castDenimcolor_1[1u]);
            let foot: f32 = step(0.5f, castDenimuv_1[0u]);
            let turn_3: f32 = (fract((castDenimuv_1[0u] * 2f)) - 0.5f);
            let drift_1: f32 = fract(((0.073f * castDenimstride_1[0u]) + (0.39f * foot)));
            let _e5560 = vec2<f32>((((0.25f + (0.5f * foot)) + (turn_3 * 0.277f)) + (0.065f * (drift_1 - 0.5f))), clamp((((0.579f + (0.784f * castDenimanchor_1[1u])) + (0.162f * (drift_1 - 0.5f))) + (0.041f * turn_3)), 0.195f, 0.647f));
            castDenimtransfer = vec3<f32>(_e5560.x, _e5560.y, castDenimtransfer.z);
            let _e5572 = -(vec2<f32>(bare, max(0f, (castDenimcolor_1[2u] - 1f))));
            castDenimwashOut = vec3<f32>(_e5572.x, _e5572.y, castDenimwashOut.z);
        }
        let leg_2: f32 = step(0.5f, castDenimuv_1[0u]);
        let wash: f32 = fract((0.381966f * castDenimstride_1[0u]));
        let scuff: f32 = fract(((0.61f * leg_2) + wash));
        if (castDenimstride_1[2u] == 0f) {
            local_10 = 1f;
        } else {
            local_10 = (1f - min(1f, castDenimcolor_1[2u]));
        }
        let raw: f32 = local_10;
        let y_1: f32 = castDenimposition_1[1u];
        let front_2: f32 = smoothstep(0.012f, 0.094f, castDenimposition_1[2u]);
        let lap_1: f32 = (1f - smoothstep(0.035f, 0.164f, abs(((y_1 - 0.223f) - (0.22f * castDenimposition_1[0u])))));
        let knee_1: f32 = (1f - smoothstep(0.015f, 0.092f, abs(((y_1 - 0.023f) + (0.32f * castDenimposition_1[0u])))));
        let mud: f32 = smoothstep(0.129f, 0.39f, (-(y_1) + (0.041f * leg_2)));
        let fade: f32 = (((raw * front_2) * ((0.31f * lap_1) + ((0.339f * knee_1) * scuff))) * (0.25f + wash));
        castDenimvColor = (castDenimvColor * (1f + fade));
        castDenimvColor = (castDenimvColor * mix(vec3<f32>(1f, 1f, 1f), vec3<f32>(0.71f, 0.49f, 0.34f), vec3(((raw * mud) * (0.25f + (0.68f * scuff))))));
    }
    castDenimpoint_1 = transformed;
    castDenimsurface_1 = transformedNormal;
    let _e5658 = transformed;
    return;
}

struct castDenimArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,manchor:vec4f,myokeX:vec4f,myokeY:vec4f,myokeZ:vec4f,mbloodCoord:vec3f,mstride:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mcenter:vec4f}
struct castDenimResult {mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f,mpoint:vec3f,msurface:vec3f}
fn castDenimWarp(args:castDenimArgs)->castDenimResult{
castDenimposition_1=args.mposition;
castDenimnormal_1=args.mnormal;
castDenimuv_1=args.muv;
castDenimcolor_1=args.mcolor;
castDeniminstanceColor_1=args.minstanceColor;
castDenimanchor_1=args.manchor;
castDenimyokeX_1=args.myokeX;
castDenimyokeY_1=args.myokeY;
castDenimyokeZ_1=args.myokeZ;
castDenimbloodCoord_1=args.mbloodCoord;
castDenimstride_1=args.mstride;
castDenimaxisA_1=args.maxisA;
castDenimaxisB_1=args.maxisB;
castDenimaxisC_1=args.maxisC;
castDenimcenter_1=args.mcenter;
castDenimmain_1();
var value:castDenimResult;
value.mvMapUv=castDenimvMapUv;
value.mvColor=castDenimvColor;
value.mtransfer=castDenimtransfer;
value.mwashOut=castDenimwashOut;
value.mpiping=castDenimpiping;
value.mvClothCut=castDenimvClothCut;
value.mpoint=castDenimpoint_1;
value.msurface=castDenimsurface_1;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castDenimArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;
{ let end=u32(castPose[96u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/3u;
let sampleId=(block%3u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(432u,${farCount(35)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(348932u,${farStart(35)}u,light)+vi);
bwPickedPose=u32(castPose[34u])+id*19u;
bwChannel0=173465u;bwChannel1=173738u;bwChannel2=173920u;bwChannel3=174193u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[97u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(44u,${Math.ceil(farCount(35)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<8448u);
 bwPickedIndex=castBothU(4993054u+vi);
 bwChannel0=2480192u;bwChannel1=2484647u;bwChannel2=2487617u;bwChannel3=2492072u;
}else{
 if(sampleId>=select(432u,${farCount(35)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(348932u,${farStart(35)}u,light)+sampleId);
 bwChannel0=173465u;bwChannel1=173738u;bwChannel2=173920u;bwChannel3=174193u;
}
bwPickedPose=u32(castPose[35u])+id*19u;
bwUseRow=true;taken=true;}start=end;}
if(bwUseRow){
let castId=bwPickedIndex;
let castOffset=bwPickedPose;
let castModel=castMatrix(castOffset);
let castTint=castFour(castOffset+15u).yzw;
let modelPosition=vec3f(castBothF(bwChannel0+3u*castId),castBothF((bwChannel0+1u)+3u*castId),castBothF((bwChannel0+2u)+3u*castId));
let modelUv=vec2f(castBothF(bwChannel1+2u*castId),castBothF((bwChannel1+1u)+2u*castId));
let modelColor=vec3f(castBothF(bwChannel2+3u*castId),castBothF((bwChannel2+1u)+3u*castId),castBothF((bwChannel2+2u)+3u*castId));
let modelNormal=vec3f(castBothF(bwChannel3+3u*castId),castBothF((bwChannel3+1u)+3u*castId),castBothF((bwChannel3+2u)+3u*castId));
var attributes:castDenimArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=vec4f(0.);
attributes.myokeX=vec4f(0.);
attributes.myokeY=vec4f(0.);
attributes.myokeZ=vec4f(0.);
attributes.mbloodCoord=vec3f(0.);
attributes.mstride=vec4f(0.);
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;var bwChannel5=0u;
{ let end=u32(castPose[98u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/5u;
let sampleId=(block%5u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(864u,${farCount(38)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(355448u,${farStart(38)}u,light)+vi);
bwPickedPose=u32(castPose[36u])+id*34u;
bwChannel0=174682u;bwChannel1=175189u;bwChannel2=175527u;bwChannel3=176034u;bwChannel4=176710u;bwChannel5=177217u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[99u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/7u;
let sampleId=(block%7u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1224u,${farCount(39)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(364736u,${farStart(39)}u,light)+vi);
bwPickedPose=u32(castPose[37u])+id*34u;
bwChannel0=178156u;bwChannel1=178858u;bwChannel2=179326u;bwChannel3=180028u;bwChannel4=180964u;bwChannel5=181666u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[100u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(70u,${Math.ceil(farCount(38)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<13392u);
 bwPickedIndex=castBothU(5085418u+vi);
 bwChannel0=2500751u;bwChannel1=2507744u;bwChannel2=2512406u;bwChannel3=2519399u;bwChannel4=2528723u;bwChannel5=2535716u;
}else{
 if(sampleId>=select(864u,${farCount(38)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(355448u,${farStart(38)}u,light)+sampleId);
 bwChannel0=174682u;bwChannel1=175189u;bwChannel2=175527u;bwChannel3=176034u;bwChannel4=176710u;bwChannel5=177217u;
}
bwPickedPose=u32(castPose[38u])+id*34u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[101u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(69u,${Math.ceil(farCount(39)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<13176u);
 bwPickedIndex=castBothU(5181394u+vi);
 bwChannel0=2549405u;bwChannel1=2556287u;bwChannel2=2560875u;bwChannel3=2567757u;bwChannel4=2576933u;bwChannel5=2583815u;
}else{
 if(sampleId>=select(1224u,${farCount(39)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(364736u,${farStart(39)}u,light)+sampleId);
 bwChannel0=178156u;bwChannel1=178858u;bwChannel2=179326u;bwChannel3=180028u;bwChannel4=180964u;bwChannel5=181666u;
}
bwPickedPose=u32(castPose[39u])+id*34u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[102u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/5u;
let sampleId=(block%5u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(864u,${farCount(42)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(372044u,${farStart(42)}u,light)+vi);
bwPickedPose=u32(castPose[40u])+id*34u;
bwChannel0=182980u;bwChannel1=183487u;bwChannel2=183825u;bwChannel3=184332u;bwChannel4=185008u;bwChannel5=185515u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[103u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/7u;
let sampleId=(block%7u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1224u,${farCount(43)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(381332u,${farStart(43)}u,light)+vi);
bwPickedPose=u32(castPose[41u])+id*34u;
bwChannel0=186454u;bwChannel1=187156u;bwChannel2=187624u;bwChannel3=188326u;bwChannel4=189262u;bwChannel5=189964u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[104u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(70u,${Math.ceil(farCount(42)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<13392u);
 bwPickedIndex=castBothU(5278486u+vi);
 bwChannel0=2597285u;bwChannel1=2604278u;bwChannel2=2608940u;bwChannel3=2615933u;bwChannel4=2625257u;bwChannel5=2632250u;
}else{
 if(sampleId>=select(864u,${farCount(42)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(372044u,${farStart(42)}u,light)+sampleId);
 bwChannel0=182980u;bwChannel1=183487u;bwChannel2=183825u;bwChannel3=184332u;bwChannel4=185008u;bwChannel5=185515u;
}
bwPickedPose=u32(castPose[42u])+id*34u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[105u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(69u,${Math.ceil(farCount(43)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<13176u);
 bwPickedIndex=castBothU(5374462u+vi);
 bwChannel0=2645939u;bwChannel1=2652821u;bwChannel2=2657409u;bwChannel3=2664291u;bwChannel4=2673467u;bwChannel5=2680349u;
}else{
 if(sampleId>=select(1224u,${farCount(43)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(381332u,${farStart(43)}u,light)+sampleId);
 bwChannel0=186454u;bwChannel1=187156u;bwChannel2=187624u;bwChannel3=188326u;bwChannel4=189262u;bwChannel5=189964u;
}
bwPickedPose=u32(castPose[43u])+id*34u;
bwUseRow=true;taken=true;}start=end;}
if(bwUseRow){
let castId=bwPickedIndex;
let castOffset=bwPickedPose;
let castModel=castMatrix(castOffset);
let castTint=castFour(castOffset+15u).yzw;
let modelPosition=vec3f(castBothF(bwChannel0+3u*castId),castBothF((bwChannel0+1u)+3u*castId),castBothF((bwChannel0+2u)+3u*castId));
let modelUv=vec2f(castBothF(bwChannel1+2u*castId),castBothF((bwChannel1+1u)+2u*castId));
let modelColor=vec3f(castBothF(bwChannel2+3u*castId),castBothF((bwChannel2+1u)+3u*castId),castBothF((bwChannel2+2u)+3u*castId));
let modelAnchor=vec4f(castBothF(bwChannel3+4u*castId),castBothF((bwChannel3+1u)+4u*castId),castBothF((bwChannel3+2u)+4u*castId),castBothF((bwChannel3+3u)+4u*castId));
let modelNormal=vec3f(castBothF(bwChannel4+3u*castId),castBothF((bwChannel4+1u)+3u*castId),castBothF((bwChannel4+2u)+3u*castId));
let modelBloodCoord=vec3f(castBothF(bwChannel5+3u*castId),castBothF((bwChannel5+1u)+3u*castId),castBothF((bwChannel5+2u)+3u*castId));
let poseStride=vec3f(castPose[castOffset+19u+0u],castPose[castOffset+19u+1u],castPose[castOffset+19u+2u]);
let poseYokeX=castFour(castOffset+22u);
let poseYokeY=castFour(castOffset+26u);
let poseYokeZ=castFour(castOffset+30u);
var attributes:castDenimArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=poseYokeX;
attributes.myokeY=poseYokeY;
attributes.myokeZ=poseYokeZ;
attributes.mbloodCoord=modelBloodCoord;
attributes.mstride=vec4f(poseStride,1.);
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
let warped=castDenimWarp(args);var result:VertexOutput;
result.at=(model*vec4f(warped.mpoint,1.)).xyz;
if(model[0].w>0.){result.at.y=max(result.at.y,model[0].w-1024.012);}
result.coatNormal=normalize(warped.msurface);
result.mvMapUv=warped.mvMapUv;
result.mvColor=warped.mvColor;
result.mtransfer=warped.mtransfer;
result.mwashOut=warped.mwashOut;
result.mpiping=warped.mpiping;
result.mvClothCut=warped.mvClothCut;
return result;}
fn stirShade(c:VertexOutput)->bool{return true;}

${surface}`;
