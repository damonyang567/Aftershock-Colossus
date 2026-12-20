import {textures as images,surface} from "./outbreak/cast/art/torso.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearTorso_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<private> castTorsoposition_1: vec3<f32>;
var<private> castTorsoelbowFlex_1: vec4<f32>;
var<private> castTorsostride_1: vec4<f32>;
var<private> castTorsoanchor_1: vec4<f32>;
var<private> castTorsoyokeX_1: vec4<f32>;
var<private> castTorsouv_1: vec2<f32>;
var<private> castTorsonormal_1: vec3<f32>;
var<private> castTorsoyokeZ_1: vec4<f32>;
var<private> castTorsoyokeY_1: vec4<f32>;
var<private> castTorsovMapUv: vec2<f32>;
var<private> castTorsovColor: vec3<f32>;
var<private> castTorsocolor_1: vec3<f32>;
var<private> castTorsoinstanceColor_1: vec3<f32>;
var<private> castTorsobloodCoord_1: vec3<f32>;
var<private> castTorsoaxisA_1: vec4<f32>;
var<private> castTorsoaxisB_1: vec4<f32>;
var<private> castTorsoaxisC_1: vec4<f32>;
var<private> castTorsocenter_2: vec4<f32>;
var<private> castTorsotransfer: vec3<f32>;
var<private> castTorsowashOut: vec3<f32>;
var<private> castTorsopiping: vec2<f32>;
var<private> castTorsovClothCut: vec4<f32>;
var<private> castTorsopoint: vec3<f32>;
var<private> castTorsosurface: vec3<f32>;


fn castTorsoarmholevf2f1_(d: ptr<function, vec2<f32>>, side: ptr<function, f32>) -> vec3<f32> {
    var up: f32;
    up = ((*side) * (*d)[0u]);
    return vec3<f32>(((*side) * (((0.156f - (0.015f * up)) - ((0.013f * (*d)[1u]) * (*d)[1u])) - (0.002f * (*d)[1u]))), (((0.069f * up) - 0.009f) + (0.004f * (*d)[1u])), ((0.081f * (*d)[1u]) + ((0.008f * (*d)[1u]) * (*d)[1u])));
}

fn castTorsoclothCofactormf33_(m: ptr<function, mat3x3<f32>>) -> mat3x3<f32> {
    let _e630 = (*m)[1];
    let _e632 = (*m)[2];
    let _e633 = cross(_e630, _e632);
    let _e635 = (*m)[2];
    let _e637 = (*m)[0];
    let _e638 = cross(_e635, _e637);
    let _e640 = (*m)[0];
    let _e642 = (*m)[1];
    let _e643 = cross(_e640, _e642);
    return mat3x3<f32>(vec3<f32>(_e633.x, _e633.y, _e633.z), vec3<f32>(_e638.x, _e638.y, _e638.z), vec3<f32>(_e643.x, _e643.y, _e643.z));
}

fn castTorsoshoulderTurnvf4vf3_(q: ptr<function, vec4<f32>>, p: ptr<function, vec3<f32>>) -> vec3<f32> {
    return ((*p) + (cross((*q).xyz, (cross((*q).xyz, (*p)) + ((*p) * (*q)[3u]))) * 2f));
}

fn castTorsoshoulderBlend() -> vec4<f32> {
    return normalize(mix(vec4<f32>(0f, 0f, 0f, 1f), castTorsoyokeX_1, vec4(-(castTorsoanchor_1[3u]))));
}

fn castTorsotuckEdgef1_(d_1: ptr<function, f32>) -> vec2<f32> {
    var profile: vec2<f32>;
    var slope: vec2<f32>;
    let x: vec2<f32> = vec2<f32>((*d_1), ((1.36f * (*d_1)) - 1.65f));
    profile = (vec2(1f) / (vec2(1f) + (x * x)));
    slope = (((x * -2f) * profile) * profile);
    return vec2<f32>((profile[0u] - (0.72f * profile[1u])), (slope[0u] - (0.9792f * slope[1u])));
}

fn castTorsosleeveFoldvf2f1f1_(station: ptr<function, vec2<f32>>, side_1: ptr<function, f32>, t: ptr<function, f32>) -> vec2<f32> {
    var param: f32;
    let hang: f32 = (((*side_1) * 2f) * ((castTorsoyokeX_1[0u] * castTorsoyokeX_1[1u]) + (castTorsoyokeX_1[2u] * castTorsoyokeX_1[3u])));
    let pit: f32 = (1f - smoothstep(-0.82f, 0.21f, ((*side_1) * (*station)[0u])));
    let slack: f32 = (((pit * (*t)) * (1f - (*t))) * (0.024f + (0.019f * hang)));
    let _e665 = slack;
    param = (24f * ((((*t) - 0.42f) + (0.092f * (*station)[1u])) - (0.074f * hang)));
    let _e676 = castTorsotuckEdgef1_((&param));
    return (_e676 * _e665);
}

fn castTorsosleeveStation() -> vec2<f32> {
    return ((castTorsoanchor_1.xy - vec2<f32>(0.12f, -0.134f)) * 50f);
}

fn castTorsofabricAge() -> f32 {
    var local: f32;
    if (castTorsoelbowFlex_1[2u] > 0f) {
        local = (0.04f + ((0.95f * floor((abs(castTorsoelbowFlex_1[3u]) * 256f))) / 255f));
    } else {
        local = abs(castTorsoelbowFlex_1[3u]);
    }
    return local;
}

fn castTorsoyardagevf2_(st: ptr<function, vec2<f32>>) -> vec2<f32> {
    var age: f32;
    var cut: f32;
    var middle: vec2<f32>;
    var side_2: f32;
    var age_1: f32;
    var middle_1: vec2<f32>;
    var span: vec2<f32>;
    var phi_670_: bool;
    var phi_683_: bool;
    var phi_684_: bool;
    var phi_747_: bool;
    var phi_758_: bool;
    var phi_771_: bool;
    var phi_777_: bool;
    var phi_790_: bool;
    var phi_796_: bool;
    var phi_812_: bool;
    var phi_813_: bool;
    let _e638 = (castTorsoelbowFlex_1[3u] > 0f);
    phi_670_ = _e638;
    if _e638 {
        phi_670_ = ((*st)[0u] < 0.5f);
    }
    let _e643 = phi_670_;
    phi_684_ = _e643;
    if _e643 {
        let _e646 = (castTorsoelbowFlex_1[2u] == 1f);
        phi_683_ = _e646;
        if !(_e646) {
            phi_683_ = (castTorsoelbowFlex_1[2u] == 4f);
        }
        phi_684_ = phi_683_;
    }
    let _e654 = phi_684_;
    if _e654 {
        let _e655 = castTorsofabricAge();
        age = _e655;
        let _e657 = castTorsoelbowFlex_1[1u];
        cut = (_e657 - (floor((_e657 / 2f)) * 2f));
        middle = select(vec2<f32>(0.375f, 0.25f), vec2<f32>(0.125f, 0.75f), vec2((castTorsoelbowFlex_1[2u] == 1f)));
        side_2 = select(1f, -1f, (age < 0.48f));
        let _e670 = middle;
        let _e671 = (*st);
        let _e672 = middle;
        let _e674 = side_2;
        let _e675 = age;
        let _e679 = cut;
        let _e685 = cut;
        let _e688 = age;
        (*st) = ((_e670 + ((_e671 - _e672) * vec2<f32>((_e674 * (0.783f + (0.129f * _e675))), (0.822f + (0.128f * _e679))))) + vec2<f32>((0.019f * (_e685 - 0.5f)), (0.021f * (_e688 - 0.5f))));
    }
    let _e695 = (castTorsoelbowFlex_1[2u] != 0f);
    phi_747_ = _e695;
    if _e695 {
        phi_747_ = (castTorsoelbowFlex_1[3u] < 0f);
    }
    let _e700 = phi_747_;
    if _e700 {
        let _e703 = (castTorsoelbowFlex_1[2u] == 3f);
        phi_758_ = _e703;
        if _e703 {
            phi_758_ = ((*st)[0u] < 0.5f);
        }
        let _e708 = phi_758_;
        if _e708 {
            return (*st);
        }
        let _e712 = (castTorsoelbowFlex_1[2u] == 2f);
        phi_771_ = _e712;
        if _e712 {
            phi_771_ = ((*st)[0u] < 0.5f);
        }
        let _e717 = phi_771_;
        phi_777_ = _e717;
        if _e717 {
            let _e718 = castTorsofabricAge();
            phi_777_ = (_e718 > 0.44f);
        }
        let _e721 = phi_777_;
        if _e721 {
            return (*st);
        }
        let _e725 = (castTorsoelbowFlex_1[2u] == 2f);
        phi_790_ = _e725;
        if _e725 {
            phi_790_ = (castTorsoanchor_1[3u] == 0f);
        }
        let _e730 = phi_790_;
        phi_796_ = _e730;
        if _e730 {
            phi_796_ = (castTorsoanchor_1[1u] > 0f);
        }
        let _e735 = phi_796_;
        phi_813_ = _e735;
        if _e735 {
            let _e736 = castTorsofabricAge();
            let _e737 = (_e736 > 0.44f);
            phi_812_ = _e737;
            if !(_e737) {
                let _e742 = floor((0.5f * castTorsoelbowFlex_1[1u]));
                phi_812_ = ((_e742 - (floor((_e742 / 8f)) * 8f)) == 7f);
            }
            phi_813_ = phi_812_;
        }
        let _e751 = phi_813_;
        if _e751 {
            return vec2<f32>((0.77f + (0.66f * ((*st)[0u] - 0.75f))), ((*st)[1u] - 0.5f));
        }
        if ((*st)[0u] < 0.5f) {
            let _e765 = (*st)[0u];
            (*st)[0u] = (_e765 + 0.5f);
        }
        let _e768 = castTorsofabricAge();
        age_1 = _e768;
        middle_1 = ((floor(((*st) * vec2<f32>(4f, 2f))) + vec2(0.5f)) * vec2<f32>(0.25f, 0.5f));
        span = ((*st) - middle_1);
        if (age_1 < 0.54f) {
            span[0u] = -(span[0u]);
        }
        let _e784 = middle_1;
        let _e785 = span;
        let _e786 = age_1;
        let _e790 = castTorsoelbowFlex_1[1u];
        (*st) = (_e784 + (_e785 * vec2<f32>((0.97f - (0.12f * _e786)), (0.73f + (0.24f * (_e790 - (floor((_e790 / 2f)) * 2f)))))));
        let _e800 = age_1;
        let _e804 = castTorsoelbowFlex_1[1u];
        let _e812 = (*st)[1u];
        (*st)[1u] = (_e812 + ((0.033f * (_e800 - 0.5f)) * (1f - (_e804 - (floor((_e804 / 2f)) * 2f)))));
        if (castTorsoelbowFlex_1[2u] == 1f) {
            let _e819 = (*st)[1u];
            let _e824 = (*st)[1u];
            (*st)[1u] = (_e824 + (0.076f * smoothstep(0.03f, 0.48f, (0.98f - _e819))));
        }
    }
    return (*st);
}

fn castTorsopocketvf3vf2f1f1f1_(p_1: ptr<function, vec3<f32>>, leg: ptr<function, vec2<f32>>, side_3: ptr<function, f32>, ease: ptr<function, f32>, shell: ptr<function, f32>) -> vec4<f32> {
    var push: f32;
    let _e642 = (*side_3);
    let _e645 = (*p_1)[0u];
    (*p_1)[0u] = (_e645 - (0.081f * _e642));
    let down: f32 = sqrt(max(0f, (1f - dot((*leg), (*leg)))));
    let radial: vec2<f32> = normalize((*p_1).xz);
    let lift: f32 = dot(radial, (*leg));
    let horizontal: vec2<f32> = (radial - ((*leg) * (lift / (1f + down))));
    let n: vec3<f32> = vec3<f32>(horizontal[0u], lift, horizontal[1u]);
    let along: f32 = (dot((*p_1).xz, (*leg)) - (down * (*p_1)[1u]));
    let radius: f32 = (((0.116f + ((0.031f * radial[1u]) * radial[1u])) - (0.052f * (1f - smoothstep(-0.07f, 0.04f, along)))) + (*ease));
    let gap: f32 = (radius - dot(n, (*p_1)));
    push = (0.5f * (gap + sqrt(((gap * gap) + 0.00034f))));
    push = (push * mix(1f, smoothstep(-0.106f, 0.026f, along), (*shell)));
    let _e716 = n;
    return vec4<f32>(_e716.x, _e716.y, _e716.z, push);
}

fn castTorsodrapevf3f1_(p_2: ptr<function, vec3<f32>>, coat: ptr<function, f32>) -> vec4<f32> {
    var local_1: f32;
    var param_1: vec3<f32>;
    var param_2: vec2<f32>;
    var param_3: f32;
    var param_4: f32;
    var param_5: f32;
    var param_6: vec3<f32>;
    var param_7: vec2<f32>;
    var param_8: f32;
    var param_9: f32;
    var param_10: f32;
    var support: vec4<f32>;
    let q_1: vec3<f32> = ((*p_2) + vec3<f32>(0f, 0.45f, -0.004f));
    let drop: f32 = smoothstep(-0.084f, 0.097f, -(q_1[1u]));
    let flank: f32 = (1f - smoothstep(0.025f, 0.124f, abs((*p_2)[2u])));
    let ease_1: f32 = ((*coat) * (((0.006f + (0.012f * smoothstep(0.013f, 0.113f, (*p_2)[2u]))) - (0.017f * drop)) + (0.015f * flank)));
    if (castTorsoelbowFlex_1[2u] > 0f) {
        local_1 = smoothstep(0.046f, 0.131f, -((*p_2)[2u]));
    } else {
        local_1 = 0f;
    }
    let shell_1: f32 = local_1;
    param_1 = q_1;
    param_2 = castTorsostride_1.xy;
    param_3 = -1f;
    param_4 = ease_1;
    param_5 = shell_1;
    let _e689 = castTorsopocketvf3vf2f1f1f1_((&param_1), (&param_2), (&param_3), (&param_4), (&param_5));
    let l: vec4<f32> = _e689;
    param_6 = q_1;
    param_7 = castTorsostride_1.zw;
    param_8 = 1f;
    param_9 = ease_1;
    param_10 = shell_1;
    let _e695 = castTorsopocketvf3vf2f1f1f1_((&param_6), (&param_7), (&param_8), (&param_9), (&param_10));
    let r: vec4<f32> = _e695;
    let delta: f32 = (r[3u] - l[3u]);
    let w: f32 = (0.5f + ((0.5f * delta) * inverseSqrt(((delta * delta) + 0.00071f))));
    support = mix(l, r, vec4(w));
    let bridge: f32 = (smoothstep(0.013f, 0.113f, support[3u]) * smoothstep(0.04f, 0.154f, (*p_2)[2u]));
    support[2u] = (support[2u] + (bridge * (0.1f - (0.13f * support[2u]))));
    support[0u] = mix(support[0u], (0.86f * (*p_2)[0u]), (smoothstep(0.017f, 0.119f, (*p_2)[2u]) * (1f - (*coat))));
    support[1u] = (support[1u] * (1f - (0.105f * bridge)));
    return support;
}

fn castTorsoelbowStation() -> f32 {
    return dot((castTorsoposition_1.yz + vec2<f32>(0.305f, 0f)), vec2<f32>(-0.950796f, 0.309816f));
}

