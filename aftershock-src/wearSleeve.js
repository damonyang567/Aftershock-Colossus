import {textures as images,surface} from "./outbreak/cast/art/sleeve.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearSleeve_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<private> castSleeveposition_1: vec3<f32>;
var<private> castSleeveelbowFlex_1: vec4<f32>;
var<private> castSleeveanchor_1: vec4<f32>;
var<private> castSleeveyokeX_1: vec4<f32>;
var<private> castSleeveuv_1: vec2<f32>;
var<private> castSleeveaxisA_1: vec4<f32>;
var<private> castSleeveaxisB_1: vec4<f32>;
var<private> castSleeveaxisC_1: vec4<f32>;
var<private> castSleevecenter_2: vec4<f32>;
var<private> castSleeveyokeY_1: vec4<f32>;
var<private> castSleevestride_1: vec4<f32>;
var<private> castSleevevMapUv: vec2<f32>;
var<private> castSleevevColor: vec3<f32>;
var<private> castSleevecolor_1: vec3<f32>;
var<private> castSleeveinstanceColor_1: vec3<f32>;
var<private> castSleevenormal_1: vec3<f32>;
var<private> castSleevebloodCoord_1: vec3<f32>;
var<private> castSleeveyokeZ_1: vec4<f32>;
var<private> castSleevetransfer: vec3<f32>;
var<private> castSleevewashOut: vec3<f32>;
var<private> castSleevepiping: vec2<f32>;
var<private> castSleevevClothCut: vec4<f32>;
var<private> castSleevepoint_1: vec3<f32>;
var<private> castSleevesurface_1: vec3<f32>;


fn castSleevefabricAge() -> f32 {
    var local: f32;
    if (castSleeveelbowFlex_1[2u] > 0f) {
        local = (0.04f + ((0.95f * floor((abs(castSleeveelbowFlex_1[3u]) * 256f))) / 255f));
    } else {
        local = abs(castSleeveelbowFlex_1[3u]);
    }
    return local;
}

fn castSleevearmholevf2f1_(d: ptr<function, vec2<f32>>, side: ptr<function, f32>) -> vec3<f32> {
    var up: f32;
    up = ((*side) * (*d)[0u]);
    return vec3<f32>(((*side) * (((0.156f - (0.015f * up)) - ((0.013f * (*d)[1u]) * (*d)[1u])) - (0.002f * (*d)[1u]))), (((0.069f * up) - 0.009f) + (0.004f * (*d)[1u])), ((0.081f * (*d)[1u]) + ((0.008f * (*d)[1u]) * (*d)[1u])));
}

fn castSleeveclothCofactormf33_(m: ptr<function, mat3x3<f32>>) -> mat3x3<f32> {
    let _e488 = (*m)[1];
    let _e490 = (*m)[2];
    let _e491 = cross(_e488, _e490);
    let _e493 = (*m)[2];
    let _e495 = (*m)[0];
    let _e496 = cross(_e493, _e495);
    let _e498 = (*m)[0];
    let _e500 = (*m)[1];
    let _e501 = cross(_e498, _e500);
    return mat3x3<f32>(vec3<f32>(_e491.x, _e491.y, _e491.z), vec3<f32>(_e496.x, _e496.y, _e496.z), vec3<f32>(_e501.x, _e501.y, _e501.z));
}

fn castSleeveshoulderTurnvf4vf3_(q: ptr<function, vec4<f32>>, p: ptr<function, vec3<f32>>) -> vec3<f32> {
    return ((*p) + (cross((*q).xyz, (cross((*q).xyz, (*p)) + ((*p) * (*q)[3u]))) * 2f));
}

fn castSleeveshoulderBlend() -> vec4<f32> {
    return normalize(mix(vec4<f32>(0f, 0f, 0f, 1f), castSleeveyokeX_1, vec4(-(castSleeveanchor_1[3u]))));
}

fn castSleevetuckEdgef1_(d_1: ptr<function, f32>) -> vec2<f32> {
    var profile: vec2<f32>;
    var slope: vec2<f32>;
    let x: vec2<f32> = vec2<f32>((*d_1), ((1.36f * (*d_1)) - 1.65f));
    profile = (vec2(1f) / (vec2(1f) + (x * x)));
    slope = (((x * -2f) * profile) * profile);
    return vec2<f32>((profile[0u] - (0.72f * profile[1u])), (slope[0u] - (0.9792f * slope[1u])));
}

fn castSleevesleeveFoldvf2f1f1_(station: ptr<function, vec2<f32>>, side_1: ptr<function, f32>, t: ptr<function, f32>) -> vec2<f32> {
    var param: f32;
    let hang: f32 = (((*side_1) * 2f) * ((castSleeveyokeX_1[0u] * castSleeveyokeX_1[1u]) + (castSleeveyokeX_1[2u] * castSleeveyokeX_1[3u])));
    let pit: f32 = (1f - smoothstep(-0.82f, 0.21f, ((*side_1) * (*station)[0u])));
    let slack: f32 = (((pit * (*t)) * (1f - (*t))) * (0.024f + (0.019f * hang)));
    let _e523 = slack;
    param = (24f * ((((*t) - 0.42f) + (0.092f * (*station)[1u])) - (0.074f * hang)));
    let _e534 = castSleevetuckEdgef1_((&param));
    return (_e534 * _e523);
}

fn castSleevesleeveStation() -> vec2<f32> {
    return ((castSleeveanchor_1.xy - vec2<f32>(0.12f, -0.134f)) * 50f);
}

fn castSleeveyardagevf2_(st: ptr<function, vec2<f32>>) -> vec2<f32> {
    var age: f32;
    var cut: f32;
    var middle: vec2<f32>;
    var side_2: f32;
    var age_1: f32;
    var middle_1: vec2<f32>;
    var span: vec2<f32>;
    var phi_476_: bool;
    var phi_489_: bool;
    var phi_490_: bool;
    var phi_554_: bool;
    var phi_565_: bool;
    var phi_578_: bool;
    var phi_584_: bool;
    var phi_597_: bool;
    var phi_603_: bool;
    var phi_619_: bool;
    var phi_620_: bool;
    let _e496 = (castSleeveelbowFlex_1[3u] > 0f);
    phi_476_ = _e496;
    if _e496 {
        phi_476_ = ((*st)[0u] < 0.5f);
    }
    let _e501 = phi_476_;
    phi_490_ = _e501;
    if _e501 {
        let _e504 = (castSleeveelbowFlex_1[2u] == 1f);
        phi_489_ = _e504;
        if !(_e504) {
            phi_489_ = (castSleeveelbowFlex_1[2u] == 4f);
        }
        phi_490_ = phi_489_;
    }
    let _e512 = phi_490_;
    if _e512 {
        let _e513 = castSleevefabricAge();
        age = _e513;
        let _e515 = castSleeveelbowFlex_1[1u];
        cut = (_e515 - (floor((_e515 / 2f)) * 2f));
        middle = select(vec2<f32>(0.375f, 0.25f), vec2<f32>(0.125f, 0.75f), vec2((castSleeveelbowFlex_1[2u] == 1f)));
        side_2 = select(1f, -1f, (age < 0.48f));
        let _e528 = middle;
        let _e529 = (*st);
        let _e530 = middle;
        let _e532 = side_2;
        let _e533 = age;
        let _e537 = cut;
        let _e543 = cut;
        let _e546 = age;
        (*st) = ((_e528 + ((_e529 - _e530) * vec2<f32>((_e532 * (0.783f + (0.129f * _e533))), (0.822f + (0.128f * _e537))))) + vec2<f32>((0.019f * (_e543 - 0.5f)), (0.021f * (_e546 - 0.5f))));
    }
    let _e553 = (castSleeveelbowFlex_1[2u] != 0f);
    phi_554_ = _e553;
    if _e553 {
        phi_554_ = (castSleeveelbowFlex_1[3u] < 0f);
    }
    let _e558 = phi_554_;
    if _e558 {
        let _e561 = (castSleeveelbowFlex_1[2u] == 3f);
        phi_565_ = _e561;
        if _e561 {
            phi_565_ = ((*st)[0u] < 0.5f);
        }
        let _e566 = phi_565_;
        if _e566 {
            return (*st);
        }
        let _e570 = (castSleeveelbowFlex_1[2u] == 2f);
        phi_578_ = _e570;
        if _e570 {
            phi_578_ = ((*st)[0u] < 0.5f);
        }
        let _e575 = phi_578_;
        phi_584_ = _e575;
        if _e575 {
            let _e576 = castSleevefabricAge();
            phi_584_ = (_e576 > 0.44f);
        }
        let _e579 = phi_584_;
        if _e579 {
            return (*st);
        }
        let _e583 = (castSleeveelbowFlex_1[2u] == 2f);
        phi_597_ = _e583;
        if _e583 {
            phi_597_ = (castSleeveanchor_1[3u] == 0f);
        }
        let _e588 = phi_597_;
        phi_603_ = _e588;
        if _e588 {
            phi_603_ = (castSleeveanchor_1[1u] > 0f);
        }
        let _e593 = phi_603_;
        phi_620_ = _e593;
        if _e593 {
            let _e594 = castSleevefabricAge();
            let _e595 = (_e594 > 0.44f);
            phi_619_ = _e595;
            if !(_e595) {
                let _e600 = floor((0.5f * castSleeveelbowFlex_1[1u]));
                phi_619_ = ((_e600 - (floor((_e600 / 8f)) * 8f)) == 7f);
            }
            phi_620_ = phi_619_;
        }
        let _e609 = phi_620_;
        if _e609 {
            return vec2<f32>((0.77f + (0.66f * ((*st)[0u] - 0.75f))), ((*st)[1u] - 0.5f));
        }
        if ((*st)[0u] < 0.5f) {
            let _e623 = (*st)[0u];
            (*st)[0u] = (_e623 + 0.5f);
        }
        let _e626 = castSleevefabricAge();
        age_1 = _e626;
        middle_1 = ((floor(((*st) * vec2<f32>(4f, 2f))) + vec2(0.5f)) * vec2<f32>(0.25f, 0.5f));
        span = ((*st) - middle_1);
        if (age_1 < 0.54f) {
            span[0u] = -(span[0u]);
        }
        let _e642 = middle_1;
        let _e643 = span;
        let _e644 = age_1;
        let _e648 = castSleeveelbowFlex_1[1u];
        (*st) = (_e642 + (_e643 * vec2<f32>((0.97f - (0.12f * _e644)), (0.73f + (0.24f * (_e648 - (floor((_e648 / 2f)) * 2f)))))));
        let _e658 = age_1;
        let _e662 = castSleeveelbowFlex_1[1u];
        let _e670 = (*st)[1u];
        (*st)[1u] = (_e670 + ((0.033f * (_e658 - 0.5f)) * (1f - (_e662 - (floor((_e662 / 2f)) * 2f)))));
        if (castSleeveelbowFlex_1[2u] == 1f) {
            let _e677 = (*st)[1u];
            let _e682 = (*st)[1u];
            (*st)[1u] = (_e682 + (0.076f * smoothstep(0.03f, 0.48f, (0.98f - _e677))));
        }
    }
    return (*st);
}