fn castTorsoarmTurnf1_(a: ptr<function, f32>) -> mat2x2<f32> {
    return mat2x2<f32>(vec2<f32>(cos((*a)), -(sin((*a)))), vec2<f32>(sin((*a)), cos((*a))));
}

fn castTorsoelbowTurnf1_(rate: ptr<function, f32>) -> mat2x2<f32> {
    var param_11: f32;
    var phi_127_: bool;
    var phi_128_: bool;
    (*rate) = 0f;
    let _e633 = (castTorsoelbowFlex_1[0u] == 0f);
    phi_128_ = _e633;
    if !(_e633) {
        let _e637 = (castTorsoelbowFlex_1[2u] > 0f);
        phi_127_ = _e637;
        if _e637 {
            phi_127_ = (castTorsoelbowFlex_1[3u] <= 1f);
        }
        phi_128_ = phi_127_;
    }
    let _e644 = phi_128_;
    if _e644 {
        return mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));
    }
    let _e645 = castTorsoelbowStation();
    let t_1: f32 = clamp((0.5f + (_e645 / 0.212f)), 0f, 1f);
    let _e650 = castTorsoelbowFlex_1[0u];
    let _e652 = t_1;
    let _e654 = t_1;
    (*rate) = (((28.301888f * _e650) * _e652) * (1f - _e654));
    param_11 = (((castTorsoelbowFlex_1[0u] * t_1) * t_1) * (3f - (2f * t_1)));
    let _e667 = castTorsoarmTurnf1_((&param_11));
    return _e667;
}

fn castTorsomain_1() {
    var param_12: f32;
    var contact: vec4<f32>;
    var sweep: vec3<f32>;
    var fitted: vec3<f32>;
    var clothSlope: vec3<f32>;
    var occlusion: f32;
    var waistband: f32;
    var fastened: f32;
    var overcoat: f32;
    var looseTop: f32;
    var size: f32;
    var local_2: f32;
    var t_2: f32;
    var upper: f32;
    var lower: f32;
    var biceps: f32;
    var forearm: f32;
    var growth: f32;
    var radial_1: vec2<f32>;
    var depth: f32;
    var y: f32;
    var param_13: f32;
    var param_14: f32;
    var local_3: f32;
    var local_4: f32;
    var param_15: f32;
    var param_16: f32;
    var param_17: f32;
    var param_18: f32;
    var param_19: f32;
    var param_20: f32;
    var param_21: f32;
    var path: f32;
    var back_2: f32;
    var blade_2: f32;
    var shoulder: f32;
    var bias_2: f32;
    var ridge_3: vec2<f32>;
    var param_22: f32;
    var shape: f32;
    var param_23: f32;
    var param_24: f32;
    var local_5: f32;
    var band_1: vec2<f32>;
    var param_25: f32;
    var side_5: f32;
    var pull_2: f32;
    var pitch_1: f32;
    var local_6: f32;
    var pin: f32;
    var local_7: f32;
    var local_8: vec3<f32>;
    var belt: vec3<f32>;
    var forward: vec3<f32>;
    var bend: f32;
    var front_2: f32;
    var hang_1: f32;
    var cover: f32;
    var pin_1: f32;
    var arch_2: f32;
    var panel: vec3<f32>;
    var slide: f32;
    var right: vec3<f32>;
    var where_: vec3<f32>;
    var sternum: vec2<f32>;
    var origin: vec3<f32>;
    var u: vec3<f32>;
    var inverseBelt: mat3x3<f32>;
    var height: f32;
    var width: f32;
    var arc: f32;
    var pad: f32;
    var seat_1: f32;
    var push_1: f32;
    var param_26: vec3<f32>;
    var param_27: f32;
    var hip_1: vec3<f32>;
    var height_1: f32;
    var arc_1: f32;
    var radius_1: f32;
    var reach: f32;
    var crossSection: vec2<f32>;
    var span_2: f32;
    var t_3: f32;
    var rim_1: f32;
    var gap_1: f32;
    var outer: f32;
    var tuck_2: f32;
    var push_2: f32;
    var shape_1: f32;
    var side_6: vec2<f32>;
    var slope_3: f32;
    var up_2: vec3<f32>;
    var origin_1: vec3<f32>;
    var height_2: f32;
    var rest: f32;
    var fall: f32;
    var level: f32;
    var back_4: f32;
    var run: f32;
    var param_28: vec2<f32>;
    var objectNormal: vec3<f32>;
    var local_9: vec3<f32>;
    var n_2: vec3<f32>;
    var param_29: vec2<f32>;
    var param_30: f32;
    var param_31: f32;
    var param_32: vec4<f32>;
    var param_33: vec3<f32>;
    var outward: vec3<f32>;
    var lift_3: f32;
    var m_2: mat3x3<f32>;
    var lengths: vec3<f32>;
    var lockWeight: f32;
    var raised: vec3<f32>;
    var local_10: vec3<f32>;
    var param_34: mat3x3<f32>;
    var transformedNormal: vec3<f32>;
    var param_35: mat3x3<f32>;
    var transformed: vec3<f32>;
    var param_36: vec2<f32>;
    var param_37: f32;
    var ring: vec3<f32>;
    var param_38: vec2<f32>;
    var param_39: f32;
    var param_40: f32;
    var centre: vec3<f32>;
    var param_41: vec4<f32>;
    var param_42: vec3<f32>;
    var param_43: vec4<f32>;
    var param_44: vec3<f32>;
    var p_4: vec4<f32>;
    var local_11: vec3<f32>;
    var pin_2: f32;
    var face: f32;
    var bend_1: f32;
    var center_1: vec2<f32>;
    var axis_3: vec2<f32>;
    var strength_1: f32;
    var woven: vec2<f32>;
    var outside: f32;
    var local_12: f32;
    var trim: f32;
    var local_13: f32;
    var local_14: f32;
    var local_15: f32;
    var local_16: f32;
    var local_17: f32;
    var local_18: f32;
    var local_19: f32;
    var param_45: vec2<f32>;
    var param_46: f32;
    var cotton: vec3<f32>;
    var local_20: vec3<f32>;
    var local_21: vec3<f32>;
    var local_22: vec3<f32>;
    var path_1: f32;
    var local_23: f32;
    var phi_941_: bool;
    var phi_947_: bool;
    var phi_953_: bool;
    var phi_965_: bool;
    var phi_982_: bool;
    var phi_983_: bool;
    var phi_1571_: bool;
    var phi_3122_: bool;
    var phi_3290_: bool;
    var phi_3296_: bool;
    var phi_4097_: bool;
    var phi_4103_: bool;
    var phi_4109_: bool;
    var phi_4233_: bool;
    var phi_4240_: bool;
    var phi_4789_: bool;
    var phi_4795_: bool;
    var phi_4915_: bool;
    var phi_4922_: bool;
    var phi_5054_: bool;
    var phi_5146_: bool;
    var phi_5225_: bool;
    var phi_5392_: bool;
    var phi_5393_: bool;
    var phi_5394_: bool;
    var phi_5422_: bool;
    var phi_5607_: bool;
    var phi_6005_: bool;
    var phi_6017_: bool;
    var phi_6023_: bool;
    var phi_6050_: bool;
    var phi_6051_: bool;
    var phi_6108_: bool;
    var phi_6114_: bool;
    var phi_6279_: bool;
    var phi_6285_: bool;
    var phi_6298_: bool;
    var phi_6304_: bool;
    var phi_6310_: bool;
    var phi_6534_: bool;
    var phi_6541_: bool;
    var phi_6603_: bool;
    var phi_6620_: bool;
    var phi_6642_: bool;
    var phi_6648_: bool;
    var phi_6654_: bool;
    var phi_6660_: bool;
    var phi_6764_: bool;
    let _e1001 = castTorsoelbowTurnf1_((&param_12));
    let bendRate: f32 = param_12;
    let hinge: mat2x2<f32> = _e1001;
    contact = vec4<f32>(0f, 0f, 0f, 0f);
    sweep = vec3<f32>(0f, 0f, 0f);
    fitted = castTorsoposition_1;
    clothSlope = vec3<f32>(0f, 0f, 0f);
    occlusion = 1f;
    let bareArm: bool = (castTorsoelbowFlex_1[3u] > 1.5f);
    let _e1009 = (castTorsoelbowFlex_1[2u] == 4f);
    phi_941_ = _e1009;
    if _e1009 {
        phi_941_ = (castTorsouv_1[1u] < 0.5f);
    }
    let _e1014 = phi_941_;
    phi_947_ = _e1014;
    if _e1014 {
        phi_947_ = (castTorsoanchor_1[3u] == 0f);
    }
    let _e1019 = phi_947_;
    phi_953_ = _e1019;
    if _e1019 {
        phi_953_ = (castTorsoanchor_1[1u] != 0f);
    }
    let _e1024 = phi_953_;
    phi_965_ = _e1024;
    if _e1024 {
        phi_965_ = ((abs(castTorsoanchor_1[0u]) + abs(castTorsoanchor_1[2u])) > 0.02f);
    }
    let hood: bool = phi_965_;
    waistband = 1f;
    fastened = 0f;
    overcoat = 0f;
    looseTop = 0f;
    let _e1037 = (castTorsoelbowFlex_1[2u] < 0f);
    phi_983_ = _e1037;
    if !(_e1037) {
        let _e1039 = bareArm;
        phi_982_ = _e1039;
        if _e1039 {
            phi_982_ = (castTorsoanchor_1[3u] == 0f);
        }
        phi_983_ = phi_982_;
    }
    let _e1046 = phi_983_;
    if _e1046 {
        let _e1047 = bareArm;
        if _e1047 {
            local_2 = ((0.01f * floor(((100f * castTorsoelbowFlex_1[2u]) + 0.5f))) - 1f);
        } else {
            local_2 = (0.01f * (floor((castTorsoelbowFlex_1[1u] / 16f)) - 32f));
        }
        size = local_2;
        let _e1062 = castTorsoelbowStation();
        t_2 = _e1062;
        upper = smoothstep(-0.292f, -0.165f, t_2);
        lower = (1f - smoothstep(0.093f, 0.224f, t_2));
        biceps = (1f - smoothstep(-0.134f, 0.007f, t_2));
        forearm = smoothstep(-0.026f, 0.069f, t_2);
        growth = (((size * upper) * lower) * ((0.37f + (0.63f * biceps)) + (0.36f * forearm)));
        radial_1 = mix(vec2<f32>(0f, 1f), vec2<f32>(0.589145f, 0.808028f), vec2(smoothstep(-0.06f, 0.06f, t_2)));
        depth = dot((castTorsoposition_1.yz + vec2<f32>(0.305f, 0f)), radial_1);
        fitted[0u] = (fitted[0u] + (castTorsoposition_1[0u] * growth));
        let _e1109 = (fitted.yz + ((radial_1 * depth) * growth));
        fitted = vec3<f32>(fitted.x, _e1109.x, _e1109.y);
        let _e1115 = bareArm;
        if _e1115 {
            let _e1124 = (fitted.xz * (0.69f + (0.31f * smoothstep(0.097f, 0.139f, -(castTorsoposition_1[1u])))));
            fitted = vec3<f32>(_e1124.x, fitted.y, _e1124.y);
        }
    } else {
        let _e1131 = castTorsoelbowFlex_1[2u];
        let _e1133 = bareArm;
        if ((_e1131 > 0f) && !(_e1133)) {
            let _e1137 = castTorsoelbowFlex_1[1u];
            let cut_1: f32 = ((_e1137 - (floor((_e1137 / 2f)) * 2f)) - 0.46f);
            let hem: f32 = smoothstep(0.204f, 0.507f, -(castTorsoposition_1[1u]));
            let waist: f32 = smoothstep(0.057f, 0.277f, -(castTorsoposition_1[1u]));
            let side_4: f32 = (castTorsoposition_1[0u] * 5f);
            let flare: f32 = (waist * (0.236f - (0.116f * hem)));
            fitted[0u] = (fitted[0u] * (1f + (cut_1 * flare)));
            fitted[2u] = (fitted[2u] * (1f + ((cut_1 * waist) * (0.255f - (0.145f * hem)))));
            let tuck: f32 = max(0f, -(cut_1));
            fitted[1u] = (fitted[1u] + ((tuck * hem) * (0.072f + (0.059f * smoothstep(-0.07f, 0.095f, castTorsoposition_1[2u])))));
            fitted[0u] = (fitted[0u] * (1f - (((tuck * 0.116f) * waist) * (1f - hem))));
            if (castTorsoelbowFlex_1[0u] > 0f) {
                let _e1213 = floor((vec4<f32>(1f, 0.015625f, 0.00024414063f, 0.0000038146973f) * castTorsoelbowFlex_1[0u]));
                const _e1214 = vec4(64f);
                let m_1: vec4<f32> = ((_e1213 - (floor((_e1213 / _e1214)) * _e1214)) - vec4<f32>(32f, 18f, 16f, 32f));
                let r_1: vec2<f32> = vec2<f32>(0.197f, 0.12f);
                let axis: vec2<f32> = clamp(((vec2(castTorsoposition_1[1u]) + vec2<f32>(0.241f, 0.094f)) / r_1), vec2(-1f), vec2(1f));
                let lobe: vec2<f32> = (vec2(1f) - (axis * axis));
                let weight: vec2<f32> = (lobe * lobe);
                let slope_1: vec2<f32> = (((axis * -4f) * lobe) / r_1);
                let flank_1: f32 = ((0.01f * m_1[0u]) * castTorsoposition_1[0u]);
                let rise: vec2<f32> = ((m_1.yz * 0.001f) * smoothstep(-0.032f, 0.117f, castTorsoposition_1[2u]));
                fitted[0u] = (fitted[0u] + (flank_1 * weight[0u]));
                fitted[2u] = (fitted[2u] + dot(rise, weight));
                clothSlope[1u] = (clothSlope[1u] - (((flank_1 * slope_1[0u]) * castTorsonormal_1[0u]) + (dot(rise, slope_1) * castTorsonormal_1[2u])));
                let arch: f32 = clamp(((abs(castTorsoposition_1[0u]) - 0.079f) / 0.109f), 0f, 1f);
                let pitch: f32 = ((0.001f * m_1[3u]) * smoothstep(-0.15f, -0.015f, castTorsoposition_1[1u]));
                fitted[1u] = (fitted[1u] + (((pitch * arch) * arch) * (3f - (2f * arch))));
                clothSlope[0u] = (clothSlope[0u] - (((((55f * pitch) * arch) * (1f - arch)) * sign(castTorsoposition_1[0u])) * castTorsonormal_1[1u]));
            }
            if (castTorsoposition_1[1u] > -0.214f) {
                let x_1: f32 = abs(castTorsoposition_1[0u]);
                let _e1346 = floor((castTorsoelbowFlex_1[1u] / select(512f, 16f, (castTorsoposition_1[0u] < 0f))));
                let lift_1: f32 = (((1.25f * (_e1346 - (floor((_e1346 / 32f)) * 32f))) / 31f) - 0.25f);
                y = castTorsoposition_1[1u];
                let span_1: f32 = (smoothstep(0.042f, 0.173f, x_1) * smoothstep(-0.214f, -0.057f, y));
                let press: f32 = (span_1 * lift_1);
                let pit_1: f32 = (1f - smoothstep(-0.123f, 0.041f, y));
                let back: f32 = (1f - smoothstep(-0.113f, 0.025f, castTorsoposition_1[2u]));
                let blade: f32 = (back * (1f - smoothstep(0.023f, 0.126f, abs(((y + 0.038f) - (0.32f * x_1))))));
                fitted[1u] = (fitted[1u] + (press * (0.044f + (0.006f * pit_1))));
                fitted[0u] = (fitted[0u] + ((sign(castTorsoposition_1[0u]) * press) * (((0.011f * blade) - 0.009f) - (0.011f * pit_1))));
                fitted[2u] = (fitted[2u] + (press * ((0.039f - (0.012f * pit_1)) - (0.017f * blade))));
                let s: f32 = clamp(((x_1 - 0.042f) / 0.131f), 0f, 1f);
                clothSlope[0u] = (clothSlope[0u] - ((sign(castTorsoposition_1[0u]) * ((((45.8015f * s) * (1f - s)) * lift_1) * smoothstep(-0.214f, -0.057f, y))) * (((0.044f + (0.006f * pit_1)) * castTorsonormal_1[1u]) + (((0.039f - (0.012f * pit_1)) - (0.017f * blade)) * castTorsonormal_1[2u]))));
                let front: f32 = smoothstep(0.009f, 0.109f, castTorsoposition_1[2u]);
                let ridge: f32 = clamp(((x_1 - 0.032f) / 0.12f), 0f, 1f);
                let arch_1: f32 = ((4f * ridge) * (1f - ridge));
                let trap: f32 = ((lift_1 * smoothstep(-0.046f, 0.092f, y)) * (0.35f + (0.65f * back)));
                fitted[1u] = (fitted[1u] + ((0.017f * trap) * arch_1));
                clothSlope[0u] = (clothSlope[0u] - ((((((sign(castTorsoposition_1[0u]) * 0.567f) * trap) * (1f - (2f * ridge))) * castTorsonormal_1[1u]) * step(0.032f, x_1)) * step(x_1, 0.152f)));
                let _e1510 = (castTorsoelbowFlex_1[2u] == 1f);
                phi_1571_ = _e1510;
                if !(_e1510) {
                    phi_1571_ = (castTorsoelbowFlex_1[2u] == 4f);
                }
                let _e1516 = phi_1571_;
                let _e1517 = y;
                let _e1520 = x_1;
                let _e1523 = hood;
                if (((_e1516 && (_e1517 > -0.043f)) && (_e1520 < 0.14f)) && !(_e1523)) {
                    let _e1530 = floor((vec2<f32>(262144f, 8192f) * abs(castTorsoelbowFlex_1[3u])));
                    const _e1531 = vec2(32f);
                    let neck: vec2<f32> = (((_e1530 - (floor((_e1530 / _e1531)) * _e1531)) - vec2(16f)) / vec2(15f));
                    let tee: f32 = select(0f, 1f, (castTorsoelbowFlex_1[2u] == 1f));
                    let bind: f32 = ((smoothstep(-0.043f, 0.061f, y) * (1f - smoothstep(0.077f, 0.14f, x_1))) * (0.76f + (0.24f * tee)));
                    let lateral: f32 = clamp((12f * castTorsoposition_1[0u]), -1f, 1f);
                    let tilt: f32 = clamp(((0.73f * neck[0u]) + (1.54f * neck[1u])), -1f, 1f);
                    let shortSide: f32 = (tilt * lateral);
                    let crown: f32 = (1f - smoothstep(0.019f, 0.094f, abs(castTorsoposition_1[2u])));
                    let nearSide: f32 = (max(0f, shortSide) + ((0.41f * lift_1) * crown));
                    let tug: f32 = ((0.003f * neck[0u]) + (0.009f * neck[1u]));
                    let pull: f32 = (lift_1 * smoothstep(0f, 0.069f, x_1));
                    fitted[0u] = (fitted[0u] + (bind * ((tug * (0.42f + (0.58f * front))) + (lateral * ((0.003f + (0.003f * crown)) - (0.002f * pull))))));
                    fitted[1u] = (fitted[1u] + (bind * (((((0.003f * front) - 0.002f) + (0.002f * crown)) - (0.008f * shortSide)) + ((0.003f * pull) * front))));
                    fitted[2u] = (fitted[2u] + (bind * ((((-0.006f * front) + (0.003f * back)) - ((0.005f * neck[0u]) * lateral)) - (0.002f * pull))));
                    let line: f32 = ((((y - 0.019f) - (0.44f * x_1)) - (0.017f * shortSide)) - (0.016f * lift_1));
                    param_13 = (66f * line);
                    let _e1665 = castTorsotuckEdgef1_((&param_13));
                    let tuck_1: vec2<f32> = (_e1665 * (((0.0069f * bind) * nearSide) * front));
                    fitted[2u] = (fitted[2u] + tuck_1[0u]);
                    let _e1693 = (clothSlope.xy + (vec2<f32>((0.44f * sign(castTorsoposition_1[0u])), -1f) * ((66f * tuck_1[1u]) * castTorsonormal_1[2u])));
                    clothSlope = vec3<f32>(_e1693.x, _e1693.y, clothSlope.z);
                    occlusion = (occlusion + (26f * tuck_1[0u]));
                }
                let crease: f32 = (((y + 0.148f) - (0.67f * x_1)) - (0.073f * press));
                param_14 = (crease * 39f);
                let _e1714 = castTorsotuckEdgef1_((&param_14));
                let tug_1: vec2<f32> = (_e1714 * (((0.004f + (0.016f * lift_1)) * front) * smoothstep(0.011f, 0.116f, x_1)));
                fitted[2u] = (fitted[2u] + tug_1[0u]);
                let _e1744 = (clothSlope.xy + (vec2<f32>((0.67f * sign(castTorsoposition_1[0u])), -1f) * ((39f * tug_1[1u]) * castTorsonormal_1[2u])));
                clothSlope = vec3<f32>(_e1744.x, _e1744.y, clothSlope.z);
                occlusion = (occlusion + (22f * tug_1[0u]));
            }
            let lead: f32 = (castTorsostride_1[1u] - castTorsostride_1[3u]);
            let slip: f32 = ((hem * (0.58f + cut_1)) * lead);
            fitted[0u] = (fitted[0u] + (0.013f * slip));
            fitted[1u] = (fitted[1u] + ((0.016f * slip) * side_4));
            fitted[2u] = (fitted[2u] - ((0.009f * abs(slip)) * (1f - smoothstep(-0.09f, 0.05f, castTorsoposition_1[2u]))));
            let _e1792 = hem;
            if (cut_1 < 0f) {
                local_3 = (0.44f * cut_1);
            } else {
                local_3 = cut_1;
            }
            let _e1798 = local_3;
            let _e1800 = castTorsoelbowFlex_1[2u];
            let _e1804 = side_4;
            let _e1806 = castTorsofabricAge();
            fitted[1u] = (fitted[1u] + (_e1792 * ((_e1798 * select(-0.098f, -0.158f, (_e1800 == 2f))) + ((_e1804 * 0.025f) * (_e1806 - 0.5f)))));
            if (castTorsoanchor_1[3u] > 0f) {
                let n_1: vec3<f32> = normalize((castTorsoposition_1 * vec3<f32>(1f, 0f, 1.42f)));
                let front_1: f32 = smoothstep(-0.07f, 0.11f, castTorsoposition_1[2u]);
                let twist: f32 = clamp((0.42f * (castTorsoyokeX_1[2u] - castTorsoyokeZ_1[0u])), -0.59f, 0.59f);
                let across: f32 = smoothstep(-0.116f, 0.116f, castTorsoposition_1[0u]);
                let load: f32 = mix(castTorsostride_1[1u], castTorsostride_1[3u], across);
                let rise_1: f32 = (load * ((1.37f * front_1) - 0.37f));
                let _e1845 = castTorsofabricAge();
                let wear: f32 = (_e1845 - 0.5f);
                let _e1851 = floor((vec2(castTorsoelbowFlex_1[1u]) / vec2<f32>(16f, 512f)));
                const _e1852 = vec2(32f);
                let arms: vec2<f32> = ((_e1851 - (floor((_e1851 / _e1852)) * _e1852)) / vec2(31f));
                let pull_1: f32 = mix(arms[0u], arms[1u], across);
                let pivot: f32 = (arms[1u] - arms[0u]);
                let up_1: f32 = -(castTorsoposition_1[1u]);
                let flank_2: f32 = smoothstep(0.061f, 0.165f, abs(castTorsoposition_1[0u]));
                let back_1: f32 = (1f - smoothstep(-0.12f, -0.009f, castTorsoposition_1[2u]));
                let light: f32 = select(0f, 1f, (castTorsoelbowFlex_1[2u] == 1f));
                let knit: f32 = select(0f, 1f, (castTorsoelbowFlex_1[2u] == 4f));
                let closed: bool = (castTorsoelbowFlex_1[2u] != 2f);
                let _e1892 = closed;
                if _e1892 {
                    local_4 = step(select(-0.139f, -0.035f, (castTorsoelbowFlex_1[2u] == 3f)), cut_1);
                } else {
                    local_4 = 0f;
                }
                let untucked: f32 = local_4;
                let _e1904 = floor((abs(castTorsoelbowFlex_1[3u]) * 16777216f));
                let trail: f32 = (((_e1904 - (floor((_e1904 / 64f)) * 64f)) - 32f) / 31f);
                let high: f32 = clamp(((pull_1 + (0.53f * load)) + ((0.33f * side_4) * twist)), -0.2f, 1f);
                let tight: f32 = (smoothstep(0.063f, 0.22f, up_1) * (1f - smoothstep(0.24f, 0.408f, up_1)));
                let pinch: f32 = (flank_2 * tight);
                let beltPoint: vec4<f32> = vec4<f32>((0.152f * n_1[0u]), -0.417f, (0.123f * n_1[2u]), 1f);
                let warp: vec3<f32> = (vec3<f32>((0.16f * n_1[0u]), ((0.054f * pull_1) - 0.071f), ((0.129f * n_1[2u]) + (0.036f * pull_1))) - vec3<f32>(dot(castTorsoyokeX_1, beltPoint), dot(castTorsoyokeY_1, beltPoint), dot(castTorsoyokeZ_1, beltPoint)));
                let tension: f32 = smoothstep(0.081f, 0.177f, dot(warp, warp));
                let swing: f32 = (((0.53f * trail) + (0.34f * lead)) - (0.37f * twist));
                let snag: f32 = clamp((4.7f * wear), -1f, 1f);
                let corner: f32 = smoothstep(-0.047f, 0.145f, ((snag * castTorsoposition_1[0u]) + (0.043f * front_1)));
                let _e1984 = untucked;
                let _e1986 = up_1;
                if ((_e1984 > 0f) && (_e1986 > 0.087f)) {
                    let tip: f32 = clamp(-(castTorsoyokeZ_1[1u]), 0f, 1f);
                    let bias: f32 = clamp(((((0.41f * side_4) * lead) - ((0.28f * side_4) * trail)) + (0.34f * pull_1)), -1f, 1f);
                    let station_1: f32 = clamp((((up_1 - 0.292f) + (0.017f * bias)) * 5.35f), -1f, 1f);
                    let lobe_1: f32 = (1f - (station_1 * station_1));
                    let intake: f32 = ((0.065f + (0.041f * high)) + (0.023f * light));
                    let draw: vec2<f32> = vec2<f32>((-(castTorsoposition_1[0u]) * intake), ((((0.012f + (0.01f * tip)) + (0.003f * light)) * back_1) - (0.009f * front_1)));
                    let _e2047 = (fitted.xz + ((draw * lobe_1) * lobe_1));
                    fitted = vec3<f32>(_e2047.x, fitted.y, _e2047.y);
                    clothSlope[1u] = (clothSlope[1u] - (((21.4f * station_1) * lobe_1) * dot(draw, castTorsonormal_1.xz)));
                    occlusion = (occlusion * (1f - (((0.147f * flank_2) * lobe_1) * lobe_1)));
                    looseTop = smoothstep(0.135f, 0.328f, up_1);
                    let take: f32 = (0.73f + (0.27f * light));
                    let grip: f32 = (smoothstep(0.174f, 0.505f, up_1) * take);
                    let roll: f32 = (smoothstep(0.371f, 0.511f, up_1) * take);
                    let caught: f32 = clamp(((((0.46f * corner) + (0.31f * pull_1)) + (0.32f * load)) + ((0.12f * side_4) * trail)), 0f, 1f);
                    let wave: f32 = ((((0.006f * side_4) * side_4) + (0.022f * corner)) + ((0.014f * trail) * side_4));
                    let catchUp: f32 = (((0.019f * tension) + (0.019f * pull_1)) + (0.033f * caught));
                    fitted[0u] = (fitted[0u] + (grip * ((0.009f * swing) - ((0.216f + (0.042f * knit)) * castTorsoposition_1[0u]))));
                    fitted[1u] = (fitted[1u] + (grip * (((((((0.014f + (0.007f * light)) + (0.022f * cut_1)) + wave) + catchUp) + (0.026f * front_1)) + ((0.017f + (0.02f * tip)) * back_1)) + (0.018f * flank_2))));
                    fitted[2u] = (fitted[2u] - ((grip * ((0.033f * front_1) - (0.012f * back_1))) * (0.75f + (0.25f * light))));
                    let _e2190 = (fitted.xz - (castTorsoposition_1.xz * (roll * (0.049f + (0.024f * knit)))));
                    fitted = vec3<f32>(_e2190.x, fitted.y, _e2190.y);
                    fitted[1u] = (fitted[1u] + (roll * ((((0.015f * back_1) - (0.018f * front_1)) + ((0.014f * side_4) * swing)) - ((0.014f * light) * flank_2))));
                    let line_1: f32 = ((up_1 - ((0.483f + (0.023f * light)) - (0.004f * knit))) - ((0.012f * side_4) * trail));
                    let facing: f32 = (1f - smoothstep(0.003f, 0.012f, abs(line_1)));
                    let stitch: f32 = (1f - smoothstep(0.002f, 0.008f, abs((line_1 + 0.012f))));
                    occlusion = (occlusion * (((1f - (roll * (0.31f + (0.13f * knit)))) + (0.18f * stitch)) - (0.22f * facing)));
                }
                let tilt_1: f32 = (((((0.41f * lead) - (0.69f * twist)) - (0.51f * pivot)) + (0.34f * wear)) - (0.24f * trail));
                let angle: f32 = (((0.12f + (0.41f * tilt_1)) + (0.31f * snag)) - (0.29f * pull_1));
                let bow: f32 = (side_4 * side_4);
                let upper_1: f32 = (((((castTorsoposition_1[1u] + 0.215f) + (0.038f * wear)) - (0.085f * bow)) - (0.053f * rise_1)) + (tilt_1 * castTorsoposition_1[0u]));
                let lower_1: f32 = ((((((castTorsoposition_1[1u] + 0.357f) - (0.023f * wear)) - (0.039f * bow)) - (0.033f * rise_1)) - (((0.67f * angle) + (0.14f * trail)) * castTorsoposition_1[0u])) - (0.047f * castTorsoposition_1[2u]));
                let weight_1: f32 = (smoothstep(0.118f, 0.233f, up_1) * (1f - smoothstep(0.365f, 0.47f, up_1)));
                let slack_1: f32 = ((weight_1 * ((0.89f + (0.39f * cut_1)) + (0.27f * rise_1))) * (0.38f + (0.62f * front_1)));
                param_15 = (upper_1 * 39f);
                let _e2341 = castTorsotuckEdgef1_((&param_15));
                let a_1: vec2<f32> = ((_e2341 * slack_1) * ((0.014f + (0.004f * side_4)) + (0.003f * flank_2)));
                param_16 = (lower_1 * 45f);
                let _e2353 = castTorsotuckEdgef1_((&param_16));
                let b: vec2<f32> = ((_e2353 * slack_1) * ((0.013f - (0.004f * side_4)) + (0.004f * corner)));
                fitted = (fitted + (n_1 * (a_1[0u] + b[0u])));
                let dx: f32 = (((a_1[1u] * 39f) * (tilt_1 - (0.85f * side_4))) - ((b[1u] * 45f) * (((0.67f * angle) + (0.14f * trail)) + (0.39f * side_4))));
                let crease_1: vec3<f32> = vec3<f32>(-(dx), ((-(a_1[1u]) * 39f) - (b[1u] * 45f)), ((0.047f * b[1u]) * 45f));
                clothSlope = (clothSlope + ((crease_1 - (n_1 * dot(n_1, crease_1))) * dot(castTorsonormal_1, n_1)));
                occlusion = (occlusion + ((24f * a_1[0u]) + (31f * b[0u])));
                let _e2430 = untucked;
                let _e2432 = up_1;
                if ((_e2430 > 0f) && (_e2432 > 0.18f)) {
                    let turn: f32 = clamp(((((0.31f * trail) - (0.59f * twist)) - (0.67f * pivot)) + (0.34f * snag)), -1f, 1f);
                    let band: f32 = (((((castTorsoposition_1[1u] + 0.419f) - (0.038f * corner)) - (0.033f * pull_1)) + (((0.45f * turn) + (0.15f * side_4)) * castTorsoposition_1[0u])) + (0.068f * castTorsoposition_1[2u]));
                    let tail: f32 = (smoothstep(0.18f, 0.367f, up_1) * (1f - smoothstep(0.406f, 0.5f, up_1)));
                    let bunch: f32 = (tail * ((0.6f + (0.33f * corner)) + (0.34f * high)));
                    param_17 = (56f * band);
                    let _e2485 = castTorsotuckEdgef1_((&param_17));
                    let fold: vec2<f32> = ((_e2485 * bunch) * ((0.006f + (0.007f * back_1)) + (0.005f * flank_2)));
                    fitted = (fitted + (n_1 * fold[0u]));
                    clothSlope = (clothSlope - (vec3<f32>(((0.45f * turn) + (0.3f * side_4)), 1f, 0.068f) * ((56f * fold[1u]) * dot(castTorsonormal_1, n_1))));
                    occlusion = (occlusion + ((36f * fold[0u]) - (0.15f * tail)));
                }
                let _e2525 = closed;
                let _e2526 = up_1;
                if (_e2525 && (_e2526 < 0.408f)) {
                    let slope_2: f32 = ((0.84f + (0.32f * pivot)) + ((0.19f * side_4) * swing));
                    let line_2: f32 = ((((castTorsoposition_1[1u] + 0.249f) + (slope_2 * castTorsoposition_1[2u])) - (0.078f * high)) - ((0.024f * side_4) * swing));
                    param_18 = (46f * line_2);
                    let _e2555 = castTorsotuckEdgef1_((&param_18));
                    let ridge_1: vec2<f32> = ((_e2555 * pinch) * ((0.024f - (0.008f * tension)) - (0.01f * pull_1)));
                    fitted[0u] = (fitted[0u] + ((sign(castTorsoposition_1[0u]) * ridge_1[0u]) - ((pinch * (0.054f + (0.075f * high))) * castTorsoposition_1[0u])));
                    let _e2599 = (clothSlope.yz - ((vec2<f32>(1f, slope_2) * (castTorsonormal_1[0u] * sign(castTorsoposition_1[0u]))) * (46f * ridge_1[1u])));
                    clothSlope = vec3<f32>(clothSlope.x, _e2599.x, _e2599.y);
                    occlusion = (occlusion + (22f * ridge_1[0u]));
                    let strength: f32 = (smoothstep(0.036f, 0.145f, up_1) * (1f - smoothstep(0.183f, 0.321f, up_1)));
                    if (castTorsoposition_1[2u] < -0.009f) {
                        let blade_1: f32 = (1f - smoothstep(0.01f, 0.099f, abs((abs(castTorsoposition_1[0u]) - 0.082f))));
                        let hollow: f32 = (back_1 * ((0.024f * tight) + ((0.003f - (0.013f * blade_1)) * strength)));
                        let dart: f32 = (((((castTorsoposition_1[1u] + 0.194f) + (0.063f * pull_1)) - (0.6f * abs(castTorsoposition_1[0u]))) + ((0.042f * twist) * side_4)) - (0.032f * swing));
                        param_19 = (37f * dart);
                        let _e2657 = castTorsotuckEdgef1_((&param_19));
                        let draw_1: vec2<f32> = ((((_e2657 * strength) * (0.012f + (0.003f * light))) * (0.69f + (0.42f * pull_1))) * back_1);
                        let skew: f32 = clamp((((((0.31f * lead) - (0.39f * twist)) - (0.92f * pivot)) - (0.26f * trail)) + (0.39f * snag)), -0.93f, 0.93f);
                        let bias_1: f32 = (((castTorsoposition_1[1u] + 0.261f) - (0.036f * rise_1)) + (skew * castTorsoposition_1[0u]));
                        param_20 = (44f * bias_1);
                        let _e2698 = castTorsotuckEdgef1_((&param_20));
                        let ridge_2: vec2<f32> = (((_e2698 * tight) * back_1) * (0.009f + (0.009f * abs(skew))));
                        fitted[2u] = (fitted[2u] + ((hollow - draw_1[0u]) - ridge_2[0u]));
                        let _e2743 = (clothSlope.xy + (((vec2<f32>(((-0.6f * sign(castTorsoposition_1[0u])) + (0.21f * twist)), 1f) * (37f * draw_1[1u])) + (vec2<f32>(skew, 1f) * (44f * ridge_2[1u]))) * castTorsonormal_1[2u]));
                        clothSlope = vec3<f32>(_e2743.x, _e2743.y, clothSlope.z);
                        occlusion = (occlusion + ((27f * draw_1[0u]) + (34f * ridge_2[0u])));
                    } else {
                        let _e2759 = castTorsoposition_1[2u];
                        let _e2761 = up_1;
                        if ((_e2759 > 0.06f) && (_e2761 < 0.321f)) {
                            let chest: f32 = (smoothstep(0.06f, 0.133f, castTorsoposition_1[2u]) * strength);
                            let c: f32 = (0.566f + (0.31f * pull_1));
                            let crosswise: f32 = ((((castTorsoposition_1[1u] + 0.194f) - (c * abs(castTorsoposition_1[0u]))) - (0.053f * pull_1)) + ((0.033f * side_4) * twist));
                            param_21 = (53f * crosswise);
                            let _e2791 = castTorsotuckEdgef1_((&param_21));
                            let drag: vec2<f32> = ((_e2791 * chest) * (0.022f - (0.009f * tension)));
                            fitted[2u] = (fitted[2u] + drag[0u]);
                            let _e2822 = (clothSlope.xy + ((vec2<f32>(((c * sign(castTorsoposition_1[0u])) - (0.165f * twist)), -1f) * castTorsonormal_1[2u]) * (53f * drag[1u])));
                            clothSlope = vec3<f32>(_e2822.x, _e2822.y, clothSlope.z);
                            occlusion = (occlusion + (28f * drag[0u]));
                        }
                    }
                }
                let _e2835 = (castTorsoelbowFlex_1[2u] == 2f);
                phi_3122_ = _e2835;
                if _e2835 {
                    phi_3122_ = (castTorsoposition_1[2u] < -0.033f);
                }
                let _e2840 = phi_3122_;
                if _e2840 {
                    path = abs(castTorsoposition_1[0u]);
                    back_2 = smoothstep(0.033f, 0.135f, -(castTorsoposition_1[2u]));
                    let _e2855 = floor((castTorsoelbowFlex_1[1u] / select(512f, 16f, (castTorsoposition_1[0u] < 0f))));
                    blade_2 = ((_e2855 - (floor((_e2855 / 32f)) * 32f)) / 31f);
                    shoulder = ((back_2 * smoothstep(0.03f, 0.155f, -(castTorsoposition_1[1u]))) * (1f - smoothstep(0.188f, 0.34f, -(castTorsoposition_1[1u]))));
                    bias_2 = ((((castTorsoposition_1[1u] + 0.203f) - (0.66f * path)) + ((0.041f * twist) * side_4)) + (0.026f * blade_2));
                    param_22 = (bias_2 * 36f);
                    let _e2889 = castTorsotuckEdgef1_((&param_22));
                    ridge_3 = _e2889;
                    shape = ((shoulder * (0.007f + (0.009f * blade_2))) * smoothstep(0.008f, 0.077f, path));
                    fitted[2u] = (fitted[2u] - (shape * ridge_3[0u]));
                    let _e2925 = (clothSlope.xy + ((vec2<f32>(((-0.66f * sign(castTorsoposition_1[0u])) + (0.205f * twist)), 1f) * castTorsonormal_1[2u]) * ((36f * shape) * ridge_3[1u])));
                    clothSlope = vec3<f32>(_e2925.x, _e2925.y, clothSlope.z);
                    occlusion = (occlusion + ((16f * shape) * ridge_3[0u]));
                }
                fitted[1u] = (fitted[1u] + (((hem * ((0.068f + (0.036f * cut_1)) - (0.026f * untucked))) * front_1) * smoothstep(-0.18f, 0.89f, rise_1)));
                if (castTorsoelbowFlex_1[2u] == 2f) {
                    let hand: f32 = sign(castTorsoposition_1[0u]);
                    let tail_1: f32 = smoothstep(0.144f, 0.49f, -(castTorsoposition_1[1u]));
                    let coat_1: f32 = smoothstep(-0.064f, 0.19f, cut_1);
                    let wind: f32 = clamp(((((0.46f * hand) * lead) + (0.52f * load)) - ((0.58f * hand) * twist)), -1f, 1f);
                    let _e2982 = (castTorsouv_1[0u] > 0.5f);
                    phi_3290_ = _e2982;
                    if _e2982 {
                        phi_3290_ = (castTorsouv_1[0u] < 0.75f);
                    }
                    let _e2987 = phi_3290_;
                    phi_3296_ = _e2987;
                    if _e2987 {
                        phi_3296_ = (castTorsouv_1[1u] > 0.5f);
                    }
                    let _e2992 = phi_3296_;
                    if _e2992 {
                        fitted[1u] = mix(fitted[1u], (castTorsoposition_1[1u] + (0.067f * tail_1)), tail_1);
                        fitted[0u] = (fitted[0u] * (1f - (0.19f * tail_1)));
                        fitted[2u] = (fitted[2u] - (0.02f * tail_1));
                        fastened = tail_1;
                    } else {
                        let vent: f32 = ((smoothstep(0.362f, 0.475f, -(castTorsoposition_1[1u])) * (1f - front_1)) * (1f - smoothstep(0.001f, 0.116f, abs(castTorsoposition_1[0u]))));
                        let edge: f32 = (front_1 * (1f - smoothstep(0.052f, 0.156f, abs(castTorsoposition_1[0u]))));
                        let loose: f32 = (tail_1 * edge);
                        overcoat = (smoothstep(0.182f, 0.355f, -(castTorsoposition_1[1u])) * (0.35f + (0.65f * coat_1)));
                        let hip: f32 = ((overcoat * smoothstep(0.092f, 0.177f, abs(castTorsoposition_1[0u]))) * (1f - smoothstep(0.383f, 0.471f, -(castTorsoposition_1[1u]))));
                        fitted[0u] = (fitted[0u] + ((hand * hip) * (0.005f + (0.013f * max(0f, load)))));
                        fitted[0u] = (fitted[0u] + ((((hand * 0.005f) * (1f - coat_1)) * tail_1) * smoothstep(0.124f, 0.191f, abs(castTorsoposition_1[0u]))));
                        fitted[2u] = (fitted[2u] - ((overcoat * (1f - front_1)) * 0.004f));
                        let bits: vec3<f32> = floor((vec3<f32>(16777216f, 262144f, 8192f) * abs(castTorsoelbowFlex_1[3u])));
                        let _e3102 = bits;
                        let motion: vec3<f32> = (((_e3102 - (floor((_e3102 / vec3<f32>(64f, 32f, 32f))) * vec3<f32>(64f, 32f, 32f))) - vec3<f32>(32f, 16f, 16f)) / vec3<f32>(31f, 15f, 15f));
                        let back_3: f32 = smoothstep(0.006f, 0.142f, -(castTorsoposition_1[2u]));
                        let free: f32 = (coat_1 * smoothstep(0.231f, 0.475f, -(castTorsoposition_1[1u])));
                        let leaf: f32 = (coat_1 * smoothstep(0.326f, 0.481f, -(castTorsoposition_1[1u])));
                        let split: f32 = mix(((smoothstep(-0.099f, 0.099f, castTorsoposition_1[0u]) * 2f) - 1f), hand, vent);
                        let leg_1: f32 = mix(castTorsostride_1[1u], castTorsostride_1[3u], (0.5f + (0.5f * split)));
                        let lag: f32 = (split * ((((0.71f * twist) + (0.24f * lead)) + (0.67f * motion[0u])) - (0.45f * motion[1u])));
                        let flare_1: f32 = (leaf * ((0.48f * motion[0u]) + (0.78f * motion[1u])));
                        let lift_2: f32 = clamp((leg_1 - 0.18f), -0.8f, 0.82f);
                        fitted[1u] = (fitted[1u] - ((tail_1 * coat_1) * ((0.119f + (0.021f * (1f - front_1))) - (0.024f * edge))));
                        fitted[1u] = (fitted[1u] + ((loose * (0.011f + (0.037f * wind))) + ((vent * coat_1) * (0.014f + (0.01f * lag)))));
                        fitted[0u] = (fitted[0u] + (hand * ((loose * (0.014f + (0.032f * wind))) + ((vent * coat_1) * (0.013f + (0.007f * wind))))));
                        fitted[0u] = (fitted[0u] + (tail_1 * (((0.058f * coat_1) * castTorsoposition_1[0u]) + (0.006f * lead))));
                        fitted[2u] = (fitted[2u] + (loose * (0.029f - (0.022f * wind))));
                        fitted[0u] = (fitted[0u] + ((free * (((-0.173f * castTorsoposition_1[0u]) + (0.011f * twist)) + (0.004f * lead))) + (0.026f * flare_1)));
                        fitted[2u] = (fitted[2u] - (free * (((0.004f * back_3) + (0.016f * front_1)) + 0.004f)));
                        fitted[2u] = (fitted[2u] + (leaf * (((((0.018f * lift_2) + (0.026f * lag)) - (0.041f * motion[2u])) * back_3) + ((0.027f * motion[1u]) * split))));
                        fitted[1u] = (fitted[1u] + (leaf * ((((((0.032f * lift_2) + (0.017f * lag)) - 0.014f) * back_3) + (0.022f * motion[2u])) + (0.009f * lag))));
                        let flute: f32 = (((abs(castTorsoposition_1[0u]) - 0.092f) + (0.214f * (castTorsoposition_1[1u] + 0.48f))) + (0.034f * lag));
                        param_23 = (53f * flute);
                        let _e3330 = castTorsotuckEdgef1_((&param_23));
                        let fold_1: vec2<f32> = _e3330;
                        let depth_1: f32 = ((free * back_3) * (0.024f - (0.009f * clamp(lag, -1f, 1f))));
                        fitted[2u] = (fitted[2u] - (depth_1 * fold_1[0u]));
                        let _e3360 = (clothSlope.xy + ((vec2<f32>(hand, 0.214f) * castTorsonormal_1[2u]) * ((53f * depth_1) * fold_1[1u])));
                        clothSlope = vec3<f32>(_e3360.x, _e3360.y, clothSlope.z);
                        occlusion = (occlusion + ((18f * depth_1) * fold_1[0u]));
                        let gather: f32 = ((((castTorsoposition_1[1u] + 0.328f) + (0.54f * castTorsoposition_1[2u])) - (0.038f * lag)) + (0.034f * lift_2));
                        param_24 = (41f * gather);
                        let _e3388 = castTorsotuckEdgef1_((&param_24));
                        let sideRoll: vec2<f32> = _e3388;
                        let seam: f32 = (tail_1 * smoothstep(0.098f, 0.185f, abs(castTorsoposition_1[0u])));
                        fitted[0u] = (fitted[0u] + ((hand * seam) * ((0.015f * sideRoll[0u]) - 0.007f)));
                        let _e3420 = (clothSlope.yz - ((vec2<f32>(1f, 0.54f) * ((castTorsonormal_1[0u] * hand) * seam)) * (0.615f * sideRoll[1u])));
                        clothSlope = vec3<f32>(clothSlope.x, _e3420.x, _e3420.y);
                        occlusion = (occlusion + ((0.31f * seam) * sideRoll[0u]));
                        clothSlope[0u] = (clothSlope[0u] + (((castTorsonormal_1[2u] * hand) * loose) * (0.41f - (0.27f * wind))));
                        occlusion = (occlusion + ((loose * (0.12f - (0.1f * wind))) - ((0.23f * vent) * coat_1)));
                    }
                } else {
                    if (cut_1 < select(-0.139f, -0.035f, (castTorsoelbowFlex_1[2u] == 3f))) {
                        let _e3466 = castTorsoposition_1[1u];
                        if (castTorsoelbowFlex_1[2u] == 3f) {
                            local_5 = 0.444f;
                        } else {
                            local_5 = select(0.431f, 0.389f, (knit > 0f));
                        }
                        let d_2: f32 = (-(_e3466) - local_5);
                        let seat: f32 = smoothstep(-0.158f, -0.011f, d_2);
                        let rim: f32 = smoothstep(-0.014f, 0.001f, d_2);
                        let roll_1: f32 = (1f - smoothstep(0.004f, 0.068f, abs((d_2 + 0.047f))));
                        let welt: f32 = (1f - smoothstep(0.002f, 0.012f, abs((d_2 - 0.009f))));
                        let axis_1: vec2<f32> = normalize((castTorsoposition_1.xz * vec2<f32>(1f, 1.24f)));
                        let edge_1: f32 = smoothstep(0.054f, 0.084f, d_2);
                        band_1 = (axis_1 * (((((vec2<f32>(0.148f, 0.118f) + vec2((0.007f * rim))) + vec2((0.003f * welt))) + vec2((0.011f * knit))) + vec2(((0.016f + (0.003f * knit)) * roll_1))) - vec2((0.016f * edge_1))));
                        band_1[1u] = (band_1[1u] - (0.013f - (0.005f * knit)));
                        let creaseHeight: f32 = (smoothstep(-0.171f, -0.095f, d_2) * (1f - smoothstep(-0.09f, 0.005f, d_2)));
                        band_1[1u] = (band_1[1u] + ((0.021f * back_1) * creaseHeight));
                        band_1[0u] = (band_1[0u] - (((castTorsoposition_1[0u] * 0.067f) * flank_2) * creaseHeight));
                        if (knit > 0f) {
                            let bias_3: f32 = (((d_2 + 0.061f) + (((0.137f + (0.089f * lead)) - (0.16f * twist)) * castTorsoposition_1[0u])) + (0.021f * rise_1));
                            param_25 = (49f * bias_3);
                            let _e3572 = castTorsotuckEdgef1_((&param_25));
                            let gather_1: vec2<f32> = _e3572;
                            let rear: f32 = (1f - front_1);
                            let rib: f32 = (smoothstep(-0.093f, -0.006f, d_2) * (1f - smoothstep(0.005f, 0.065f, d_2)));
                            let ease_2: f32 = (1f - smoothstep(0.004f, 0.063f, d_2));
                            band_1 = (band_1 + (axis_1 * vec2<f32>(((-0.007f * rib) + (0.008f * gather_1[0u])), ((-(rear) * ((0.021f * ease_2) + (0.006f * rib))) + (0.012f * gather_1[0u])))));
                            band_1[1u] = (band_1[1u] + ((rear * 0.006f) * ease_2));
                            clothSlope[1u] = (clothSlope[1u] + ((gather_1[1u] * dot(castTorsonormal_1.xz, (axis_1 * vec2<f32>(0.392f, 0.588f)))) * seat));
                            occlusion = (occlusion + ((0.29f * gather_1[0u]) * seat));
                        }
                        let turn_1: f32 = smoothstep(0.028f, 0.073f, (d_2 + (0.008f * front_1)));
                        band_1 = (band_1 * (1f - (0.124f * turn_1)));
                        let _e3651 = mix(fitted.xz, band_1, vec2(seat));
                        fitted = vec3<f32>(_e3651.x, fitted.y, _e3651.y);
                        fitted[1u] = mix(fitted[1u], ((((-0.362f - (0.817f * d_2)) - (0.003f * side_4)) - (0.005f * front_1)) - (0.004f * knit)), seat);
                        occlusion = (occlusion * (((1f + (0.16f * roll_1)) - (0.39f * (1f - smoothstep(0.002f, 0.015f, abs((d_2 + 0.007f)))))) + (0.19f * welt)));
                        waistband = d_2;
                        fastened = seat;
                    }
                }
            }
            let _e3693 = (castTorsoanchor_1[3u] == 0f);
            phi_4097_ = _e3693;
            if _e3693 {
                phi_4097_ = (castTorsoanchor_1[2u] < 0f);
            }
            let _e3698 = phi_4097_;
            phi_4103_ = _e3698;
            if _e3698 {
                phi_4103_ = (castTorsoanchor_1[0u] == 0f);
            }
            let _e3703 = phi_4103_;
            phi_4109_ = _e3703;
            if _e3703 {
                phi_4109_ = (castTorsoanchor_1[1u] == 0f);
            }
            let _e3708 = phi_4109_;
            if _e3708 {
                side_5 = sign(castTorsoposition_1[0u]);
                let _e3718 = floor((castTorsoelbowFlex_1[1u] / select(512f, 16f, (side_5 < 0f))));
                pull_2 = (((1.25f * (_e3718 - (floor((_e3718 / 32f)) * 32f))) / 31f) - 0.25f);
                if (castTorsoelbowFlex_1[0u] > 0f) {
                    local_6 = (0.001f * (floor((castTorsoelbowFlex_1[0u] / 262144f)) - 32f));
                } else {
                    local_6 = 0f;
                }
                pitch_1 = local_6;
                pin = (-(castTorsoanchor_1[2u]) / 0.036f);
                fitted = mix(fitted, (castTorsoposition_1 + vec3<f32>(((-0.012f * side_5) * pull_2), (pitch_1 + (0.044f * pull_2)), (0.038f * pull_2))), vec3(pin));
                clothSlope = (clothSlope * (1f - pin));
            } else {
                if (castTorsoanchor_1[3u] == 0f) {
                    if (castTorsoelbowFlex_1[2u] == 4f) {
                        let _e3768 = castTorsoelbowFlex_1[1u];
                        local_7 = smoothstep(0.313f, 0.535f, (_e3768 - (floor((_e3768 / 2f)) * 2f)));
                    } else {
                        local_7 = (cut_1 + 1.22f);
                    }
                    let unfold: f32 = local_7;
                    let _e3777 = hood;
                    if _e3777 {
                        local_8 = vec3<f32>((0.59f * castTorsoposition_1[0u]), (0.81f * (castTorsoposition_1[1u] - 0.021f)), (0.61f * castTorsoposition_1[2u]));
                    } else {
                        local_8 = castTorsoanchor_1.xyz;
                    }
                    let stow: vec3<f32> = local_8;
                    fitted = (fitted + ((castTorsoanchor_1.xyz * unfold) - stow));
                }
            }
        }
    }
    let _e3803 = (abs(castTorsostride_1[0u]) <= 1f);
    phi_4233_ = _e3803;
    if _e3803 {
        phi_4233_ = (castTorsoanchor_1[3u] > 0f);
    }
    let _e3808 = phi_4233_;
    phi_4240_ = _e3808;
    if _e3808 {
        phi_4240_ = (dot(castTorsostride_1, castTorsostride_1) > 0f);
    }
    let _e3814 = phi_4240_;
    if _e3814 {
        belt = vec3<f32>(castTorsoyokeX_1[1u], castTorsoyokeY_1[1u], castTorsoyokeZ_1[1u]);
        forward = vec3<f32>(castTorsoyokeX_1[2u], castTorsoyokeY_1[2u], castTorsoyokeZ_1[2u]);
        bend = clamp(-(belt[2u]), 0f, 1f);
        front_2 = smoothstep(-0.12f, 0.139f, castTorsoposition_1[2u]);
        hang_1 = ((smoothstep(0.234f, 0.549f, -(castTorsoposition_1[1u])) * bend) * (1f - fastened));
        fitted[1u] = (fitted[1u] + (hang_1 * ((0.092f - (0.082f * front_2)) - (0.035f * smoothstep(0.033f, 0.155f, abs(castTorsoposition_1[0u]))))));
        fitted[2u] = (fitted[2u] + (hang_1 * (0.008f - (0.017f * front_2))));
        cover = (((max(fastened, overcoat) * (1f - front_2)) * smoothstep(0.22f, 0.72f, bend)) * (1f - smoothstep(0.365f, 0.452f, -(castTorsoposition_1[1u]))));
        fitted[1u] = (fitted[1u] + (0.014f * cover));
        fitted[2u] = (fitted[2u] - ((0.011f + (0.009f * overcoat)) * cover));
        pin_1 = castTorsoanchor_1[3u];
        arch_2 = ((4f * pin_1) * (1f - pin_1));
        sweep = ((((vec3<f32>(0f, 1f, 0f) - belt) * (0.033f + (0.022f * front_2))) + (((forward * ((0.082f * front_2) - 0.038f)) + vec3<f32>(0f, 0f, (0.019f * front_2))) * bend)) * (arch_2 * (1f - (0.73f * fastened))));
        panel = (castTorsoanchor_1.xyz + (fitted - castTorsoposition_1));
        slide = (((overcoat * smoothstep(0.186f, 0.292f, -(castTorsoposition_1[1u]))) * smoothstep(0.051f, 0.163f, abs(castTorsoposition_1[0u]))) * smoothstep(-0.114f, -0.043f, castTorsoposition_1[2u]));
        right = vec3<f32>(castTorsoyokeX_1[0u], castTorsoyokeY_1[0u], castTorsoyokeZ_1[0u]);
        where_ = panel;
        sternum = vec2<f32>(0f, 0f);
        if ((overcoat > 0f) || (looseTop > 0f)) {
            origin = vec3<f32>(castTorsoyokeX_1[3u], castTorsoyokeY_1[3u], castTorsoyokeZ_1[3u]);
            u = cross(belt, forward);
            let _e3974 = u;
            let _e3977 = cross(forward, right);
            let _e3980 = cross(right, belt);
            inverseBelt = (transpose(mat3x3<f32>(vec3<f32>(_e3974.x, _e3974.y, _e3974.z), vec3<f32>(_e3977.x, _e3977.y, _e3977.z), vec3<f32>(_e3980.x, _e3980.y, _e3980.z))) * (1f / dot(right, u)));
            sternum = -((inverseBelt * origin).xz);
            where_ = ((panel * pin_1) + (inverseBelt * (((fitted - origin) * (1f - pin_1)) + sweep)));
        }
        if (overcoat > 0f) {
            height = (where_[1u] + 0.45f);
            width = clamp((where_[0u] / 0.174f), -1f, 1f);
            arc = ((0.155f * sqrt((1f - (width * width)))) * (1f - (0.21f * smoothstep(0.043f, 0.151f, height))));
            pad = ((where_[2u] + 0.018f) + arc);
            seat_1 = (((smoothstep(0.134f, 0.223f, -(castTorsoposition_1[1u])) * smoothstep(0.034f, 0.112f, -(castTorsoposition_1[2u]))) * (1f - smoothstep(0.137f, 0.222f, height))) * smoothstep(-0.118f, -0.018f, height));
            push_1 = (seat_1 * min(0.078f, (0.5f * (pad + sqrt(((pad * pad) + 0.000074f))))));
            sweep = (sweep - (forward * push_1));
            panel = (panel + (clamp((where_ - panel), vec3<f32>(-0.081f, -0.081f, -0.081f), vec3<f32>(0.081f, 0.081f, 0.081f)) * slide));
        }
        param_26 = panel;
        param_27 = overcoat;
        let _e4086 = castTorsodrapevf3f1_((&param_26), (&param_27));
        contact = _e4086;
        if (looseTop > 0f) {
            hip_1 = (where_ + ((contact.xyz * pin_1) * contact[3u]));
            height_1 = (hip_1[1u] + 0.45f);
            arc_1 = (height_1 - 0.117f);
            radius_1 = sqrt(((arc_1 * arc_1) + 0.0016f));
            reach = (1.16f * (arc_1 + radius_1));
            crossSection = ((hip_1.xz + vec2<f32>(0f, 0.015f)) - (sternum * reach));
            span_2 = length((crossSection * vec2<f32>(1f, 1.17f)));
            t_3 = clamp(((height_1 - 0.034f) / 0.115f), 0f, 1f);
            rim_1 = ((0.153f - (((0.016f * t_3) * t_3) * (3f - (2f * t_3)))) + (0.005f * front_2));
            gap_1 = (rim_1 - span_2);
            outer = (smoothstep(0.04f, 0.134f, abs(hip_1[0u])) * (1f - smoothstep(-0.016f, 0.069f, height_1)));
            tuck_2 = (((0.57f + (0.31f * smoothstep(0.009f, 0.13f, height_1))) * (1f - (0.83f * front_2))) * (1f - outer));
            push_2 = clamp((max(gap_1, (tuck_2 * gap_1)) + (outer * (0.007f + (0.011f * smoothstep(0.021f, 0.097f, -(hip_1[2u])))))), -0.053f, 0.05f);
            shape_1 = (looseTop * (1f - smoothstep(0.168f, 0.262f, height_1)));
            side_6 = (crossSection / vec2(max(span_2, 0.085f)));
            sweep = (sweep + (((right * side_6[0u]) + (forward * side_6[1u])) * (shape_1 * push_2)));
            slope_3 = (((dot(sternum, side_6) * reach) / radius_1) - ((0.835f * t_3) * (1f - t_3)));
            clothSlope = (clothSlope - (belt * (((slope_3 * shape_1) * dot(castTorsonormal_1.xz, side_6)) * (0.42f + (0.38f * tuck_2)))));
        }
        contact[3u] = (contact[3u] * (1f - (0.84f * fastened)));
        if (slide > 0f) {
            let _e4238 = right;
            let _e4239 = belt;
            let _e4240 = forward;
            sweep = (sweep + ((mat3x3<f32>(vec3<f32>(_e4238.x, _e4238.y, _e4238.z), vec3<f32>(_e4239.x, _e4239.y, _e4239.z), vec3<f32>(_e4240.x, _e4240.y, _e4240.z)) * contact.xyz) * min(0.064f, ((contact[3u] * slide) * (1f - pin_1)))));
        }
        let _e4270 = (castTorsoelbowFlex_1[2u] == 4f);
        phi_4789_ = _e4270;
        if _e4270 {
            let _e4272 = castTorsoelbowFlex_1[1u];
            phi_4789_ = ((_e4272 - (floor((_e4272 / 2f)) * 2f)) < 0.321f);
        }
        let _e4279 = phi_4789_;
        phi_4795_ = _e4279;
        if _e4279 {
            phi_4795_ = (castTorsoposition_1[2u] < 0.016f);
        }
        let _e4284 = phi_4795_;
        if _e4284 {
            up_2 = cross(forward, vec3<f32>(castTorsoyokeX_1[0u], castTorsoyokeY_1[0u], castTorsoyokeZ_1[0u]));
            up_2 = (up_2 / vec3(dot(up_2, belt)));
            origin_1 = vec3<f32>(castTorsoyokeX_1[3u], castTorsoyokeY_1[3u], castTorsoyokeZ_1[3u]);
            height_2 = (0.45f - dot(up_2, origin_1));
            rest = (height_2 + dot(up_2, vec3<f32>(castTorsoposition_1[0u], 0f, castTorsoposition_1[2u])));
            fall = mix(rest, 0.089f, (-(castTorsoposition_1[1u]) * 2.5f));
            level = (mix((height_2 + dot(up_2, fitted)), ((((0.45f + castTorsoanchor_1[1u]) + fitted[1u]) - castTorsoposition_1[1u]) + (contact[1u] * contact[3u])), pin_1) + dot(up_2, sweep));
            back_4 = (1f - smoothstep(-0.112f, 0.016f, castTorsoposition_1[2u]));
            run = ((back_4 * smoothstep(0.038f, 0.169f, -(castTorsoposition_1[1u]))) * (1f - smoothstep(0.32f, 0.401f, -(castTorsoposition_1[1u]))));
            sweep = (sweep + (belt * (run * clamp((fall - level), 0f, 0.095f))));
        }
    }
    castTorsovMapUv = castTorsouv_1;
    let _e4381 = (castTorsostride_1[0u] > 1f);
    phi_4915_ = _e4381;
    if _e4381 {
        phi_4915_ = (castTorsostride_1[0u] < 96f);
    }
    let _e4386 = phi_4915_;
    phi_4922_ = _e4386;
    if _e4386 {
        phi_4922_ = (castTorsovMapUv[0u] < 0.5f);
    }
    let _e4391 = phi_4922_;
    if _e4391 {
        castTorsovMapUv[0u] = (castTorsovMapUv[0u] + 0.5f);
        castTorsovMapUv[1u] = (castTorsovMapUv[1u] + ((0.091f * smoothstep(0f, 0.083f, castTorsoposition_1[2u])) * (1f - smoothstep(0.12f, 0.27f, abs(castTorsoposition_1[1u])))));
    }
    param_28 = castTorsovMapUv;
    let _e4411 = castTorsoyardagevf2_((&param_28));
    castTorsovMapUv = _e4411;
    castTorsovColor = (castTorsocolor_1 * castTorsoinstanceColor_1);
    if (castTorsoanchor_1[3u] < 0f) {
        castTorsovColor = (castTorsovColor * (1f + ((0.46f * castTorsoanchor_1[3u]) * smoothstep(0.14f, 0.92f, (-(sign(castTorsoyokeY_1[3u])) * normalize(castTorsoposition_1.xz).x)))));
    }
    objectNormal = castTorsonormal_1;
    if (castTorsoelbowFlex_1[2u] != 0f) {
        objectNormal = normalize((objectNormal + clothSlope));
    }
    if (bendRate != 0f) {
        let lever: vec2<f32> = vec2<f32>(castTorsoposition_1[2u], (-(castTorsoposition_1[1u]) - 0.305f));
        let gradient: vec2<f32> = (vec2<f32>(-0.950796f, 0.309816f) * bendRate);
        let area: f32 = max(0.18f, (1f + dot(lever, gradient)));
        let _e4469 = (objectNormal.yz - (gradient * (dot(lever, objectNormal.yz) / area)));
        objectNormal = vec3<f32>(objectNormal.x, _e4469.x, _e4469.y);
    }
    let _e4478 = (hinge * objectNormal.yz);
    objectNormal = vec3<f32>(objectNormal.x, _e4478.x, _e4478.y);
    if (castTorsostride_1[0u] < -1f) {
        objectNormal = normalize((objectNormal + (clothSlope * objectNormal[1u])));
    }
    if (castTorsostride_1[0u] > 1f) {
        let _e4499 = (castTorsostride_1[2u] != 0f);
        phi_5054_ = _e4499;
        if _e4499 {
            phi_5054_ = (castTorsoposition_1[1u] < 0.206f);
        }
        let _e4504 = phi_5054_;
        if _e4504 {
            local_9 = castTorsobloodCoord_1;
        } else {
            local_9 = normalize((objectNormal + clothSlope));
        }
        objectNormal = local_9;
    }
    if (castTorsoanchor_1[3u] < 0f) {
        let _e4514 = castTorsosleeveStation();
        let station_2: vec2<f32> = _e4514;
        let side_7: f32 = sign(castTorsoyokeY_1[3u]);
        let up_3: f32 = (side_7 * station_2[0u]);
        let cap: vec3<f32> = vec3<f32>((station_2[0u] * (1f + (0.68f * min(up_3, 0f)))), (-0.52f - (0.47f * max(0f, -(up_3)))), (0.91f * station_2[1u]));
        n_2 = mix(objectNormal, normalize(cap), vec3(smoothstep(0.07f, 0.91f, -(castTorsoanchor_1[3u]))));
        let _e4547 = station_2;
        let _e4549 = castTorsoanchor_1[3u];
        param_29 = station_2;
        param_30 = side_7;
        param_31 = (1f + _e4549);
        let _e4553 = castTorsosleeveFoldvf2f1f1_((&param_29), (&param_30), (&param_31));
        let _e4559 = (n_2.xz + (_e4547 * (76f * _e4553.y)));
        n_2 = vec3<f32>(_e4559.x, n_2.y, _e4559.y);
        let _e4565 = castTorsoshoulderBlend();
        let _e4566 = n_2;
        param_32 = _e4565;
        param_33 = normalize(_e4566);
        let _e4568 = castTorsoshoulderTurnvf4vf3_((&param_32), (&param_33));
        objectNormal = _e4568;
    }
    let _e4571 = (castTorsoanchor_1[3u] > 0f);
    phi_5146_ = _e4571;
    if _e4571 {
        phi_5146_ = (castTorsoanchor_1[3u] <= 1f);
    }
    let _e4576 = phi_5146_;
    if _e4576 {
        if (contact[3u] > 0.002f) {
            outward = normalize((castTorsoposition_1 * vec3<f32>(1f, 0f, 1.42f)));
            lift_3 = (0.82f * smoothstep(0.002f, 0.039f, contact[3u]));
            objectNormal = normalize((objectNormal + ((contact.xyz - outward) * (lift_3 * dot(objectNormal, outward)))));
        }
        let _e4601 = castTorsoyokeX_1.xyz;
        let _e4603 = castTorsoyokeY_1.xyz;
        let _e4605 = castTorsoyokeZ_1.xyz;
        m_2 = transpose(mat3x3<f32>(vec3<f32>(_e4601.x, _e4601.y, _e4601.z), vec3<f32>(_e4603.x, _e4603.y, _e4603.z), vec3<f32>(_e4605.x, _e4605.y, _e4605.z)));
        let _e4621 = m_2[0];
        let _e4623 = m_2[0];
        let _e4626 = m_2[1];
        let _e4628 = m_2[1];
        let _e4631 = m_2[2];
        let _e4633 = m_2[2];
        lengths = vec3<f32>(dot(_e4621, _e4623), dot(_e4626, _e4628), dot(_e4631, _e4633));
        lockWeight = castTorsoanchor_1[3u];
        let _e4640 = (castTorsostride_1[0u] > 1f);
        phi_5225_ = _e4640;
        if _e4640 {
            phi_5225_ = (castTorsostride_1[2u] != 0f);
        }
        let _e4645 = phi_5225_;
        if _e4645 {
            lockWeight = (1f - smoothstep(0f, (0.139f - (0.66f * castTorsoanchor_1[2u])), abs(fitted[1u])));
        }
        if (castTorsostride_1[0u] > 1f) {
            param_34 = m_2;
            let _e4659 = castTorsoclothCofactormf33_((&param_34));
            local_10 = (_e4659 * objectNormal);
        } else {
            local_10 = (m_2 * (objectNormal / lengths));
        }
        raised = local_10;
        objectNormal = normalize(mix(objectNormal, normalize(raised), vec3(lockWeight)));
    }
    let _e4675 = castTorsoaxisA_1;
    let _e4676 = castTorsoaxisB_1;
    let _e4677 = castTorsoaxisC_1;
    let _e4678 = castTorsocenter_2;
    let _e4699 = mat4x4<f32>(vec4<f32>(_e4675.x, _e4675.y, _e4675.z, _e4675.w), vec4<f32>(_e4676.x, _e4676.y, _e4676.z, _e4676.w), vec4<f32>(_e4677.x, _e4677.y, _e4677.z, _e4677.w), vec4<f32>(_e4678.x, _e4678.y, _e4678.z, _e4678.w));
    let axis_2: mat3x3<f32> = mat3x3<f32>(_e4699[0].xyz, _e4699[1].xyz, _e4699[2].xyz);
    let _e4707 = axis_2;
    let _e4708 = objectNormal;
    let _e4710 = axis_2[0];
    let _e4712 = axis_2[0];
    let _e4715 = axis_2[1];
    let _e4717 = axis_2[1];
    let _e4720 = axis_2[2];
    let _e4722 = axis_2[2];
    transformedNormal = (_e4707 * (_e4708 / vec3<f32>(dot(_e4710, _e4712), dot(_e4715, _e4717), dot(_e4720, _e4722))));
    if (castTorsostride_1[0u] > 1f) {
        let _e4730 = castTorsoaxisA_1;
        let _e4731 = castTorsoaxisB_1;
        let _e4732 = castTorsoaxisC_1;
        let _e4733 = castTorsocenter_2;
        let _e4754 = mat4x4<f32>(vec4<f32>(_e4730.x, _e4730.y, _e4730.z, _e4730.w), vec4<f32>(_e4731.x, _e4731.y, _e4731.z, _e4731.w), vec4<f32>(_e4732.x, _e4732.y, _e4732.z, _e4732.w), vec4<f32>(_e4733.x, _e4733.y, _e4733.z, _e4733.w));
        param_35 = mat3x3<f32>(_e4754[0].xyz, _e4754[1].xyz, _e4754[2].xyz);
        let _e4762 = castTorsoclothCofactormf33_((&param_35));
        transformedNormal = (_e4762 * objectNormal);
    }
    transformed = castTorsoposition_1;
    if (castTorsoelbowFlex_1[2u] < 0f) {
        transformed = fitted;
    }
    let _e4772 = (castTorsoanchor_1[3u] == 0f);
    phi_5394_ = _e4772;
    if _e4772 {
        let _e4775 = (castTorsoelbowFlex_1[2u] < 0f);
        phi_5393_ = _e4775;
        if !(_e4775) {
            let _e4779 = (castTorsoelbowFlex_1[3u] == 0f);
            phi_5392_ = _e4779;
            if _e4779 {
                phi_5392_ = (abs(castTorsoyokeY_1[3u]) > 65535f);
            }
            phi_5393_ = phi_5392_;
        }
        phi_5394_ = phi_5393_;
    }
    let _e4789 = phi_5394_;
    if _e4789 {
        transformed = (transformed + castTorsoanchor_1.xyz);
    }
    let _e4799 = ((hinge * (transformed.yz + vec2<f32>(0.305f, 0f))) - vec2<f32>(0.305f, 0f));
    transformed = vec3<f32>(transformed.x, _e4799.x, _e4799.y);
    let _e4808 = (abs(castTorsostride_1[0u]) > 1f);
    phi_5422_ = _e4808;
    if !(_e4808) {
        let _e4811 = castTorsoelbowFlex_1[2u];
        let _e4813 = bareArm;
        phi_5422_ = ((_e4811 > 0f) && !(_e4813));
    }
    let _e4817 = phi_5422_;
    if _e4817 {
        transformed = fitted;
    }
    if (castTorsoanchor_1[3u] < 0f) {
        let root: f32 = -(castTorsoanchor_1[3u]);
        let tip_1: f32 = (1f - root);
        let side_8: f32 = sign(castTorsoyokeY_1[3u]);
        let _e4830 = castTorsosleeveStation();
        let d_3: vec2<f32> = _e4830;
        let _e4836 = floor((vec3(abs(castTorsoyokeY_1[3u])) / vec3<f32>(1f, 256f, 65536f)));
        const _e4837 = vec3(256f);
        let size_1: vec3<f32> = ((_e4836 - (floor((_e4836 / _e4837)) * _e4837)) / vec3<f32>(144f, 112f, 144f));
        param_36 = d_3;
        param_37 = side_8;
        let _e4845 = castTorsoarmholevf2f1_((&param_36), (&param_37));
        let p_3: vec3<f32> = _e4845;
        let cap_1: vec3<f32> = vec3<f32>(((side_8 * p_3[1u]) * size_1[1u]), ((0.157f - (side_8 * p_3[0u])) * size_1[0u]), (p_3[2u] * size_1[2u]));
        let head: f32 = (side_8 * d_3[0u]);
        let crown_1: f32 = smoothstep(-0.71f, 0.85f, head);
        let ease_3: f32 = (root * tip_1);
        ring = mix(vec3<f32>(fitted[0u], 0f, fitted[2u]), cap_1, vec3(root));
        ring = (ring + (vec3<f32>(d_3[0u], -0.72f, d_3[1u]) * castTorsoanchor_1[2u]));
        let pit_2: f32 = (1f - smoothstep(-0.82f, 0.21f, head));
        let _e4906 = (ring.xz * (1f - (ease_3 * (0.25f + (0.36f * pit_2)))));
        ring = vec3<f32>(_e4906.x, ring.y, _e4906.y);
        ring[1u] = (ring[1u] - (ease_3 * (0.006f + (0.029f * crown_1))));
        param_38 = d_3;
        param_39 = side_8;
        param_40 = tip_1;
        let _e4924 = castTorsosleeveFoldvf2f1f1_((&param_38), (&param_39), (&param_40));
        ring[1u] = (ring[1u] + _e4924.x);
        centre = ((castTorsoyokeY_1.xyz * (1f - (tip_1 * tip_1))) + (vec3<f32>(0f, (fitted[1u] - (0.192f * root)), 0f) * (tip_1 * tip_1)));
        let _e4948 = ease_3;
        let _e4950 = crown_1;
        param_41 = castTorsoyokeX_1;
        param_42 = vec3<f32>(0f, (-(_e4948) * (0.062f + (0.032f * _e4950))), 0f);
        let _e4956 = castTorsoshoulderTurnvf4vf3_((&param_41), (&param_42));
        centre = (centre + _e4956);
        let _e4959 = centre;
        let _e4960 = castTorsoshoulderBlend();
        param_43 = _e4960;
        param_44 = ring;
        let _e4962 = castTorsoshoulderTurnvf4vf3_((&param_43), (&param_44));
        transformed = (_e4959 + _e4962);
    }
    let _e4966 = (castTorsoanchor_1[3u] > 0f);
    phi_5607_ = _e4966;
    if _e4966 {
        phi_5607_ = (castTorsoanchor_1[3u] <= 1f);
    }
    let _e4971 = phi_5607_;
    if _e4971 {
        if (castTorsostride_1[0u] > 1f) {
            local_11 = fitted;
        } else {
            local_11 = ((castTorsoanchor_1.xyz + (fitted - castTorsoposition_1)) + (contact.xyz * contact[3u]));
        }
        let _e4988 = local_11;
        p_4 = vec4<f32>(_e4988.x, _e4988.y, _e4988.z, 1f);
        pin_2 = castTorsoanchor_1[3u];
        if (castTorsostride_1[0u] > 1f) {
            face = clamp(((castTorsoposition_1[2u] - 0.01f) * 10.7f), -1f, 1f);
            bend_1 = (castTorsostride_1[1u] / 255f);
            p_4[1u] = (p_4[1u] * (1f + (bend_1 * ((-0.39f + (0.46f * face)) + (0.34f * max(0f, face))))));
            if (castTorsostride_1[2u] != 0f) {
                pin_2 = (1f - smoothstep(0f, (0.139f - (0.66f * castTorsoanchor_1[2u])), abs(fitted[1u])));
            }
        }
        transformed = (mix(transformed, vec3<f32>(dot(castTorsoyokeX_1, p_4), dot(castTorsoyokeY_1, p_4), dot(castTorsoyokeZ_1, p_4)), vec3(pin_2)) + sweep);
    }
    castTorsotransfer = castTorsobloodCoord_1;
    castTorsowashOut = vec3<f32>(0f, 0f, 0f);
    castTorsopiping = vec2<f32>(0f, 0f);
    castTorsovClothCut = vec4<f32>(0f, 0f, 0f, 0f);
    if (castTorsostride_1[0u] == -1f) {
        castTorsovColor = (castTorsoinstanceColor_1 * castTorsocolor_1[0u]);
    }
    if (castTorsoelbowFlex_1[2u] != 0f) {
        let _e5059 = castTorsofabricAge();
        let age_2: f32 = _e5059;
        let family: f32 = abs(castTorsoelbowFlex_1[2u]);
        let _e5066 = floor((0.5f * castTorsoelbowFlex_1[1u]));
        let panel_1: f32 = (_e5066 - (floor((_e5066 / 8f)) * 8f));
        let lot: f32 = (((37f * floor((((age_2 - 0.04f) * 268.42105f) + 0.5f))) + (13f * panel_1)) + (9f * (family - 1f)));
        let _e5084 = lot;
        let wear_1: f32 = (_e5084 - (floor((_e5084 / 8f)) * 8f));
        let _e5091 = floor((lot / 8f));
        let cut_2: f32 = (_e5091 - (floor((_e5091 / 5f)) * 5f));
        let shift: f32 = fract((lot * 0.007583f));
        let side_9: f32 = select(1f, -1f, (shift < 0.5f));
        let arm: bool = (castTorsoelbowFlex_1[2u] < 0f);
        center_1 = vec2<f32>((0.5f + (0.22f * (shift - 0.5f))), 0.153f);
        axis_3 = vec2<f32>(1f, ((0.26f * shift) - 0.13f));
        strength_1 = 0.64f;
        if (wear_1 == 1f) {
            center_1 = (center_1 + vec2<f32>(0.19f, (0.174f + (0.19f * shift))));
            axis_3 = vec2<f32>(0.81f, -0.59f);
            strength_1 = 0.67f;
        } else {
            if (wear_1 == 2f) {
                center_1 = vec2<f32>((0.211f + (0.157f * shift)), (0.603f + (0.195f * shift)));
                axis_3 = vec2<f32>(-0.636f, -0.772f);
                strength_1 = 0.74f;
            } else {
                if (wear_1 == 6f) {
                    center_1 = vec2<f32>((0.611f + (0.122f * shift)), (0.455f + (0.313f * shift)));
                    axis_3 = vec2<f32>(0.184f, -0.983f);
                    strength_1 = 0.7f;
                } else {
                    if (wear_1 == 3f) {
                        center_1 = vec2<f32>(0.279f, (0.502f + (0.137f * shift)));
                        axis_3 = vec2<f32>(0.315f, -0.949f);
                        strength_1 = 0.94f;
                    } else {
                        if (wear_1 == 4f) {
                            center_1 = vec2<f32>(0.29f, 0.765f);
                            axis_3 = vec2<f32>(-0.81f, -0.587f);
                            strength_1 = 0.52f;
                        } else {
                            if (wear_1 == 5f) {
                                center_1 = vec2<f32>(0.183f, 0.39f);
                                axis_3 = vec2<f32>(0.784f, -0.621f);
                                strength_1 = 0.76f;
                            } else {
                                if (wear_1 == 7f) {
                                    center_1 = vec2<f32>(0.701f, (0.207f + (0.096f * shift)));
                                    axis_3 = vec2<f32>(0.724f, -0.69f);
                                    strength_1 = 0.827f;
                                }
                            }
                        }
                    }
                }
            }
        }
        woven = castTorsotransfer.xy;
        let _e5158 = arm;
        if _e5158 {
            outside = (sign(castTorsoyokeY_1[3u]) * side_9);
            woven = vec2<f32>(((0.5f + (2.31f * castTorsoposition_1[0u])) - (0.46f * castTorsoposition_1[2u])), (0.05f - (1.47f * castTorsoposition_1[1u])));
            center_1 = vec2<f32>(0.47f, (0.097f + (0.74f * shift)));
            axis_3 = vec2<f32>(0.565f, (outside * 0.825f));
            strength_1 = (strength_1 * select(0.27f, 1.24f, (outside > 0f)));
        } else {
            if (side_9 < 0f) {
                woven[0u] = (1f - woven[0u]);
            }
        }
        let d_4: vec2<f32> = ((woven - center_1) * vec2<f32>(1f, 1.31f));
        let scale: f32 = (0.972f + (0.536f * fract((lot * 0.0231f))));
        if (wear_1 < 2f) {
            local_12 = 0.763f;
        } else {
            local_12 = (1.086f + (0.65f * shift));
        }
        let across_1: f32 = local_12;
        let _e5210 = axis_3;
        let _e5216 = vec2<f32>(-(axis_3[1u]), axis_3[0u]);
        let _e5231 = (vec2<f32>(0.543f, 0.175f) + (((mat2x2<f32>(vec2<f32>(_e5210.x, _e5210.y), vec2<f32>(_e5216.x, _e5216.y)) * d_4) * vec2<f32>(1f, across_1)) * scale));
        castTorsotransfer = vec3<f32>(_e5231.x, _e5231.y, castTorsotransfer.z);
        castTorsotransfer[2u] = (castTorsotransfer[2u] * strength_1);
        trim = 0f;
        let _e5242 = arm;
        let _e5244 = hood;
        let _e5246 = (!(_e5242) && !(_e5244));
        phi_6005_ = _e5246;
        if _e5246 {
            phi_6005_ = (castTorsoelbowFlex_1[3u] < 0f);
        }
        let _e5251 = phi_6005_;
        if _e5251 {
            let _e5253 = (family == 4f);
            phi_6017_ = _e5253;
            if _e5253 {
                phi_6017_ = ((panel_1 == 2f) || (cut_2 == 1f));
            }
            let _e5260 = phi_6017_;
            phi_6023_ = _e5260;
            if _e5260 {
                phi_6023_ = (castTorsouv_1[1u] < 0.5f);
            }
            let _e5265 = phi_6023_;
            if _e5265 {
                trim = 1f;
            }
            let _e5266 = family;
            let _e5268 = panel_1;
            let _e5271 = cut_2;
            if (((_e5266 == 1f) && (_e5268 == 0f)) && (_e5271 > 2f)) {
                trim = 2f;
            }
            let _e5275 = (family == 1f);
            phi_6051_ = _e5275;
            if _e5275 {
                let _e5277 = (panel_1 == 7f);
                phi_6050_ = _e5277;
                if !(_e5277) {
                    let _e5279 = panel_1;
                    let _e5281 = cut_2;
                    phi_6050_ = ((_e5279 == 0f) && (_e5281 == 1f));
                }
                phi_6051_ = phi_6050_;
            }
            let _e5287 = phi_6051_;
            if _e5287 {
                trim = 3f;
            }
        }
        let _e5288 = castTorsoposition_1;
        castTorsovClothCut = vec4<f32>(_e5288.x, _e5288.y, _e5288.z, (wear_1 + (8f * trim)));
        let _e5298 = castTorsoelbowFlex_1[3u];
        let _e5300 = family;
        let _e5303 = wear_1;
        if (((_e5298 > 0f) && (_e5300 == 1f)) && (_e5303 >= 2f)) {
            castTorsowashOut = vec3<f32>(vec2<f32>(0.65f, 0.31f).x, vec2<f32>(0.65f, 0.31f).y, castTorsowashOut.z);
        }
        if (castTorsoelbowFlex_1[3u] < 0f) {
            if (family == 1f) {
                local_13 = 0.56f;
            } else {
                local_13 = select(0.88f, 0.52f, (family == 3f));
            }
            castTorsowashOut[1u] = local_13;
            if (family == 1f) {
                castTorsowashOut[0u] = 0.59f;
            }
            let _e5326 = (castTorsoelbowFlex_1[2u] == 2f);
            phi_6108_ = _e5326;
            if _e5326 {
                phi_6108_ = (castTorsoanchor_1[3u] == 0f);
            }
            let _e5331 = phi_6108_;
            phi_6114_ = _e5331;
            if _e5331 {
                phi_6114_ = (castTorsoanchor_1[1u] > 0f);
            }
            let _e5336 = phi_6114_;
            let _e5337 = age_2;
            if (_e5336 && (_e5337 > 0.44f)) {
                castTorsovColor = (castTorsocolor_1 * vec3<f32>(3.25f, 3.22f, 3.36f));
                castTorsowashOut[0u] = 0.47f;
            }
            if (family == 3f) {
                castTorsowashOut[0u] = 0.88f;
                if (castTorsouv_1[1u] < 0.5f) {
                    castTorsovColor = (castTorsovColor * vec3<f32>(0.64935f, 1.31579f, 1.44928f));
                }
            } else {
                if (family == 4f) {
                    castTorsowashOut[0u] = 0.76f;
                    if (castTorsoelbowFlex_1[2u] > 0f) {
                        local_14 = smoothstep(0.416f, 0.461f, -(castTorsoposition_1[1u]));
                    } else {
                        local_14 = smoothstep(0.477f, 0.508f, -(castTorsoposition_1[1u]));
                    }
                    let rib_1: f32 = local_14;
                    castTorsovColor = (castTorsovColor * (1f - (rib_1 * (0.25f + (0.33f * age_2)))));
                }
            }
            let _e5374 = family;
            let _e5376 = age_2;
            let _e5379 = panel_1;
            if (((_e5374 == 1f) && (_e5376 > 0.33f)) && (_e5379 == 0f)) {
                let bind_1: f32 = smoothstep(0.051f, 0.088f, castTorsoposition_1[1u]);
                let raglan: f32 = smoothstep(0.102f, 0.137f, (abs(castTorsoposition_1[0u]) + (0.4f * castTorsoposition_1[1u])));
                if (castTorsoelbowFlex_1[2u] < 0f) {
                    local_15 = 1f;
                } else {
                    local_15 = max(bind_1, (raglan * smoothstep(-0.095f, 0.029f, castTorsoposition_1[1u])));
                }
                let trim_1: f32 = local_15;
                let sleeveDye: vec3<f32> = select(vec3<f32>(0.105f, 0.187f, 0.317f), vec3<f32>(0.26f, 0.062f, 0.082f), vec3((cut_2 > 3f)));
                castTorsovColor = (castTorsovColor * mix(vec3<f32>(1f, 1f, 1f), sleeveDye, vec3(trim_1)));
            }
        }
        if (panel_1 > 0f) {
            let y_1: f32 = castTorsoposition_1[1u];
            let sleeve: bool = (castTorsoelbowFlex_1[2u] < 0f);
            let seam_1: f32 = (abs(castTorsoposition_1[0u]) + (0.49f * y_1));
            let _e5427 = sleeve;
            if _e5427 {
                local_16 = 1f;
            } else {
                local_16 = max(smoothstep(0.063f, 0.096f, y_1), (smoothstep(0.088f, 0.147f, seam_1) * smoothstep(-0.104f, 0.021f, y_1)));
            }
            let raglan_1: f32 = local_16;
            let _e5438 = (family == 2f);
            phi_6279_ = _e5438;
            if _e5438 {
                phi_6279_ = (castTorsoanchor_1[3u] == 0f);
            }
            let _e5443 = phi_6279_;
            phi_6285_ = _e5443;
            if _e5443 {
                phi_6285_ = (castTorsoanchor_1[1u] > 0f);
            }
            let _e5448 = phi_6285_;
            let _e5449 = sleeve;
            let facing_1: f32 = select(0f, 1f, (_e5448 && !(_e5449)));
            let _e5454 = (family == 4f);
            phi_6298_ = _e5454;
            if _e5454 {
                phi_6298_ = (castTorsouv_1[0u] > 0.5f);
            }
            let _e5459 = phi_6298_;
            phi_6304_ = _e5459;
            if _e5459 {
                phi_6304_ = (castTorsouv_1[0u] < 0.75f);
            }
            let _e5464 = phi_6304_;
            phi_6310_ = _e5464;
            if _e5464 {
                phi_6310_ = (castTorsouv_1[1u] > 0.5f);
            }
            let cord: f32 = select(0f, 1f, phi_6310_);
            let chest_1: f32 = smoothstep(-0.134f, -0.066f, (y_1 - (0.102f * abs(castTorsoposition_1[0u]))));
            if (family == 1f) {
                local_17 = 1f;
            } else {
                if (family == 2f) {
                    local_18 = 2.37f;
                } else {
                    local_18 = select(2.12f, 2.07f, (family == 3f));
                }
                local_17 = local_18;
            }
            let depth_2: f32 = local_17;
            let gold: vec3<f32> = (mix(vec3<f32>(0.91f, 0.239f, 0.055f), vec3<f32>(1.08f, 0.508f, 0.149f), vec3(age_2)) * depth_2);
            let rib_2: vec3<f32> = (mix(vec3<f32>(0.086f, 0.101f, 0.138f), vec3<f32>(0.293f, 0.323f, 0.36f), vec3(age_2)) * depth_2);
            if (panel_1 == 1f) {
                castTorsovColor = (mix(castTorsoinstanceColor_1, gold, vec3(max(raglan_1, facing_1))) * castTorsocolor_1[0u]);
                let _e5509 = sleeve;
                let _e5510 = family;
                if (_e5509 && (_e5510 > 1f)) {
                    castTorsovColor = (castTorsovColor * (1f - (0.58f * smoothstep(0.39f, 0.517f, -(y_1)))));
                }
            } else {
                if ((panel_1 == 2f) || (panel_1 == 6f)) {
                    let drape: f32 = ((0.018f * castTorsoposition_1[0u]) + (0.044f * castTorsoposition_1[2u]));
                    castTorsopiping = vec2<f32>(((((y_1 + 0.101f) + (0.047f * age_2)) + drape) + select(0f, 0.019f, sleeve)), select(2f, 1f, (panel_1 == 2f)));
                    let _e5546 = sleeve;
                    let _e5547 = family;
                    if (_e5546 && (_e5547 == 1f)) {
                        castTorsopiping[0u] = (castTorsopiping[0u] + 0.061f);
                    }
                    let _e5554 = hood;
                    if _e5554 {
                        castTorsopiping[1u] = 0f;
                    }
                } else {
                    if (panel_1 == 3f) {
                        castTorsovColor = (mix(castTorsoinstanceColor_1, rib_2, vec3(max(facing_1, raglan_1))) * castTorsocolor_1[0u]);
                    } else {
                        if (panel_1 == 4f) {
                            let _e5570 = sleeve;
                            if _e5570 {
                                local_19 = (0.086f + (0.018f * age_2));
                            } else {
                                local_19 = (0.079f - (0.221f * abs(castTorsoposition_1[0u])));
                            }
                            let rise_2: f32 = local_19;
                            castTorsopiping = vec2<f32>(((y_1 + rise_2) + (0.094f * castTorsoposition_1[2u])), (3f + age_2));
                            if (castTorsoanchor_1[3u] < 0f) {
                                let _e5593 = castTorsosleeveStation();
                                let _e5595 = castTorsoyokeY_1[3u];
                                param_45 = _e5593;
                                param_46 = sign(_e5595);
                                let _e5597 = castTorsoarmholevf2f1_((&param_45), (&param_46));
                                let join: vec3<f32> = _e5597;
                                castTorsopiping[0u] = mix(castTorsopiping[0u], (((join[1u] + 0.079f) - (0.221f * abs(join[0u]))) + (0.094f * join[2u])), smoothstep(0.26f, 0.96f, -(castTorsoanchor_1[3u])));
                            }
                            if (facing_1 > 0f) {
                                castTorsopiping[0u] = 0.12f;
                            }
                            let _e5621 = sleeve;
                            let _e5623 = family;
                            let _e5625 = (!(_e5621) && (_e5623 == 1f));
                            phi_6534_ = _e5625;
                            if _e5625 {
                                phi_6534_ = (castTorsouv_1[0u] > 0.5f);
                            }
                            let _e5630 = phi_6534_;
                            phi_6541_ = _e5630;
                            if _e5630 {
                                phi_6541_ = (castTorsouv_1[1u] < 0.8f);
                            }
                            let _e5635 = phi_6541_;
                            let _e5636 = y_1;
                            if (_e5635 && (_e5636 > 0f)) {
                                castTorsopiping[1u] = 0f;
                            }
                        } else {
                            if (panel_1 == 5f) {
                                let facingDye: vec3<f32> = (mix(vec3<f32>(0.215f, 0.311f, 0.397f), vec3<f32>(0.841f, 0.79f, 0.663f), vec3(age_2)) * depth_2);
                                castTorsovColor = (mix(castTorsoinstanceColor_1, facingDye, vec3(max(facing_1, raglan_1))) * castTorsocolor_1[0u]);
                            } else {
                                if (panel_1 == 7f) {
                                    castTorsovColor = (castTorsovColor * (1f - (0.64f * max(facing_1, select(chest_1, 1f, sleeve)))));
                                }
                            }
                        }
                    }
                }
            }
            let _e5668 = family;
            let _e5670 = panel_1;
            let _e5673 = facing_1;
            let _e5675 = (((_e5668 == 2f) && (_e5670 == 7f)) && (_e5673 > 0f));
            phi_6603_ = _e5675;
            if _e5675 {
                phi_6603_ = (castTorsoelbowFlex_1[3u] < 0f);
            }
            let _e5680 = phi_6603_;
            if _e5680 {
                castTorsovColor = (castTorsocolor_1 * vec3<f32>(1.75f, 1.056f, 0.569f));
                castTorsowashOut[0u] = 0.69f;
            }
            let _e5685 = (family == 3f);
            phi_6620_ = _e5685;
            if _e5685 {
                phi_6620_ = (castTorsoelbowFlex_1[3u] < 0f);
            }
            let _e5690 = phi_6620_;
            if _e5690 {
                castTorsowashOut[0u] = 0.97f;
            }
            if (cord > 0f) {
                castTorsovColor = (vec3<f32>(0.56f, 0.532f, 0.408f) * castTorsocolor_1[0u]);
            }
        }
        let _e5699 = (castTorsoelbowFlex_1[2u] == 2f);
        phi_6642_ = _e5699;
        if !(_e5699) {
            phi_6642_ = (castTorsoelbowFlex_1[2u] == 3f);
        }
        let _e5705 = phi_6642_;
        phi_6648_ = _e5705;
        if _e5705 {
            phi_6648_ = (castTorsouv_1[0u] > 0.5f);
        }
        let _e5710 = phi_6648_;
        phi_6654_ = _e5710;
        if _e5710 {
            phi_6654_ = (castTorsouv_1[0u] < 0.75f);
        }
        let _e5715 = phi_6654_;
        phi_6660_ = _e5715;
        if _e5715 {
            phi_6660_ = (castTorsouv_1[1u] > 0.5f);
        }
        let _e5720 = phi_6660_;
        if _e5720 {
            if (cut_2 < 1f) {
                local_20 = vec3<f32>(0.17f, 0.254f, 0.321f);
            } else {
                if (cut_2 < 2f) {
                    local_21 = vec3<f32>(0.87f, 0.917f, 0.953f);
                } else {
                    if (cut_2 < 3f) {
                        local_22 = vec3<f32>(0.49f, 0.337f, 0.219f);
                    } else {
                        local_22 = select(vec3<f32>(1.21f, 1.12f, 0.894f), vec3<f32>(0.144f, 0.17f, 0.19f), vec3((cut_2 < 4f)));
                    }
                    local_21 = local_22;
                }
                local_20 = local_21;
            }
            cotton = local_20;
            castTorsovColor = ((castTorsocolor_1 * cotton) * (0.81f + (0.33f * age_2)));
        }
        let raised_1: f32 = smoothstep(-0.169f, 0.085f, castTorsoposition_1[1u]);
        let hem_1: f32 = smoothstep(0.251f, 0.474f, (-(castTorsoposition_1[1u]) + ((0.16f * castTorsoposition_1[0u]) * side_9)));
        let faded: f32 = ((0.074f + (0.245f * shift)) * raised_1);
        let soil: f32 = ((0.19f + (0.51f * fract((lot * 0.0933f)))) * hem_1);
        castTorsovColor = (castTorsovColor * (mix(vec3<f32>(1f, 1f, 1f), vec3<f32>(0.68f, 0.427f, 0.257f), vec3(soil)) * (1f + faded)));
        let _e5776 = (castTorsoelbowFlex_1[2u] == 2f);
        phi_6764_ = _e5776;
        if _e5776 {
            phi_6764_ = (castTorsopiping[1u] == 0f);
        }
        let _e5781 = phi_6764_;
        if _e5781 {
            path_1 = (abs(castTorsoposition_1[0u]) + (1.25f * max(0f, (castTorsoposition_1[2u] + 0.036f))));
            castTorsopiping = vec2<f32>(path_1, (-6f + castTorsoposition_1[1u]));
        }
        castTorsovColor = (castTorsovColor * occlusion);
        let _e5799 = waistband;
        let _e5801 = waistband;
        if ((_e5799 < 0.5f) && (_e5801 > -0.156f)) {
            castTorsotransfer = vec3<f32>((castTorsoposition_1[0u] - select(0f, 1f, (family == 4f))), (castTorsoposition_1[2u] + select(0f, 1f, (age_2 < 0.59f))), (-1f - waistband));
        }
        if (castTorsoelbowFlex_1[2u] < 0f) {
            local_23 = 1f;
        } else {
            local_23 = (smoothstep(0.236f, 0.398f, -(castTorsoposition_1[1u])) * clamp((11f * dot(castTorsonormal_1.xz, castTorsoposition_1.xz)), -1f, 1f));
        }
        castTorsowashOut[2u] = local_23;
    }
    castTorsopoint = transformed;
    castTorsosurface = transformedNormal;
    let _e5838 = transformed;
    return;
}