fn castSleevejerseyPullvf2vf3f1f1f1_(n: ptr<function, vec2<f32>>, down: ptr<function, vec3<f32>>, cut_1: ptr<function, f32>, bend: ptr<function, f32>, side_3: ptr<function, f32>) -> f32 {
    var pull: f32;
    var caught: f32;
    let slack_1: f32 = clamp((1f + (*down)[1u]), 0f, 1f);
    let high: f32 = max(0f, -(dot((*n), (*down).xz)));
    pull = (((((0.066f * (*cut_1)) + (0.006f * dot((*n), (*down).xz))) - (slack_1 * (0.011f + (0.008f * high)))) - ((0.012f * (*bend)) * max(0f, (*n)[1u]))) + ((0.006f * (*side_3)) * (*n)[0u]));
    caught = min(0f, (pull + 0.034f));
    return (pull + ((caught * caught) / (0.009f - caught)));
}

fn castSleeveelbowStation() -> f32 {
    return dot((castSleeveposition_1.yz + vec2<f32>(0.305f, 0f)), vec2<f32>(-0.950796f, 0.309816f));
}

fn castSleevearmTurnf1_(a: ptr<function, f32>) -> mat2x2<f32> {
    return mat2x2<f32>(vec2<f32>(cos((*a)), -(sin((*a)))), vec2<f32>(sin((*a)), cos((*a))));
}

fn castSleeveelbowTurnf1_(rate: ptr<function, f32>) -> mat2x2<f32> {
    var param_1: f32;
    var phi_122_: bool;
    var phi_123_: bool;
    (*rate) = 0f;
    let _e491 = (castSleeveelbowFlex_1[0u] == 0f);
    phi_123_ = _e491;
    if !(_e491) {
        let _e495 = (castSleeveelbowFlex_1[2u] > 0f);
        phi_122_ = _e495;
        if _e495 {
            phi_122_ = (castSleeveelbowFlex_1[3u] <= 1f);
        }
        phi_123_ = phi_122_;
    }
    let _e502 = phi_123_;
    if _e502 {
        return mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));
    }
    let _e503 = castSleeveelbowStation();
    let t_1: f32 = clamp((0.5f + (_e503 / 0.212f)), 0f, 1f);
    let _e508 = castSleeveelbowFlex_1[0u];
    let _e510 = t_1;
    let _e512 = t_1;
    (*rate) = (((28.301888f * _e508) * _e510) * (1f - _e512));
    param_1 = (((castSleeveelbowFlex_1[0u] * t_1) * t_1) * (3f - (2f * t_1)));
    let _e525 = castSleevearmTurnf1_((&param_1));
    return _e525;
}