struct castTorsoArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,manchor:vec4f,myokeX:vec4f,myokeY:vec4f,myokeZ:vec4f,mbloodCoord:vec3f,melbowFlex:vec4f,mstride:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mcenter:vec4f}
struct castTorsoResult {mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f,mpoint:vec3f,msurface:vec3f}
fn castTorsoWarp(args:castTorsoArgs)->castTorsoResult{
castTorsoposition_1=args.mposition;
castTorsonormal_1=args.mnormal;
castTorsouv_1=args.muv;
castTorsocolor_1=args.mcolor;
castTorsoinstanceColor_1=args.minstanceColor;
castTorsoanchor_1=args.manchor;
castTorsoyokeX_1=args.myokeX;
castTorsoyokeY_1=args.myokeY;
castTorsoyokeZ_1=args.myokeZ;
castTorsobloodCoord_1=args.mbloodCoord;
castTorsoelbowFlex_1=args.melbowFlex;
castTorsostride_1=args.mstride;
castTorsoaxisA_1=args.maxisA;
castTorsoaxisB_1=args.maxisB;
castTorsoaxisC_1=args.maxisC;
castTorsocenter_2=args.mcenter;
castTorsomain_1();
var value:castTorsoResult;
value.mvMapUv=castTorsovMapUv;
value.mvColor=castTorsovColor;
value.mtransfer=castTorsotransfer;
value.mwashOut=castTorsowashOut;
value.mpiping=castTorsopiping;
value.mvClothCut=castTorsovClothCut;
value.mpoint=castTorsopoint;
value.msurface=castTorsosurface;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castTorsoArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;var bwChannel5=0u;
{ let end=u32(castPose[80u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/14u;
let sampleId=(block%14u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2508u,${farCount(19)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(206982u,${farStart(19)}u,light)+vi);
bwPickedPose=u32(castPose[18u])+id*39u;
bwChannel0=94482u;bwChannel1=96120u;bwChannel2=97212u;bwChannel3=98850u;bwChannel4=200976u;bwChannel5=101307u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[81u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(439u,${Math.ceil(farCount(19)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<84276u);
 bwPickedIndex=castBothU(2212436u+vi);
 bwChannel0=859411u;bwChannel1=904285u;bwChannel2=934201u;bwChannel3=979075u;bwChannel4=2047898u;bwChannel5=1046386u;
}else{
 if(sampleId>=select(2508u,${farCount(19)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(206982u,${farStart(19)}u,light)+sampleId);
 bwChannel0=94482u;bwChannel1=96120u;bwChannel2=97212u;bwChannel3=98850u;bwChannel4=200976u;bwChannel5=101307u;
}
bwPickedPose=u32(castPose[19u])+id*39u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[82u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/25u;
let sampleId=(block%25u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(4680u,${farCount(21)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(243018u,${farStart(21)}u,light)+vi);
bwPickedPose=u32(castPose[20u])+id*39u;
bwChannel0=104745u;bwChannel1=107793u;bwChannel2=109825u;bwChannel3=112873u;bwChannel4=231842u;bwChannel5=117445u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[83u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(602u,${Math.ceil(farCount(21)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<115482u);
 bwPickedIndex=castBothU(2980010u+vi);
 bwChannel0=1148356u;bwChannel1=1210474u;bwChannel2=1251886u;bwChannel3=1314004u;bwChannel4=2752244u;bwChannel5=1407181u;
}else{
 if(sampleId>=select(4680u,${farCount(21)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(243018u,${farStart(21)}u,light)+sampleId);
 bwChannel0=104745u;bwChannel1=107793u;bwChannel2=109825u;bwChannel3=112873u;bwChannel4=231842u;bwChannel5=117445u;
}
bwPickedPose=u32(castPose[21u])+id*39u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[84u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/20u;
let sampleId=(block%20u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(3840u,${farCount(23)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(275682u,${farStart(23)}u,light)+vi);
bwPickedPose=u32(castPose[22u])+id*39u;
bwChannel0=123849u;bwChannel1=126393u;bwChannel2=128089u;bwChannel3=130633u;bwChannel4=266354u;bwChannel5=134449u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[85u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(525u,${Math.ceil(farCount(23)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<100680u);
 bwPickedIndex=castBothU(3688964u+vi);
 bwChannel0=1547746u;bwChannel1=1601698u;bwChannel2=1637666u;bwChannel3=1691618u;bwChannel4=3491140u;bwChannel5=1772546u;
}else{
 if(sampleId>=select(3840u,${farCount(23)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(275682u,${farStart(23)}u,light)+sampleId);
 bwChannel0=123849u;bwChannel1=126393u;bwChannel2=128089u;bwChannel3=130633u;bwChannel4=266354u;bwChannel5=134449u;
}
bwPickedPose=u32(castPose[23u])+id*39u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[86u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/18u;
let sampleId=(block%18u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(3324u,${farCount(25)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(303348u,${farStart(25)}u,light)+vi);
bwPickedPose=u32(castPose[24u])+id*39u;
bwChannel0=139761u;bwChannel1=141927u;bwChannel2=143371u;bwChannel3=145537u;bwChannel4=295406u;bwChannel5=148786u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[87u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(467u,${Math.ceil(farCount(25)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<89664u);
 bwPickedIndex=castBothU(4317314u+vi);
 bwChannel0=1894822u;bwChannel1=1942792u;bwChannel2=1974772u;bwChannel3=2022742u;bwChannel4=4141424u;bwChannel5=2094697u;
}else{
 if(sampleId>=select(3324u,${farCount(25)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(303348u,${farStart(25)}u,light)+sampleId);
 bwChannel0=139761u;bwChannel1=141927u;bwChannel2=143371u;bwChannel3=145537u;bwChannel4=295406u;bwChannel5=148786u;
}
bwPickedPose=u32(castPose[25u])+id*39u;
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
let modelBloodCoord=vec3f(castBothUV(bwChannel4+3u*castId),castBothUV((bwChannel4+1u)+3u*castId),castBothUV((bwChannel4+2u)+3u*castId));
let modelAnchor=vec4f(castBothF(bwChannel5+4u*castId),castBothF((bwChannel5+1u)+4u*castId),castBothF((bwChannel5+2u)+4u*castId),castBothF((bwChannel5+3u)+4u*castId));
let poseStride=castFour(castOffset+19u);
let poseYokeX=castFour(castOffset+23u);
let poseYokeY=castFour(castOffset+27u);
let poseYokeZ=castFour(castOffset+31u);
let poseElbowFlex=castFour(castOffset+35u);
var attributes:castTorsoArgs;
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
attributes.melbowFlex=poseElbowFlex;
attributes.mstride=poseStride;
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
let warped=castTorsoWarp(args);var result:VertexOutput;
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