fn castSleevemain_1() {
    var param_2: f32;
    var fitted: vec3<f32>;
    var clothSlope: vec3<f32>;
    var occlusion: f32;
    var fastened: f32;
    var overcoat: f32;
    var looseTop: f32;
    var size: f32;
    var local_1: f32;
    var t_2: f32;
    var upper: f32;
    var lower: f32;
    var biceps: f32;
    var forearm: f32;
    var growth: f32;
    var radial: vec2<f32>;
    var depth: f32;
    var down_1: vec3<f32>;
    var param_3: vec2<f32>;
    var param_4: vec3<f32>;
    var param_5: f32;
    var param_6: f32;
    var param_7: f32;
    var param_8: f32;
    var local_2: f32;
    var param_9: f32;
    var param_10: f32;
    var param_11: f32;
    var local_3: f32;
    var param_12: vec2<f32>;
    var objectNormal: vec3<f32>;
    var local_4: vec3<f32>;
    var n_3: vec3<f32>;
    var param_13: vec2<f32>;
    var param_14: f32;
    var param_15: f32;
    var param_16: vec4<f32>;
    var param_17: vec3<f32>;
    var outward: vec3<f32>;
    var lift: f32;
    var m_1: mat3x3<f32>;
    var lengths: vec3<f32>;
    var lockWeight: f32;
    var raised: vec3<f32>;
    var local_5: vec3<f32>;
    var param_18: mat3x3<f32>;
    var transformedNormal: vec3<f32>;
    var param_19: mat3x3<f32>;
    var transformed: vec3<f32>;
    var param_20: vec2<f32>;
    var param_21: f32;
    var ring: vec3<f32>;
    var param_22: vec2<f32>;
    var param_23: f32;
    var param_24: f32;
    var centre: vec3<f32>;
    var param_25: vec4<f32>;
    var param_26: vec3<f32>;
    var param_27: vec4<f32>;
    var param_28: vec3<f32>;
    var p_2: vec4<f32>;
    var local_6: vec3<f32>;
    var pin: f32;
    var face: f32;
    var bend_3: f32;
    var z: f32;
    var shell: vec3<f32>;
    var edge_1: vec3<f32>;
    var dye: vec3<f32>;
    var cord: vec3<f32>;
    var relief: f32;
    var center_1: vec2<f32>;
    var axis_1: vec2<f32>;
    var strength: f32;
    var woven: vec2<f32>;
    var outside: f32;
    var local_7: f32;
    var trim: f32;
    var local_8: f32;
    var local_9: f32;
    var local_10: f32;
    var y: f32;
    var local_11: f32;
    var local_12: f32;
    var local_13: f32;
    var local_14: f32;
    var param_29: vec2<f32>;
    var param_30: f32;
    var cotton: vec3<f32>;
    var local_15: vec3<f32>;
    var local_16: vec3<f32>;
    var local_17: vec3<f32>;
    var path: f32;
    var local_18: f32;
    var phi_748_: bool;
    var phi_754_: bool;
    var phi_760_: bool;
    var phi_772_: bool;
    var phi_789_: bool;
    var phi_790_: bool;
    var phi_2099_: bool;
    var phi_2106_: bool;
    var phi_2240_: bool;
    var phi_2331_: bool;
    var phi_2414_: bool;
    var phi_2576_: bool;
    var phi_2577_: bool;
    var phi_2578_: bool;
    var phi_2606_: bool;
    var phi_2791_: bool;
    var phi_3523_: bool;
    var phi_3535_: bool;
    var phi_3541_: bool;
    var phi_3568_: bool;
    var phi_3569_: bool;
    var phi_3625_: bool;
    var phi_3631_: bool;
    var phi_3801_: bool;
    var phi_3807_: bool;
    var phi_3820_: bool;
    var phi_3826_: bool;
    var phi_3832_: bool;
    var phi_4059_: bool;
    var phi_4066_: bool;
    var phi_4129_: bool;
    var phi_4146_: bool;
    var phi_4168_: bool;
    var phi_4174_: bool;
    var phi_4180_: bool;
    var phi_4186_: bool;
    var phi_4290_: bool;
    let _e736 = castSleeveelbowTurnf1_((&param_2));
    let bendRate: f32 = param_2;
    let hinge: mat2x2<f32> = _e736;
    let contact: vec4<f32> = vec4<f32>(0f, 0f, 0f, 0f);
    let sweep: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    fitted = castSleeveposition_1;
    clothSlope = vec3<f32>(0f, 0f, 0f);
    occlusion = 1f;
    let bareArm: bool = (castSleeveelbowFlex_1[3u] > 1.5f);
    let _e744 = (castSleeveelbowFlex_1[2u] == 4f);
    phi_748_ = _e744;
    if _e744 {
        phi_748_ = (castSleeveuv_1[1u] < 0.5f);
    }
    let _e749 = phi_748_;
    phi_754_ = _e749;
    if _e749 {
        phi_754_ = (castSleeveanchor_1[3u] == 0f);
    }
    let _e754 = phi_754_;
    phi_760_ = _e754;
    if _e754 {
        phi_760_ = (castSleeveanchor_1[1u] != 0f);
    }
    let _e759 = phi_760_;
    phi_772_ = _e759;
    if _e759 {
        phi_772_ = ((abs(castSleeveanchor_1[0u]) + abs(castSleeveanchor_1[2u])) > 0.02f);
    }
    let hood: bool = phi_772_;
    let waistband: f32 = 1f;
    fastened = 0f;
    overcoat = 0f;
    looseTop = 0f;
    let _e772 = (castSleeveelbowFlex_1[2u] < 0f);
    phi_790_ = _e772;
    if !(_e772) {
        let _e774 = bareArm;
        phi_789_ = _e774;
        if _e774 {
            phi_789_ = (castSleeveanchor_1[3u] == 0f);
        }
        phi_790_ = phi_789_;
    }
    let _e781 = phi_790_;
    if _e781 {
        let _e782 = bareArm;
        if _e782 {
            local_1 = ((0.01f * floor(((100f * castSleeveelbowFlex_1[2u]) + 0.5f))) - 1f);
        } else {
            local_1 = (0.01f * (floor((castSleeveelbowFlex_1[1u] / 16f)) - 32f));
        }
        size = local_1;
        let _e797 = castSleeveelbowStation();
        t_2 = _e797;
        upper = smoothstep(-0.292f, -0.165f, t_2);
        lower = (1f - smoothstep(0.093f, 0.224f, t_2));
        biceps = (1f - smoothstep(-0.134f, 0.007f, t_2));
        forearm = smoothstep(-0.026f, 0.069f, t_2);
        growth = (((size * upper) * lower) * ((0.37f + (0.63f * biceps)) + (0.36f * forearm)));
        radial = mix(vec2<f32>(0f, 1f), vec2<f32>(0.589145f, 0.808028f), vec2(smoothstep(-0.06f, 0.06f, t_2)));
        depth = dot((castSleeveposition_1.yz + vec2<f32>(0.305f, 0f)), radial);
        fitted[0u] = (fitted[0u] + (castSleeveposition_1[0u] * growth));
        let _e844 = (fitted.yz + ((radial * depth) * growth));
        fitted = vec3<f32>(fitted.x, _e844.x, _e844.y);
        let _e850 = bareArm;
        if _e850 {
            let _e859 = (fitted.xz * (0.69f + (0.31f * smoothstep(0.097f, 0.139f, -(castSleeveposition_1[1u])))));
            fitted = vec3<f32>(_e859.x, fitted.y, _e859.y);
        }
    }
    if (castSleeveelbowFlex_1[2u] < 0f) {
        let _e869 = castSleeveelbowFlex_1[1u];
        let cut_2: f32 = ((_e869 - (floor((_e869 / 2f)) * 2f)) - 0.46f);
        let reach: f32 = -(castSleeveposition_1[1u]);
        let _e878 = castSleeveaxisA_1;
        let _e879 = castSleeveaxisB_1;
        let _e880 = castSleeveaxisC_1;
        let _e881 = castSleevecenter_2;
        let _e905 = castSleeveaxisA_1;
        let _e906 = castSleeveaxisB_1;
        let _e907 = castSleeveaxisC_1;
        let _e908 = castSleevecenter_2;
        let _e932 = castSleeveaxisA_1;
        let _e933 = castSleeveaxisB_1;
        let _e934 = castSleeveaxisC_1;
        let _e935 = castSleevecenter_2;
        down_1 = -(normalize(vec3<f32>(mat4x4<f32>(vec4<f32>(_e878.x, _e878.y, _e878.z, _e878.w), vec4<f32>(_e879.x, _e879.y, _e879.z, _e879.w), vec4<f32>(_e880.x, _e880.y, _e880.z, _e880.w), vec4<f32>(_e881.x, _e881.y, _e881.z, _e881.w))[0].y, mat4x4<f32>(vec4<f32>(_e905.x, _e905.y, _e905.z, _e905.w), vec4<f32>(_e906.x, _e906.y, _e906.z, _e906.w), vec4<f32>(_e907.x, _e907.y, _e907.z, _e907.w), vec4<f32>(_e908.x, _e908.y, _e908.z, _e908.w))[1].y, mat4x4<f32>(vec4<f32>(_e932.x, _e932.y, _e932.z, _e932.w), vec4<f32>(_e933.x, _e933.y, _e933.z, _e933.w), vec4<f32>(_e934.x, _e934.y, _e934.z, _e934.w), vec4<f32>(_e935.x, _e935.y, _e935.z, _e935.w))[2].y)));
        let bend_1: f32 = smoothstep(0.18f, 1.92f, (0.63f + castSleeveelbowFlex_1[0u]));
        if (castSleeveelbowFlex_1[2u] == -1f) {
            let n_1: vec2<f32> = normalize(castSleeveposition_1.xz);
            let low: f32 = dot(n_1, down_1.xz);
            let edge: f32 = smoothstep(0.018f, 0.137f, reach);
            let ease: f32 = (0.52f + cut_2);
            let drift: f32 = clamp((1f + down_1[1u]), 0f, 1f);
            let _e985 = castSleeveyokeY_1[3u];
            param_3 = n_1;
            param_4 = down_1;
            param_5 = cut_2;
            param_6 = bend_1;
            param_7 = sign(_e985);
            let _e991 = castSleevejerseyPullvf2vf3f1f1f1_((&param_3), (&param_4), (&param_5), (&param_6), (&param_7));
            let axial: f32 = _e991;
            fitted[1u] = (fitted[1u] - (edge * axial));
            let hem: f32 = smoothstep(0.046f, 0.143f, reach);
            let lie: f32 = smoothstep(-0.34f, 0.91f, low);
            let taper: f32 = smoothstep(0.154f, 0.224f, -(fitted[1u]));
            let seat: f32 = (((0.0027f + (0.0013f * drift)) + (0.0038f * taper)) - (0.0011f * ease));
            let _e1029 = (fitted.xz + ((n_1 * hem) * ((lie * (0.002f + (0.0028f * ease))) - seat)));
            fitted = vec3<f32>(_e1029.x, fitted.y, _e1029.y);
            let bias: vec2<f32> = (vec2<f32>((0.032f * sign(castSleeveyokeY_1[3u])), 0.053f) + (down_1.xz * 0.014f));
            let d_2: f32 = ((((reach - 0.064f) - dot(bias, n_1)) + (0.023f * drift)) - (0.016f * cut_2));
            let free: f32 = (smoothstep(-0.017f, 0.043f, reach) * (1f - smoothstep(0.097f, 0.139f, reach)));
            param_8 = (d_2 * 56f);
            let _e1064 = castSleevetuckEdgef1_((&param_8));
            let fold: vec2<f32> = (((_e1064 * free) * ((0.004f + (0.004f * drift)) + (0.005f * bend_1))) * (0.61f + (0.39f * lie)));
            let _e1084 = (fitted.xz + (n_1 * fold[0u]));
            fitted = vec3<f32>(_e1084.x, fitted.y, _e1084.y);
            clothSlope[1u] = (clothSlope[1u] + ((56f * fold[1u]) + ((hem * (1f - hem)) * ((0.19f * lie) - 0.32f))));
            let _e1120 = (clothSlope.xz + ((bias - (n_1 * dot(n_1, bias))) * ((56f * fold[1u]) * 15f)));
            clothSlope = vec3<f32>(_e1120.x, clothSlope.y, _e1120.y);
            occlusion = (occlusion + (30f * fold[0u]));
            let bulk: f32 = (0.68f + (0.01f * floor((castSleeveelbowFlex_1[1u] / 16f))));
            let surface: f32 = (bulk * (((0.0494f + ((0.0046f * n_1[1u]) * n_1[1u])) + (0.0013f * max(0f, n_1[1u]))) - (0.002f * taper)));
            let outer: f32 = smoothstep(0.041f, 0.048f, dot(castSleeveposition_1.xz, n_1));
            let _e1174 = (fitted.xz + ((n_1 * (hem * outer)) * max(0f, (surface - dot(fitted.xz, n_1)))));
            fitted = vec3<f32>(_e1174.x, fitted.y, _e1174.y);
        } else {
            let radius: f32 = (smoothstep(0.05f, 0.19f, reach) * (1f - smoothstep(0.327f, 0.48f, reach)));
            fitted[0u] = (fitted[0u] * (1f + ((0.014f + (max(cut_2, 0f) * 0.175f)) * radius)));
            let _e1201 = (transpose(hinge) * down_1.yz);
            down_1 = vec3<f32>(down_1.x, _e1201.x, _e1201.y);
            let _e1208 = castSleeveelbowFlex_1[2u];
            let _e1210 = reach;
            if ((_e1208 != -3f) && (_e1210 > 0.323f)) {
                let forward: vec2<f32> = vec2<f32>(0.589145f, 0.808028f);
                let t_3: f32 = dot((castSleeveposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
                let slack_2: f32 = max(0f, (1f - ((119f * (t_3 + 0.145f)) * (t_3 + 0.145f))));
                let hang_1: f32 = (slack_2 * slack_2);
                fitted[0u] = (fitted[0u] + ((0.01f * hang_1) * down_1[0u]));
                let _e1248 = (fitted.yz + ((forward * (0.01f * hang_1)) * dot(down_1.yz, forward)));
                fitted = vec3<f32>(fitted.x, _e1248.x, _e1248.y);
            }
            let _e1254 = reach;
            let _e1256 = reach;
            if ((_e1254 > 0.14f) && (_e1256 < 0.478f)) {
                let section: f32 = smoothstep(0.228f, 0.378f, reach);
                let along: vec2<f32> = normalize(mix(vec2<f32>(-1f, 0f), vec2<f32>(-0.808f, 0.589f), vec2(section)));
                let across: vec2<f32> = vec2<f32>(along[1u], -(along[0u]));
                let offset: vec2<f32> = (castSleeveposition_1.yz + vec2<f32>(0.305f, 0f));
                let radial_1: vec2<f32> = normalize(vec2<f32>(castSleeveposition_1[0u], (dot(across, offset) + ((0.009f * section) * (1f - section)))));
                let inside: f32 = smoothstep(-0.84f, 0.76f, radial_1[1u]);
                let hand: f32 = (sign(castSleeveyokeY_1[3u]) * radial_1[0u]);
                let _e1296 = down_1;
                let _e1298 = radial_1[0u];
                let _e1302 = (across * radial_1[1u]);
                let sag: f32 = dot(_e1296, vec3<f32>(_e1298, _e1302.x, _e1302.y));
                let _e1307 = castSleeveelbowStation();
                let station_1: f32 = _e1307;
                let compression: f32 = (smoothstep(0.14f, 0.237f, reach) * (1f - smoothstep(0.408f, 0.478f, reach)));
                if (castSleeveelbowFlex_1[2u] == -3f) {
                    local_2 = (1f - smoothstep(0.32f, 0.376f, reach));
                } else {
                    local_2 = 1f;
                }
                let roll: f32 = local_2;
                let pinch: f32 = ((bend_1 * inside) * (1f - smoothstep(0.008f, 0.048f, abs(station_1))));
                let slack_3: f32 = ((((compression * roll) * (0.35f + (0.91f * bend_1))) * (0.17f + (0.83f * smoothstep(-0.94f, 0.08f, radial_1[1u])))) * (1f - (0.44f * smoothstep(0.29f, 0.92f, radial_1[1u]))));
                let valley: f32 = ((((station_1 + 0.072f) - (0.042f * hand)) - (0.016f * sag)) - (0.022f * bend_1));
                let lip: f32 = ((((station_1 - 0.104f) + (0.05f * hand)) - (0.022f * sag)) + (0.026f * bend_1));
                let fan: f32 = (((station_1 + (0.026f * hand)) + (0.011f * sag)) + 0.009f);
                param_9 = (valley * 51f);
                let _e1380 = castSleevetuckEdgef1_((&param_9));
                let high_1: vec2<f32> = (_e1380 * 0.014f);
                param_10 = (-(lip) * 49f);
                let _e1385 = castSleevetuckEdgef1_((&param_10));
                let low_1: vec2<f32> = (_e1385 * 0.016f);
                param_11 = (fan * 63f);
                let _e1389 = castSleevetuckEdgef1_((&param_11));
                let dart: vec2<f32> = ((_e1389 * 0.009f) * bend_1);
                let fold_1: f32 = (slack_3 * ((high_1[0u] + low_1[0u]) + dart[0u]));
                let slope_1: f32 = (slack_3 * (((51f * high_1[1u]) - (49f * low_1[1u])) + (63f * dart[1u])));
                let _e1417 = radial_1[0u];
                let _e1421 = (across * radial_1[1u]);
                let n_2: vec3<f32> = vec3<f32>(_e1417, _e1421.x, _e1421.y);
                let point: f32 = ((bend_1 * (1f - inside)) * (1f - smoothstep(0.008f, 0.066f, abs((station_1 - 0.005f)))));
                fitted = (fitted + (n_2 * (((fold_1 + (((0.009f * sag) * compression) * roll)) - (0.008f * pinch)) + (0.004f * point))));
                fitted[0u] = (fitted[0u] * (1f + ((0.029f * bend_1) * compression)));
                let _e1467 = (clothSlope.yz - (along * slope_1));
                clothSlope = vec3<f32>(clothSlope.x, _e1467.x, _e1467.y);
                let _e1474 = radial_1[1u];
                let _e1479 = (across * -(radial_1[0u]));
                clothSlope = (clothSlope + (vec3<f32>(_e1474, _e1479.x, _e1479.y) * ((((0.45f * sign(castSleeveyokeY_1[3u])) * radial_1[1u]) * slack_3) * (((51f * high_1[1u]) + (49f * low_1[1u])) - (24f * dart[1u])))));
                occlusion = (occlusion + clamp(((37f * fold_1) - (0.56f * pinch)), -0.65f, 0.37f));
            }
            if (castSleeveelbowFlex_1[2u] == -3f) {
                let turn: f32 = smoothstep(0.232f, 0.404f, reach);
                let slide: f32 = (cut_2 - (bend_1 * min(cut_2, 0f)));
                let _e1532 = (fitted.yz + ((vec2<f32>(-0.092f, 0.061f) * slide) * turn));
                fitted = vec3<f32>(fitted.x, _e1532.x, _e1532.y);
            }
        }
    }
    if (castSleevestride_1[0u] < -5f) {
        local_3 = (castSleevestride_1[0u] + 4f);
    } else {
        local_3 = castSleevestride_1[0u];
    }
    let last: f32 = local_3;
    if (last < -1f) {
        let model: f32 = floor(-(last));
        let boot: f32 = (1f - step(1.5f, model));
        let sport: f32 = (1f - step(0.5f, abs((model - 2f))));
        let deck: f32 = (1f - step(0.5f, abs((model - 3f))));
        let hide: f32 = step(3.5f, model);
        let side_4: f32 = (1f - (2f * step(0.5f, fract((-(last) * 8f)))));
        let top: f32 = (step(0.61f, castSleeveuv_1[1u]) * smoothstep(-0.088f, -0.038f, castSleeveposition_1[1u]));
        let toe: f32 = smoothstep(0.082f, 0.175f, castSleeveposition_1[2u]);
        let heel: f32 = (1f - smoothstep(-0.022f, 0.076f, castSleeveposition_1[2u]));
        let low_2: f32 = (((0.018f * sport) + (0.034f * deck)) + (0.021f * hide));
        let cuff: f32 = select(0f, 1f, (castSleevestride_1[0u] < -5f));
        let tuck: f32 = (cuff * smoothstep(-0.02f, 0.031f, castSleeveposition_1[1u]));
        let _e1605 = castSleeveaxisA_1;
        let _e1606 = castSleeveaxisB_1;
        let _e1607 = castSleeveaxisC_1;
        let _e1608 = castSleevecenter_2;
        let roll_1: f32 = smoothstep(0.08f, 0.83f, -(mat4x4<f32>(vec4<f32>(_e1605.x, _e1605.y, _e1605.z, _e1605.w), vec4<f32>(_e1606.x, _e1606.y, _e1606.z, _e1606.w), vec4<f32>(_e1607.x, _e1607.y, _e1607.z, _e1607.w), vec4<f32>(_e1608.x, _e1608.y, _e1608.z, _e1608.w))[2].y));
        let hinge_1: f32 = ((castSleeveposition_1[2u] - 0.133f) - ((0.14f * side_4) * castSleeveposition_1[0u]));
        let vamp: f32 = (roll_1 * (1f - smoothstep(0.001f, 0.029f, abs(hinge_1))));
        let bend_2: f32 = (((roll_1 * top) * sign(hinge_1)) * max(0f, (1f - (74f * abs((abs(hinge_1) - 0.015f))))));
        let _e1672 = ((vec2<f32>((0.14f * side_4), -1f) * bend_2) * (0.29f + (0.15f * (1f - boot))));
        clothSlope = vec3<f32>(_e1672.x, clothSlope.y, _e1672.y);
        let waist: f32 = (1f - smoothstep(0.003f, 0.071f, abs((castSleeveposition_1[2u] - 0.037f))));
        let arch: f32 = (waist * max(0f, (-(side_4) * castSleeveposition_1[0u])));
        fitted[0u] = (fitted[0u] + ((side_4 * top) * ((0.152f * arch) - (0.009f * toe))));
        fitted[0u] = (fitted[0u] * ((1f - (0.19f * tuck)) - (top * (((((0.115f * deck) + (0.116f * hide)) - (0.025f * sport)) - (0.045f * vamp)) + ((0.1f * toe) * hide)))));
        fitted[2u] = (fitted[2u] + ((top * (((0.009f * roll_1) * (1f - toe)) - (toe * (((0.011f * deck) + (0.019f * sport)) + (0.006f * hide))))) - ((0.17f * tuck) * castSleeveposition_1[2u])));
        fitted[1u] = (fitted[1u] + (top * ((((((0.005f * boot) - (0.85f * low_2)) * ((1f - (0.67f * toe)) - ((0.51f * heel) * cuff))) + ((0.013f * sport) * waist)) - (((0.012f * heel) * (1f - cuff)) * (1f - boot))) - ((0.005f + (0.004f * (1f - boot))) * vamp))));
        fitted[1u] = (fitted[1u] - ((top * toe) * (((0.002f + (0.009f * deck)) + (0.006f * hide)) + (0.007f * sport))));
        fitted[1u] = (fitted[1u] + ((((top * waist) * (1f - smoothstep(0.018f, 0.039f, abs(castSleeveposition_1[0u])))) * 0.006f) * sport));
        if (castSleeveuv_1[1u] > 0.94f) {
            let end: f32 = abs(((castSleeveuv_1[0u] - 0.57f) / 0.0175f));
            fitted[1u] = (fitted[1u] + ((0.0027f + (0.0013f * sport)) - ((0.0018f * end) * end)));
        }
    }
    castSleevevMapUv = castSleeveuv_1;
    let _e1856 = (castSleevestride_1[0u] > 1f);
    phi_2099_ = _e1856;
    if _e1856 {
        phi_2099_ = (castSleevestride_1[0u] < 96f);
    }
    let _e1861 = phi_2099_;
    phi_2106_ = _e1861;
    if _e1861 {
        phi_2106_ = (castSleevevMapUv[0u] < 0.5f);
    }
    let _e1866 = phi_2106_;
    if _e1866 {
        castSleevevMapUv[0u] = (castSleevevMapUv[0u] + 0.5f);
        castSleevevMapUv[1u] = (castSleevevMapUv[1u] + ((0.091f * smoothstep(0f, 0.083f, castSleeveposition_1[2u])) * (1f - smoothstep(0.12f, 0.27f, abs(castSleeveposition_1[1u])))));
    }
    param_12 = castSleevevMapUv;
    let _e1886 = castSleeveyardagevf2_((&param_12));
    castSleevevMapUv = _e1886;
    castSleevevColor = (castSleevecolor_1 * castSleeveinstanceColor_1);
    if (castSleeveanchor_1[3u] < 0f) {
        castSleevevColor = (castSleevevColor * (1f + ((0.46f * castSleeveanchor_1[3u]) * smoothstep(0.14f, 0.92f, (-(sign(castSleeveyokeY_1[3u])) * normalize(castSleeveposition_1.xz).x)))));
    }
    objectNormal = castSleevenormal_1;
    if (castSleeveelbowFlex_1[2u] != 0f) {
        objectNormal = normalize((objectNormal + clothSlope));
    }
    if (bendRate != 0f) {
        let lever: vec2<f32> = vec2<f32>(castSleeveposition_1[2u], (-(castSleeveposition_1[1u]) - 0.305f));
        let gradient: vec2<f32> = (vec2<f32>(-0.950796f, 0.309816f) * bendRate);
        let area: f32 = max(0.18f, (1f + dot(lever, gradient)));
        let _e1944 = (objectNormal.yz - (gradient * (dot(lever, objectNormal.yz) / area)));
        objectNormal = vec3<f32>(objectNormal.x, _e1944.x, _e1944.y);
    }
    let _e1953 = (hinge * objectNormal.yz);
    objectNormal = vec3<f32>(objectNormal.x, _e1953.x, _e1953.y);
    if (castSleevestride_1[0u] < -1f) {
        objectNormal = normalize((objectNormal + (clothSlope * objectNormal[1u])));
    }
    if (castSleevestride_1[0u] > 1f) {
        let _e1974 = (castSleevestride_1[2u] != 0f);
        phi_2240_ = _e1974;
        if _e1974 {
            phi_2240_ = (castSleeveposition_1[1u] < 0.206f);
        }
        let _e1979 = phi_2240_;
        if _e1979 {
            local_4 = castSleevebloodCoord_1;
        } else {
            local_4 = normalize((objectNormal + clothSlope));
        }
        objectNormal = local_4;
    }
    if (castSleeveanchor_1[3u] < 0f) {
        let _e1989 = castSleevesleeveStation();
        let station_2: vec2<f32> = _e1989;
        let side_5: f32 = sign(castSleeveyokeY_1[3u]);
        let up_1: f32 = (side_5 * station_2[0u]);
        let cap: vec3<f32> = vec3<f32>((station_2[0u] * (1f + (0.68f * min(up_1, 0f)))), (-0.52f - (0.47f * max(0f, -(up_1)))), (0.91f * station_2[1u]));
        n_3 = mix(objectNormal, normalize(cap), vec3(smoothstep(0.07f, 0.91f, -(castSleeveanchor_1[3u]))));
        let _e2022 = station_2;
        let _e2024 = castSleeveanchor_1[3u];
        param_13 = station_2;
        param_14 = side_5;
        param_15 = (1f + _e2024);
        let _e2028 = castSleevesleeveFoldvf2f1f1_((&param_13), (&param_14), (&param_15));
        let _e2034 = (n_3.xz + (_e2022 * (76f * _e2028.y)));
        n_3 = vec3<f32>(_e2034.x, n_3.y, _e2034.y);
        let _e2040 = castSleeveshoulderBlend();
        let _e2041 = n_3;
        param_16 = _e2040;
        param_17 = normalize(_e2041);
        let _e2043 = castSleeveshoulderTurnvf4vf3_((&param_16), (&param_17));
        objectNormal = _e2043;
    }
    let _e2046 = (castSleeveanchor_1[3u] > 0f);
    phi_2331_ = _e2046;
    if _e2046 {
        phi_2331_ = (castSleeveanchor_1[3u] <= 1f);
    }
    let _e2051 = phi_2331_;
    if _e2051 {
        if (contact[3u] > 0.002f) {
            outward = normalize((castSleeveposition_1 * vec3<f32>(1f, 0f, 1.42f)));
            lift = (0.82f * smoothstep(0.002f, 0.039f, contact[3u]));
            objectNormal = normalize((objectNormal + ((contact.xyz - outward) * (lift * dot(objectNormal, outward)))));
        }
        let _e2076 = castSleeveyokeX_1.xyz;
        let _e2078 = castSleeveyokeY_1.xyz;
        let _e2080 = castSleeveyokeZ_1.xyz;
        m_1 = transpose(mat3x3<f32>(vec3<f32>(_e2076.x, _e2076.y, _e2076.z), vec3<f32>(_e2078.x, _e2078.y, _e2078.z), vec3<f32>(_e2080.x, _e2080.y, _e2080.z)));
        let _e2096 = m_1[0];
        let _e2098 = m_1[0];
        let _e2101 = m_1[1];
        let _e2103 = m_1[1];
        let _e2106 = m_1[2];
        let _e2108 = m_1[2];
        lengths = vec3<f32>(dot(_e2096, _e2098), dot(_e2101, _e2103), dot(_e2106, _e2108));
        lockWeight = castSleeveanchor_1[3u];
        let _e2115 = (castSleevestride_1[0u] > 1f);
        phi_2414_ = _e2115;
        if _e2115 {
            phi_2414_ = (castSleevestride_1[2u] != 0f);
        }
        let _e2120 = phi_2414_;
        if _e2120 {
            lockWeight = (1f - smoothstep(0f, (0.139f - (0.66f * castSleeveanchor_1[2u])), abs(fitted[1u])));
        }
        if (castSleevestride_1[0u] > 1f) {
            param_18 = m_1;
            let _e2134 = castSleeveclothCofactormf33_((&param_18));
            local_5 = (_e2134 * objectNormal);
        } else {
            local_5 = (m_1 * (objectNormal / lengths));
        }
        raised = local_5;
        objectNormal = normalize(mix(objectNormal, normalize(raised), vec3(lockWeight)));
    }
    let _e2150 = castSleeveaxisA_1;
    let _e2151 = castSleeveaxisB_1;
    let _e2152 = castSleeveaxisC_1;
    let _e2153 = castSleevecenter_2;
    let _e2174 = mat4x4<f32>(vec4<f32>(_e2150.x, _e2150.y, _e2150.z, _e2150.w), vec4<f32>(_e2151.x, _e2151.y, _e2151.z, _e2151.w), vec4<f32>(_e2152.x, _e2152.y, _e2152.z, _e2152.w), vec4<f32>(_e2153.x, _e2153.y, _e2153.z, _e2153.w));
    let axis: mat3x3<f32> = mat3x3<f32>(_e2174[0].xyz, _e2174[1].xyz, _e2174[2].xyz);
    let _e2182 = axis;
    let _e2183 = objectNormal;
    let _e2185 = axis[0];
    let _e2187 = axis[0];
    let _e2190 = axis[1];
    let _e2192 = axis[1];
    let _e2195 = axis[2];
    let _e2197 = axis[2];
    transformedNormal = (_e2182 * (_e2183 / vec3<f32>(dot(_e2185, _e2187), dot(_e2190, _e2192), dot(_e2195, _e2197))));
    if (castSleevestride_1[0u] > 1f) {
        let _e2205 = castSleeveaxisA_1;
        let _e2206 = castSleeveaxisB_1;
        let _e2207 = castSleeveaxisC_1;
        let _e2208 = castSleevecenter_2;
        let _e2229 = mat4x4<f32>(vec4<f32>(_e2205.x, _e2205.y, _e2205.z, _e2205.w), vec4<f32>(_e2206.x, _e2206.y, _e2206.z, _e2206.w), vec4<f32>(_e2207.x, _e2207.y, _e2207.z, _e2207.w), vec4<f32>(_e2208.x, _e2208.y, _e2208.z, _e2208.w));
        param_19 = mat3x3<f32>(_e2229[0].xyz, _e2229[1].xyz, _e2229[2].xyz);
        let _e2237 = castSleeveclothCofactormf33_((&param_19));
        transformedNormal = (_e2237 * objectNormal);
    }
    transformed = castSleeveposition_1;
    if (castSleeveelbowFlex_1[2u] < 0f) {
        transformed = fitted;
    }
    let _e2247 = (castSleeveanchor_1[3u] == 0f);
    phi_2578_ = _e2247;
    if _e2247 {
        let _e2250 = (castSleeveelbowFlex_1[2u] < 0f);
        phi_2577_ = _e2250;
        if !(_e2250) {
            let _e2254 = (castSleeveelbowFlex_1[3u] == 0f);
            phi_2576_ = _e2254;
            if _e2254 {
                phi_2576_ = (abs(castSleeveyokeY_1[3u]) > 65535f);
            }
            phi_2577_ = phi_2576_;
        }
        phi_2578_ = phi_2577_;
    }
    let _e2264 = phi_2578_;
    if _e2264 {
        transformed = (transformed + castSleeveanchor_1.xyz);
    }
    let _e2274 = ((hinge * (transformed.yz + vec2<f32>(0.305f, 0f))) - vec2<f32>(0.305f, 0f));
    transformed = vec3<f32>(transformed.x, _e2274.x, _e2274.y);
    let _e2283 = (abs(castSleevestride_1[0u]) > 1f);
    phi_2606_ = _e2283;
    if !(_e2283) {
        let _e2286 = castSleeveelbowFlex_1[2u];
        let _e2288 = bareArm;
        phi_2606_ = ((_e2286 > 0f) && !(_e2288));
    }
    let _e2292 = phi_2606_;
    if _e2292 {
        transformed = fitted;
    }
    if (castSleeveanchor_1[3u] < 0f) {
        let root: f32 = -(castSleeveanchor_1[3u]);
        let tip: f32 = (1f - root);
        let side_6: f32 = sign(castSleeveyokeY_1[3u]);
        let _e2305 = castSleevesleeveStation();
        let d_3: vec2<f32> = _e2305;
        let _e2311 = floor((vec3(abs(castSleeveyokeY_1[3u])) / vec3<f32>(1f, 256f, 65536f)));
        const _e2312 = vec3(256f);
        let size_1: vec3<f32> = ((_e2311 - (floor((_e2311 / _e2312)) * _e2312)) / vec3<f32>(144f, 112f, 144f));
        param_20 = d_3;
        param_21 = side_6;
        let _e2320 = castSleevearmholevf2f1_((&param_20), (&param_21));
        let p_1: vec3<f32> = _e2320;
        let cap_1: vec3<f32> = vec3<f32>(((side_6 * p_1[1u]) * size_1[1u]), ((0.157f - (side_6 * p_1[0u])) * size_1[0u]), (p_1[2u] * size_1[2u]));
        let head: f32 = (side_6 * d_3[0u]);
        let crown: f32 = smoothstep(-0.71f, 0.85f, head);
        let ease_1: f32 = (root * tip);
        ring = mix(vec3<f32>(fitted[0u], 0f, fitted[2u]), cap_1, vec3(root));
        ring = (ring + (vec3<f32>(d_3[0u], -0.72f, d_3[1u]) * castSleeveanchor_1[2u]));
        let pit_1: f32 = (1f - smoothstep(-0.82f, 0.21f, head));
        let _e2381 = (ring.xz * (1f - (ease_1 * (0.25f + (0.36f * pit_1)))));
        ring = vec3<f32>(_e2381.x, ring.y, _e2381.y);
        ring[1u] = (ring[1u] - (ease_1 * (0.006f + (0.029f * crown))));
        param_22 = d_3;
        param_23 = side_6;
        param_24 = tip;
        let _e2399 = castSleevesleeveFoldvf2f1f1_((&param_22), (&param_23), (&param_24));
        ring[1u] = (ring[1u] + _e2399.x);
        centre = ((castSleeveyokeY_1.xyz * (1f - (tip * tip))) + (vec3<f32>(0f, (fitted[1u] - (0.192f * root)), 0f) * (tip * tip)));
        let _e2423 = ease_1;
        let _e2425 = crown;
        param_25 = castSleeveyokeX_1;
        param_26 = vec3<f32>(0f, (-(_e2423) * (0.062f + (0.032f * _e2425))), 0f);
        let _e2431 = castSleeveshoulderTurnvf4vf3_((&param_25), (&param_26));
        centre = (centre + _e2431);
        let _e2434 = centre;
        let _e2435 = castSleeveshoulderBlend();
        param_27 = _e2435;
        param_28 = ring;
        let _e2437 = castSleeveshoulderTurnvf4vf3_((&param_27), (&param_28));
        transformed = (_e2434 + _e2437);
    }
    let _e2441 = (castSleeveanchor_1[3u] > 0f);
    phi_2791_ = _e2441;
    if _e2441 {
        phi_2791_ = (castSleeveanchor_1[3u] <= 1f);
    }
    let _e2446 = phi_2791_;
    if _e2446 {
        if (castSleevestride_1[0u] > 1f) {
            local_6 = fitted;
        } else {
            local_6 = ((castSleeveanchor_1.xyz + (fitted - castSleeveposition_1)) + (contact.xyz * contact[3u]));
        }
        let _e2463 = local_6;
        p_2 = vec4<f32>(_e2463.x, _e2463.y, _e2463.z, 1f);
        pin = castSleeveanchor_1[3u];
        if (castSleevestride_1[0u] > 1f) {
            face = clamp(((castSleeveposition_1[2u] - 0.01f) * 10.7f), -1f, 1f);
            bend_3 = (castSleevestride_1[1u] / 255f);
            p_2[1u] = (p_2[1u] * (1f + (bend_3 * ((-0.39f + (0.46f * face)) + (0.34f * max(0f, face))))));
            if (castSleevestride_1[2u] != 0f) {
                pin = (1f - smoothstep(0f, (0.139f - (0.66f * castSleeveanchor_1[2u])), abs(fitted[1u])));
            }
        }
        transformed = (mix(transformed, vec3<f32>(dot(castSleeveyokeX_1, p_2), dot(castSleeveyokeY_1, p_2), dot(castSleeveyokeZ_1, p_2)), vec3(pin)) + sweep);
    }
    castSleevetransfer = castSleevebloodCoord_1;
    castSleevewashOut = vec3<f32>(0f, 0f, 0f);
    castSleevepiping = vec2<f32>(0f, 0f);
    castSleevevClothCut = vec4<f32>(0f, 0f, 0f, 0f);
    if (castSleevestride_1[0u] == -1f) {
        castSleevevColor = (castSleeveinstanceColor_1 * castSleevecolor_1[0u]);
    }
    if (castSleevestride_1[0u] < -1f) {
        let x_1: f32 = abs(castSleeveposition_1[0u]);
        z = castSleeveposition_1[2u];
        let h: f32 = castSleevecolor_1[1u];
        let model_1: f32 = floor(-(last));
        let age_2: f32 = (floor((fract(-(last)) * 8f)) / 7f);
        let boot_1: f32 = (1f - step(1.5f, model_1));
        let sport_1: f32 = (1f - step(0.5f, abs((model_1 - 2f))));
        let deck_1: f32 = (1f - step(0.5f, abs((model_1 - 3f))));
        let hide_1: f32 = step(3.5f, model_1);
        let side_7: f32 = abs(castSleevecolor_1[2u]);
        let heel_1: f32 = (1f - smoothstep(-0.049f, -0.008f, z));
        let wing: f32 = smoothstep(0.025f, 0.058f, x_1);
        let toe_1: f32 = smoothstep(0.125f, 0.188f, z);
        let sole: f32 = (1f - smoothstep(0.027f, 0.034f, h));
        let rim: f32 = smoothstep(0.009f, 0.017f, h);
        let throat: f32 = (1f - smoothstep(0.012f, 0.038f, x_1));
        let lace: f32 = step(2.5f, side_7);
        let pad: f32 = (step(1.5f, side_7) * (1f - lace));
        let chalk: vec3<f32> = mix(vec3<f32>(0.37f, 0.341f, 0.274f), vec3<f32>(0.76f, 0.742f, 0.658f), vec3(age_2));
        let leather: vec3<f32> = castSleeveinstanceColor_1;
        let rubber: vec3<f32> = (vec3<f32>(0.055f, 0.048f, 0.04f) + (leather * 0.1f));
        let facing: vec3<f32> = mix(leather, (vec3<f32>(0.024f, 0.03f, 0.042f) + (leather * 0.12f)), vec3((sport_1 * 0.94f)));
        shell = (leather * ((1f - (0.38f * pad)) - (0.25f * heel_1)));
        let saddle: f32 = (smoothstep(0.022f, 0.069f, z) * (1f - smoothstep(0.106f, 0.136f, z)));
        shell = mix(shell, facing, vec3((wing * saddle)));
        shell = (shell * ((1f - ((0.27f * boot_1) * (0.31f + (0.69f * toe_1)))) - (0.16f * hide_1)));
        shell = (shell * (1f - ((0.52f * heel_1) * sport_1)));
        let mesh: f32 = ((sport_1 * smoothstep(0.11f, 0.142f, z)) * (1f - smoothstep(0.17f, 0.19f, z)));
        shell = mix(shell, ((leather * 0.65f) + (chalk * 0.43f)), vec3((mesh * (1f - wing))));
        shell = mix(shell, (chalk * 0.87f), vec3((deck_1 * smoothstep(0.157f, 0.172f, (z - (0.018f * wing))))));
        shell = (shell * (1f - ((0.49f * saddle) * throat)));
        let lift_1: f32 = (1f - smoothstep(-0.021f, 0.107f, z));
        edge_1 = mix((leather * 0.94f), vec3<f32>(0.133f, 0.091f, 0.056f), vec3((0.84f * boot_1)));
        edge_1 = mix(edge_1, chalk, vec3((deck_1 + (0.88f * sport_1))));
        let base: vec3<f32> = mix(rubber, edge_1, vec3(rim));
        let foam: f32 = (((sport_1 * wing) * lift_1) * (1f - smoothstep(0.029f, 0.049f, h)));
        dye = mix(shell, base, vec3(max(foam, sole)));
        cord = mix(((leather * 0.23f) + vec3<f32>(0.014f, 0.014f, 0.014f)), vec3<f32>(0.37f, 0.257f, 0.132f), vec3((boot_1 * (0.25f + (0.69f * age_2)))));
        cord = mix(cord, chalk, vec3(((deck_1 * 0.81f) + (sport_1 * 0.76f))));
        dye = mix(dye, cord, vec3(lace));
        relief = mix((0.19f + (0.69f * castSleevecolor_1[0u])), (0.45f + (0.28f * castSleevecolor_1[0u])), lace);
        relief = mix(relief, (0.56f + (0.33f * castSleevecolor_1[0u])), sole);
        castSleevevColor = (dye * relief);
        castSleevetransfer = vec3<f32>(x_1, z, (-0.5f * lace));
        castSleevepiping = vec2<f32>(h, last);
        castSleevewashOut[0u] = min(1f, side_7);
    }
    if (castSleeveelbowFlex_1[2u] != 0f) {
        let _e2780 = castSleevefabricAge();
        let age_3: f32 = _e2780;
        let family: f32 = abs(castSleeveelbowFlex_1[2u]);
        let _e2787 = floor((0.5f * castSleeveelbowFlex_1[1u]));
        let panel: f32 = (_e2787 - (floor((_e2787 / 8f)) * 8f));
        let lot: f32 = (((37f * floor((((age_3 - 0.04f) * 268.42105f) + 0.5f))) + (13f * panel)) + (9f * (family - 1f)));
        let _e2805 = lot;
        let wear: f32 = (_e2805 - (floor((_e2805 / 8f)) * 8f));
        let _e2812 = floor((lot / 8f));
        let cut_3: f32 = (_e2812 - (floor((_e2812 / 5f)) * 5f));
        let shift: f32 = fract((lot * 0.007583f));
        let side_8: f32 = select(1f, -1f, (shift < 0.5f));
        let arm: bool = (castSleeveelbowFlex_1[2u] < 0f);
        center_1 = vec2<f32>((0.5f + (0.22f * (shift - 0.5f))), 0.153f);
        axis_1 = vec2<f32>(1f, ((0.26f * shift) - 0.13f));
        strength = 0.64f;
        if (wear == 1f) {
            center_1 = (center_1 + vec2<f32>(0.19f, (0.174f + (0.19f * shift))));
            axis_1 = vec2<f32>(0.81f, -0.59f);
            strength = 0.67f;
        } else {
            if (wear == 2f) {
                center_1 = vec2<f32>((0.211f + (0.157f * shift)), (0.603f + (0.195f * shift)));
                axis_1 = vec2<f32>(-0.636f, -0.772f);
                strength = 0.74f;
            } else {
                if (wear == 6f) {
                    center_1 = vec2<f32>((0.611f + (0.122f * shift)), (0.455f + (0.313f * shift)));
                    axis_1 = vec2<f32>(0.184f, -0.983f);
                    strength = 0.7f;
                } else {
                    if (wear == 3f) {
                        center_1 = vec2<f32>(0.279f, (0.502f + (0.137f * shift)));
                        axis_1 = vec2<f32>(0.315f, -0.949f);
                        strength = 0.94f;
                    } else {
                        if (wear == 4f) {
                            center_1 = vec2<f32>(0.29f, 0.765f);
                            axis_1 = vec2<f32>(-0.81f, -0.587f);
                            strength = 0.52f;
                        } else {
                            if (wear == 5f) {
                                center_1 = vec2<f32>(0.183f, 0.39f);
                                axis_1 = vec2<f32>(0.784f, -0.621f);
                                strength = 0.76f;
                            } else {
                                if (wear == 7f) {
                                    center_1 = vec2<f32>(0.701f, (0.207f + (0.096f * shift)));
                                    axis_1 = vec2<f32>(0.724f, -0.69f);
                                    strength = 0.827f;
                                }
                            }
                        }
                    }
                }
            }
        }
        woven = castSleevetransfer.xy;
        let _e2879 = arm;
        if _e2879 {
            outside = (sign(castSleeveyokeY_1[3u]) * side_8);
            woven = vec2<f32>(((0.5f + (2.31f * castSleeveposition_1[0u])) - (0.46f * castSleeveposition_1[2u])), (0.05f - (1.47f * castSleeveposition_1[1u])));
            center_1 = vec2<f32>(0.47f, (0.097f + (0.74f * shift)));
            axis_1 = vec2<f32>(0.565f, (outside * 0.825f));
            strength = (strength * select(0.27f, 1.24f, (outside > 0f)));
        } else {
            if (side_8 < 0f) {
                woven[0u] = (1f - woven[0u]);
            }
        }
        let d_4: vec2<f32> = ((woven - center_1) * vec2<f32>(1f, 1.31f));
        let scale: f32 = (0.972f + (0.536f * fract((lot * 0.0231f))));
        if (wear < 2f) {
            local_7 = 0.763f;
        } else {
            local_7 = (1.086f + (0.65f * shift));
        }
        let across_1: f32 = local_7;
        let _e2931 = axis_1;
        let _e2937 = vec2<f32>(-(axis_1[1u]), axis_1[0u]);
        let _e2952 = (vec2<f32>(0.543f, 0.175f) + (((mat2x2<f32>(vec2<f32>(_e2931.x, _e2931.y), vec2<f32>(_e2937.x, _e2937.y)) * d_4) * vec2<f32>(1f, across_1)) * scale));
        castSleevetransfer = vec3<f32>(_e2952.x, _e2952.y, castSleevetransfer.z);
        castSleevetransfer[2u] = (castSleevetransfer[2u] * strength);
        trim = 0f;
        let _e2963 = arm;
        let _e2965 = hood;
        let _e2967 = (!(_e2963) && !(_e2965));
        phi_3523_ = _e2967;
        if _e2967 {
            phi_3523_ = (castSleeveelbowFlex_1[3u] < 0f);
        }
        let _e2972 = phi_3523_;
        if _e2972 {
            let _e2974 = (family == 4f);
            phi_3535_ = _e2974;
            if _e2974 {
                phi_3535_ = ((panel == 2f) || (cut_3 == 1f));
            }
            let _e2981 = phi_3535_;
            phi_3541_ = _e2981;
            if _e2981 {
                phi_3541_ = (castSleeveuv_1[1u] < 0.5f);
            }
            let _e2986 = phi_3541_;
            if _e2986 {
                trim = 1f;
            }
            let _e2987 = family;
            let _e2989 = panel;
            let _e2992 = cut_3;
            if (((_e2987 == 1f) && (_e2989 == 0f)) && (_e2992 > 2f)) {
                trim = 2f;
            }
            let _e2996 = (family == 1f);
            phi_3569_ = _e2996;
            if _e2996 {
                let _e2998 = (panel == 7f);
                phi_3568_ = _e2998;
                if !(_e2998) {
                    let _e3000 = panel;
                    let _e3002 = cut_3;
                    phi_3568_ = ((_e3000 == 0f) && (_e3002 == 1f));
                }
                phi_3569_ = phi_3568_;
            }
            let _e3008 = phi_3569_;
            if _e3008 {
                trim = 3f;
            }
        }
        let _e3009 = castSleeveposition_1;
        castSleevevClothCut = vec4<f32>(_e3009.x, _e3009.y, _e3009.z, (wear + (8f * trim)));
        let _e3019 = castSleeveelbowFlex_1[3u];
        let _e3021 = family;
        let _e3024 = wear;
        if (((_e3019 > 0f) && (_e3021 == 1f)) && (_e3024 >= 2f)) {
            castSleevewashOut = vec3<f32>(vec2<f32>(0.65f, 0.31f).x, vec2<f32>(0.65f, 0.31f).y, castSleevewashOut.z);
        }
        if (castSleeveelbowFlex_1[3u] < 0f) {
            if (family == 1f) {
                local_8 = 0.56f;
            } else {
                local_8 = select(0.88f, 0.52f, (family == 3f));
            }
            castSleevewashOut[1u] = local_8;
            if (family == 1f) {
                castSleevewashOut[0u] = 0.59f;
            }
            let _e3047 = (castSleeveelbowFlex_1[2u] == 2f);
            phi_3625_ = _e3047;
            if _e3047 {
                phi_3625_ = (castSleeveanchor_1[3u] == 0f);
            }
            let _e3052 = phi_3625_;
            phi_3631_ = _e3052;
            if _e3052 {
                phi_3631_ = (castSleeveanchor_1[1u] > 0f);
            }
            let _e3057 = phi_3631_;
            let _e3058 = age_3;
            if (_e3057 && (_e3058 > 0.44f)) {
                castSleevevColor = (castSleevecolor_1 * vec3<f32>(3.25f, 3.22f, 3.36f));
                castSleevewashOut[0u] = 0.47f;
            }
            if (family == 3f) {
                castSleevewashOut[0u] = 0.88f;
                if (castSleeveuv_1[1u] < 0.5f) {
                    castSleevevColor = (castSleevevColor * vec3<f32>(0.64935f, 1.31579f, 1.44928f));
                }
            } else {
                if (family == 4f) {
                    castSleevewashOut[0u] = 0.76f;
                    if (castSleeveelbowFlex_1[2u] > 0f) {
                        local_9 = smoothstep(0.416f, 0.461f, -(castSleeveposition_1[1u]));
                    } else {
                        local_9 = smoothstep(0.477f, 0.508f, -(castSleeveposition_1[1u]));
                    }
                    let rib: f32 = local_9;
                    castSleevevColor = (castSleevevColor * (1f - (rib * (0.25f + (0.33f * age_3)))));
                }
            }
            let _e3095 = family;
            let _e3097 = age_3;
            let _e3100 = panel;
            if (((_e3095 == 1f) && (_e3097 > 0.33f)) && (_e3100 == 0f)) {
                let bind: f32 = smoothstep(0.051f, 0.088f, castSleeveposition_1[1u]);
                let raglan: f32 = smoothstep(0.102f, 0.137f, (abs(castSleeveposition_1[0u]) + (0.4f * castSleeveposition_1[1u])));
                if (castSleeveelbowFlex_1[2u] < 0f) {
                    local_10 = 1f;
                } else {
                    local_10 = max(bind, (raglan * smoothstep(-0.095f, 0.029f, castSleeveposition_1[1u])));
                }
                let trim_1: f32 = local_10;
                let sleeveDye: vec3<f32> = select(vec3<f32>(0.105f, 0.187f, 0.317f), vec3<f32>(0.26f, 0.062f, 0.082f), vec3((cut_3 > 3f)));
                castSleevevColor = (castSleevevColor * mix(vec3<f32>(1f, 1f, 1f), sleeveDye, vec3(trim_1)));
            }
        }
        if (panel > 0f) {
            y = castSleeveposition_1[1u];
            let sleeve: bool = (castSleeveelbowFlex_1[2u] < 0f);
            let seam: f32 = (abs(castSleeveposition_1[0u]) + (0.49f * y));
            let _e3148 = sleeve;
            if _e3148 {
                local_11 = 1f;
            } else {
                local_11 = max(smoothstep(0.063f, 0.096f, y), (smoothstep(0.088f, 0.147f, seam) * smoothstep(-0.104f, 0.021f, y)));
            }
            let raglan_1: f32 = local_11;
            let _e3159 = (family == 2f);
            phi_3801_ = _e3159;
            if _e3159 {
                phi_3801_ = (castSleeveanchor_1[3u] == 0f);
            }
            let _e3164 = phi_3801_;
            phi_3807_ = _e3164;
            if _e3164 {
                phi_3807_ = (castSleeveanchor_1[1u] > 0f);
            }
            let _e3169 = phi_3807_;
            let _e3170 = sleeve;
            let facing_1: f32 = select(0f, 1f, (_e3169 && !(_e3170)));
            let _e3175 = (family == 4f);
            phi_3820_ = _e3175;
            if _e3175 {
                phi_3820_ = (castSleeveuv_1[0u] > 0.5f);
            }
            let _e3180 = phi_3820_;
            phi_3826_ = _e3180;
            if _e3180 {
                phi_3826_ = (castSleeveuv_1[0u] < 0.75f);
            }
            let _e3185 = phi_3826_;
            phi_3832_ = _e3185;
            if _e3185 {
                phi_3832_ = (castSleeveuv_1[1u] > 0.5f);
            }
            let cord_1: f32 = select(0f, 1f, phi_3832_);
            let chest: f32 = smoothstep(-0.134f, -0.066f, (y - (0.102f * abs(castSleeveposition_1[0u]))));
            if (family == 1f) {
                local_12 = 1f;
            } else {
                if (family == 2f) {
                    local_13 = 2.37f;
                } else {
                    local_13 = select(2.12f, 2.07f, (family == 3f));
                }
                local_12 = local_13;
            }
            let depth_1: f32 = local_12;
            let gold: vec3<f32> = (mix(vec3<f32>(0.91f, 0.239f, 0.055f), vec3<f32>(1.08f, 0.508f, 0.149f), vec3(age_3)) * depth_1);
            let rib_1: vec3<f32> = (mix(vec3<f32>(0.086f, 0.101f, 0.138f), vec3<f32>(0.293f, 0.323f, 0.36f), vec3(age_3)) * depth_1);
            if (panel == 1f) {
                castSleevevColor = (mix(castSleeveinstanceColor_1, gold, vec3(max(raglan_1, facing_1))) * castSleevecolor_1[0u]);
                let _e3230 = sleeve;
                let _e3231 = family;
                if (_e3230 && (_e3231 > 1f)) {
                    castSleevevColor = (castSleevevColor * (1f - (0.58f * smoothstep(0.39f, 0.517f, -(y)))));
                }
            } else {
                if ((panel == 2f) || (panel == 6f)) {
                    let drape: f32 = ((0.018f * castSleeveposition_1[0u]) + (0.044f * castSleeveposition_1[2u]));
                    castSleevepiping = vec2<f32>(((((y + 0.101f) + (0.047f * age_3)) + drape) + select(0f, 0.019f, sleeve)), select(2f, 1f, (panel == 2f)));
                    let _e3267 = sleeve;
                    let _e3268 = family;
                    if (_e3267 && (_e3268 == 1f)) {
                        castSleevepiping[0u] = (castSleevepiping[0u] + 0.061f);
                    }
                    let _e3275 = hood;
                    if _e3275 {
                        castSleevepiping[1u] = 0f;
                    }
                } else {
                    if (panel == 3f) {
                        castSleevevColor = (mix(castSleeveinstanceColor_1, rib_1, vec3(max(facing_1, raglan_1))) * castSleevecolor_1[0u]);
                    } else {
                        if (panel == 4f) {
                            let _e3291 = sleeve;
                            if _e3291 {
                                local_14 = (0.086f + (0.018f * age_3));
                            } else {
                                local_14 = (0.079f - (0.221f * abs(castSleeveposition_1[0u])));
                            }
                            let rise: f32 = local_14;
                            castSleevepiping = vec2<f32>(((y + rise) + (0.094f * castSleeveposition_1[2u])), (3f + age_3));
                            if (castSleeveanchor_1[3u] < 0f) {
                                let _e3314 = castSleevesleeveStation();
                                let _e3316 = castSleeveyokeY_1[3u];
                                param_29 = _e3314;
                                param_30 = sign(_e3316);
                                let _e3318 = castSleevearmholevf2f1_((&param_29), (&param_30));
                                let join: vec3<f32> = _e3318;
                                castSleevepiping[0u] = mix(castSleevepiping[0u], (((join[1u] + 0.079f) - (0.221f * abs(join[0u]))) + (0.094f * join[2u])), smoothstep(0.26f, 0.96f, -(castSleeveanchor_1[3u])));
                            }
                            if (facing_1 > 0f) {
                                castSleevepiping[0u] = 0.12f;
                            }
                            let _e3342 = sleeve;
                            let _e3344 = family;
                            let _e3346 = (!(_e3342) && (_e3344 == 1f));
                            phi_4059_ = _e3346;
                            if _e3346 {
                                phi_4059_ = (castSleeveuv_1[0u] > 0.5f);
                            }
                            let _e3351 = phi_4059_;
                            phi_4066_ = _e3351;
                            if _e3351 {
                                phi_4066_ = (castSleeveuv_1[1u] < 0.8f);
                            }
                            let _e3356 = phi_4066_;
                            let _e3357 = y;
                            if (_e3356 && (_e3357 > 0f)) {
                                castSleevepiping[1u] = 0f;
                            }
                        } else {
                            if (panel == 5f) {
                                let facingDye: vec3<f32> = (mix(vec3<f32>(0.215f, 0.311f, 0.397f), vec3<f32>(0.841f, 0.79f, 0.663f), vec3(age_3)) * depth_1);
                                castSleevevColor = (mix(castSleeveinstanceColor_1, facingDye, vec3(max(facing_1, raglan_1))) * castSleevecolor_1[0u]);
                            } else {
                                if (panel == 7f) {
                                    castSleevevColor = (castSleevevColor * (1f - (0.64f * max(facing_1, select(chest, 1f, sleeve)))));
                                }
                            }
                        }
                    }
                }
            }
            let _e3389 = family;
            let _e3391 = panel;
            let _e3394 = facing_1;
            let _e3396 = (((_e3389 == 2f) && (_e3391 == 7f)) && (_e3394 > 0f));
            phi_4129_ = _e3396;
            if _e3396 {
                phi_4129_ = (castSleeveelbowFlex_1[3u] < 0f);
            }
            let _e3401 = phi_4129_;
            if _e3401 {
                castSleevevColor = (castSleevecolor_1 * vec3<f32>(1.75f, 1.056f, 0.569f));
                castSleevewashOut[0u] = 0.69f;
            }
            let _e3406 = (family == 3f);
            phi_4146_ = _e3406;
            if _e3406 {
                phi_4146_ = (castSleeveelbowFlex_1[3u] < 0f);
            }
            let _e3411 = phi_4146_;
            if _e3411 {
                castSleevewashOut[0u] = 0.97f;
            }
            if (cord_1 > 0f) {
                castSleevevColor = (vec3<f32>(0.56f, 0.532f, 0.408f) * castSleevecolor_1[0u]);
            }
        }
        let _e3420 = (castSleeveelbowFlex_1[2u] == 2f);
        phi_4168_ = _e3420;
        if !(_e3420) {
            phi_4168_ = (castSleeveelbowFlex_1[2u] == 3f);
        }
        let _e3426 = phi_4168_;
        phi_4174_ = _e3426;
        if _e3426 {
            phi_4174_ = (castSleeveuv_1[0u] > 0.5f);
        }
        let _e3431 = phi_4174_;
        phi_4180_ = _e3431;
        if _e3431 {
            phi_4180_ = (castSleeveuv_1[0u] < 0.75f);
        }
        let _e3436 = phi_4180_;
        phi_4186_ = _e3436;
        if _e3436 {
            phi_4186_ = (castSleeveuv_1[1u] > 0.5f);
        }
        let _e3441 = phi_4186_;
        if _e3441 {
            if (cut_3 < 1f) {
                local_15 = vec3<f32>(0.17f, 0.254f, 0.321f);
            } else {
                if (cut_3 < 2f) {
                    local_16 = vec3<f32>(0.87f, 0.917f, 0.953f);
                } else {
                    if (cut_3 < 3f) {
                        local_17 = vec3<f32>(0.49f, 0.337f, 0.219f);
                    } else {
                        local_17 = select(vec3<f32>(1.21f, 1.12f, 0.894f), vec3<f32>(0.144f, 0.17f, 0.19f), vec3((cut_3 < 4f)));
                    }
                    local_16 = local_17;
                }
                local_15 = local_16;
            }
            cotton = local_15;
            castSleevevColor = ((castSleevecolor_1 * cotton) * (0.81f + (0.33f * age_3)));
        }
        let raised_1: f32 = smoothstep(-0.169f, 0.085f, castSleeveposition_1[1u]);
        let hem_1: f32 = smoothstep(0.251f, 0.474f, (-(castSleeveposition_1[1u]) + ((0.16f * castSleeveposition_1[0u]) * side_8)));
        let faded: f32 = ((0.074f + (0.245f * shift)) * raised_1);
        let soil: f32 = ((0.19f + (0.51f * fract((lot * 0.0933f)))) * hem_1);
        castSleevevColor = (castSleevevColor * (mix(vec3<f32>(1f, 1f, 1f), vec3<f32>(0.68f, 0.427f, 0.257f), vec3(soil)) * (1f + faded)));
        let _e3497 = (castSleeveelbowFlex_1[2u] == 2f);
        phi_4290_ = _e3497;
        if _e3497 {
            phi_4290_ = (castSleevepiping[1u] == 0f);
        }
        let _e3502 = phi_4290_;
        if _e3502 {
            path = (abs(castSleeveposition_1[0u]) + (1.25f * max(0f, (castSleeveposition_1[2u] + 0.036f))));
            castSleevepiping = vec2<f32>(path, (-6f + castSleeveposition_1[1u]));
        }
        castSleevevColor = (castSleevevColor * occlusion);
        let _e3520 = waistband;
        let _e3522 = waistband;
        if ((_e3520 < 0.5f) && (_e3522 > -0.156f)) {
            castSleevetransfer = vec3<f32>((castSleeveposition_1[0u] - select(0f, 1f, (family == 4f))), (castSleeveposition_1[2u] + select(0f, 1f, (age_3 < 0.59f))), (-1f - waistband));
        }
        if (castSleeveelbowFlex_1[2u] < 0f) {
            local_18 = 1f;
        } else {
            local_18 = (smoothstep(0.236f, 0.398f, -(castSleeveposition_1[1u])) * clamp((11f * dot(castSleevenormal_1.xz, castSleeveposition_1.xz)), -1f, 1f));
        }
        castSleevewashOut[2u] = local_18;
    }
    castSleevepoint_1 = transformed;
    castSleevesurface_1 = transformedNormal;
    let _e3559 = transformed;
    return;
}

struct castSleeveArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,manchor:vec4f,myokeX:vec4f,myokeY:vec4f,myokeZ:vec4f,mbloodCoord:vec3f,melbowFlex:vec4f,mstride:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mcenter:vec4f}
struct castSleeveResult {mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f,mpoint:vec3f,msurface:vec3f}
fn castSleeveWarp(args:castSleeveArgs)->castSleeveResult{
castSleeveposition_1=args.mposition;
castSleevenormal_1=args.mnormal;
castSleeveuv_1=args.muv;
castSleevecolor_1=args.mcolor;
castSleeveinstanceColor_1=args.minstanceColor;
castSleeveanchor_1=args.manchor;
castSleeveyokeX_1=args.myokeX;
castSleeveyokeY_1=args.myokeY;
castSleeveyokeZ_1=args.myokeZ;
castSleevebloodCoord_1=args.mbloodCoord;
castSleeveelbowFlex_1=args.melbowFlex;
castSleevestride_1=args.mstride;
castSleeveaxisA_1=args.maxisA;
castSleeveaxisB_1=args.maxisB;
castSleeveaxisC_1=args.maxisC;
castSleevecenter_2=args.mcenter;
castSleevemain_1();
var value:castSleeveResult;
value.mvMapUv=castSleevevMapUv;
value.mvColor=castSleevevColor;
value.mtransfer=castSleevetransfer;
value.mwashOut=castSleevewashOut;
value.mpiping=castSleevepiping;
value.mvClothCut=castSleevevClothCut;
value.mpoint=castSleevepoint_1;
value.msurface=castSleevesurface_1;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castSleeveArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;
{ let end=u32(castPose[62u]);
if(!taken&&instance<end){
let blocks=select(40u,9u,bwCastCompact());
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
let vi=select(0u,sampleId,sampleId<select(7680u,1608u,bwCastCompact()));
bwPickedIndex=castU(36278u+vi);
bwPickedPose=u32(castPose[0u])+id*19u;
bwChannel0=0u;bwChannel1=4947u;bwChannel2=8245u;bwChannel3=13192u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[63u]);
if(!taken&&instance<end){
let blocks=select(13u,5u,bwCastCompact());
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
let vi=select(0u,sampleId,sampleId<select(2352u,864u,bwCastCompact()));
bwPickedIndex=castU(53528u+vi);
bwPickedPose=u32(castPose[1u])+id*19u;
bwChannel0=21979u;bwChannel1=23284u;bwChannel2=24154u;bwChannel3=25459u;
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
var attributes:castSleeveArgs;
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
attributes.melbowFlex=vec4f(0.,0.,0.,1.);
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
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;
{ let end=u32(castPose[64u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/6u;
let sampleId=(block%6u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(984u,${farCount(3)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(60918u,${farStart(3)}u,light)+vi);
bwPickedPose=u32(castPose[2u])+id*20u;
bwChannel0=27940u;bwChannel1=28627u;bwChannel2=29085u;bwChannel3=29772u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[65u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(42u,${Math.ceil(farCount(3)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<7980u);
 bwPickedIndex=castBothU(646010u+vi);
 bwChannel0=30951u;bwChannel1=310997u;bwChannel2=313999u;bwChannel3=318502u;
}else{
 if(sampleId>=select(984u,${farCount(3)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(60918u,${farStart(3)}u,light)+sampleId);
 bwChannel0=27940u;bwChannel1=28627u;bwChannel2=29085u;bwChannel3=29772u;
}
bwPickedPose=u32(castPose[3u])+id*20u;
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
let poseStride=castPose[castOffset+19u];
var attributes:castSleeveArgs;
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
attributes.melbowFlex=vec4f(0.,0.,0.,1.);
attributes.mstride=vec4f(poseStride,0.,0.,1.);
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
{ let end=u32(castPose[88u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/6u;
let sampleId=(block%6u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1008u,${farCount(27)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(313108u,${farStart(27)}u,light)+vi);
bwPickedPose=u32(castPose[26u])+id*31u;
bwChannel0=153336u;bwChannel1=153921u;bwChannel2=154311u;bwChannel3=154896u;bwChannel4=310962u;bwChannel5=155774u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[89u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(55u,${Math.ceil(farCount(27)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<10560u);
 bwPickedIndex=castBothU(4467864u+vi);
 bwChannel0=2203489u;bwChannel1=2209024u;bwChannel2=2212714u;bwChannel3=2218249u;bwChannel4=4447568u;bwChannel5=2226552u;
}else{
 if(sampleId>=select(1008u,${farCount(27)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(313108u,${farStart(27)}u,light)+sampleId);
 bwChannel0=153336u;bwChannel1=153921u;bwChannel2=154311u;bwChannel3=154896u;bwChannel4=310962u;bwChannel5=155774u;
}
bwPickedPose=u32(castPose[27u])+id*31u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[90u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/9u;
let sampleId=(block%9u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1620u,${farCount(29)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(324280u,${farStart(29)}u,light)+vi);
bwPickedPose=u32(castPose[28u])+id*31u;
bwChannel0=157058u;bwChannel1=157982u;bwChannel2=158598u;bwChannel3=159522u;bwChannel4=320892u;bwChannel5=160908u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[91u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(134u,${Math.ceil(farCount(29)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<25680u);
 bwPickedIndex=castBothU(4624548u+vi);
 bwChannel0=2239212u;bwChannel1=2252496u;bwChannel2=2261352u;bwChannel3=2274636u;bwChannel4=4575840u;bwChannel5=2294562u;
}else{
 if(sampleId>=select(1620u,${farCount(29)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(324280u,${farStart(29)}u,light)+sampleId);
 bwChannel0=157058u;bwChannel1=157982u;bwChannel2=158598u;bwChannel3=159522u;bwChannel4=320892u;bwChannel5=160908u;
}
bwPickedPose=u32(castPose[29u])+id*31u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[92u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/7u;
let sampleId=(block%7u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1260u,${farCount(31)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(333886u,${farStart(31)}u,light)+vi);
bwPickedPose=u32(castPose[30u])+id*31u;
bwChannel0=162950u;bwChannel1=163676u;bwChannel2=164160u;bwChannel3=164886u;bwChannel4=331224u;bwChannel5=165975u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[93u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(108u,${Math.ceil(farCount(31)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<20640u);
 bwPickedIndex=castBothU(4767940u+vi);
 bwChannel0=2325114u;bwChannel1=2335815u;bwChannel2=2342949u;bwChannel3=2353650u;bwChannel4=4728702u;bwChannel5=2369702u;
}else{
 if(sampleId>=select(1260u,${farCount(31)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(333886u,${farStart(31)}u,light)+sampleId);
 bwChannel0=162950u;bwChannel1=163676u;bwChannel2=164160u;bwChannel3=164886u;bwChannel4=331224u;bwChannel5=165975u;
}
bwPickedPose=u32(castPose[31u])+id*31u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[94u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/9u;
let sampleId=(block%9u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(1620u,${farCount(33)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(345310u,${farStart(33)}u,light)+vi);
bwPickedPose=u32(castPose[32u])+id*31u;
bwChannel0=167573u;bwChannel1=168497u;bwChannel2=169113u;bwChannel3=170037u;bwChannel4=341922u;bwChannel5=171423u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[95u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(134u,${Math.ceil(farCount(33)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<25680u);
 bwPickedIndex=castBothU(4934704u+vi);
 bwChannel0=2394290u;bwChannel1=2407574u;bwChannel2=2416430u;bwChannel3=2429714u;bwChannel4=4885996u;bwChannel5=2449640u;
}else{
 if(sampleId>=select(1620u,${farCount(33)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(345310u,${farStart(33)}u,light)+sampleId);
 bwChannel0=167573u;bwChannel1=168497u;bwChannel2=169113u;bwChannel3=170037u;bwChannel4=341922u;bwChannel5=171423u;
}
bwPickedPose=u32(castPose[33u])+id*31u;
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
let poseYokeX=castFour(castOffset+19u);
let poseYokeY=castFour(castOffset+23u);
let poseElbowFlex=castFour(castOffset+27u);
var attributes:castSleeveArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=poseYokeX;
attributes.myokeY=poseYokeY;
attributes.myokeZ=vec4f(0.);
attributes.mbloodCoord=modelBloodCoord;
attributes.melbowFlex=poseElbowFlex;
attributes.mstride=vec4f(0.);
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
let warped=castSleeveWarp(args);var result:VertexOutput;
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
