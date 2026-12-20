import {textures as images,surface} from "./outbreak/cast/art/skin.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearSkin_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<private> castSkinposition_1: vec3<f32>;
var<private> castSkinelbowFlex_1: vec4<f32>;
var<private> castSkinanchor_1: vec4<f32>;
var<private> castSkinyokeX_1: vec4<f32>;
var<private> castSkinuv_1: vec2<f32>;
var<private> castSkinvMapUv: vec2<f32>;
var<private> castSkinvColor: vec3<f32>;
var<private> castSkincolor_1: vec3<f32>;
var<private> castSkininstanceColor_1: vec3<f32>;
var<private> castSkinyokeY_1: vec4<f32>;
var<private> castSkinnormal_1: vec3<f32>;
var<private> castSkinyokeZ_1: vec4<f32>;
var<private> castSkindermis: vec3<f32>;
var<private> castSkindrift_1: f32;
var<private> castSkinaxisA_1: vec4<f32>;
var<private> castSkinaxisB_1: vec4<f32>;
var<private> castSkinaxisC_1: vec4<f32>;
var<private> castSkincenter_1: vec4<f32>;
var<private> castSkindryness: f32;
var<private> castSkinpoint_1: vec3<f32>;
var<private> castSkinsurface: vec3<f32>;


fn castSkinarmholevf2f1_(d: ptr<function, vec2<f32>>, side: ptr<function, f32>) -> vec3<f32> {
    var up: f32;
    up = ((*side) * (*d)[0u]);
    return vec3<f32>(((*side) * (((0.156f - (0.015f * up)) - ((0.013f * (*d)[1u]) * (*d)[1u])) - (0.002f * (*d)[1u]))), (((0.069f * up) - 0.009f) + (0.004f * (*d)[1u])), ((0.081f * (*d)[1u]) + ((0.008f * (*d)[1u]) * (*d)[1u])));
}

fn castSkinjerseyPullvf2vf3f1f1f1_(n: ptr<function, vec2<f32>>, down: ptr<function, vec3<f32>>, cut: ptr<function, f32>, bend: ptr<function, f32>, side_1: ptr<function, f32>) -> f32 {
    var pull: f32;
    var caught: f32;
    let slack: f32 = clamp((1f + (*down)[1u]), 0f, 1f);
    let high: f32 = max(0f, -(dot((*n), (*down).xz)));
    pull = (((((0.066f * (*cut)) + (0.006f * dot((*n), (*down).xz))) - (slack * (0.011f + (0.008f * high)))) - ((0.012f * (*bend)) * max(0f, (*n)[1u]))) + ((0.006f * (*side_1)) * (*n)[0u]));
    caught = min(0f, (pull + 0.034f));
    return (pull + ((caught * caught) / (0.009f - caught)));
}

fn castSkinclothCofactormf33_(m: ptr<function, mat3x3<f32>>) -> mat3x3<f32> {
    let _e313 = (*m)[1];
    let _e315 = (*m)[2];
    let _e316 = cross(_e313, _e315);
    let _e318 = (*m)[2];
    let _e320 = (*m)[0];
    let _e321 = cross(_e318, _e320);
    let _e323 = (*m)[0];
    let _e325 = (*m)[1];
    let _e326 = cross(_e323, _e325);
    return mat3x3<f32>(vec3<f32>(_e316.x, _e316.y, _e316.z), vec3<f32>(_e321.x, _e321.y, _e321.z), vec3<f32>(_e326.x, _e326.y, _e326.z));
}

fn castSkinshoulderBlend() -> vec4<f32> {
    return normalize(mix(vec4<f32>(0f, 0f, 0f, 1f), castSkinyokeX_1, vec4(-(castSkinanchor_1[3u]))));
}

fn castSkintuckEdgef1_(d_1: ptr<function, f32>) -> vec2<f32> {
    var profile: vec2<f32>;
    var slope: vec2<f32>;
    let x: vec2<f32> = vec2<f32>((*d_1), ((1.36f * (*d_1)) - 1.65f));
    profile = (vec2(1f) / (vec2(1f) + (x * x)));
    slope = (((x * -2f) * profile) * profile);
    return vec2<f32>((profile[0u] - (0.72f * profile[1u])), (slope[0u] - (0.9792f * slope[1u])));
}

fn castSkinsleeveFoldvf2f1f1_(station: ptr<function, vec2<f32>>, side_2: ptr<function, f32>, t: ptr<function, f32>) -> vec2<f32> {
    var param: f32;
    let hang: f32 = (((*side_2) * 2f) * ((castSkinyokeX_1[0u] * castSkinyokeX_1[1u]) + (castSkinyokeX_1[2u] * castSkinyokeX_1[3u])));
    let pit: f32 = (1f - smoothstep(-0.82f, 0.21f, ((*side_2) * (*station)[0u])));
    let slack_1: f32 = (((pit * (*t)) * (1f - (*t))) * (0.024f + (0.019f * hang)));
    let _e348 = slack_1;
    param = (24f * ((((*t) - 0.42f) + (0.092f * (*station)[1u])) - (0.074f * hang)));
    let _e359 = castSkintuckEdgef1_((&param));
    return (_e359 * _e348);
}

fn castSkinsleeveStation() -> vec2<f32> {
    return ((castSkinanchor_1.xy - vec2<f32>(0.12f, -0.134f)) * 50f);
}

fn castSkinforearmSpin() -> vec4<f32> {
    var halfTurn: f32;
    let station_1: f32 = dot((castSkinposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
    let size: f32 = (castSkinelbowFlex_1[2u] * 100f);
    halfTurn = (((size - floor((size + 0.5f))) * 1.25f) * smoothstep(-0.235f, -0.039f, station_1));
    let _e332 = (vec3<f32>(0f, 0.808028f, -0.589145f) * sin(halfTurn));
    return vec4<f32>(_e332.x, _e332.y, _e332.z, cos(halfTurn));
}

fn castSkinarmTurnf1_(a: ptr<function, f32>) -> mat2x2<f32> {
    return mat2x2<f32>(vec2<f32>(cos((*a)), -(sin((*a)))), vec2<f32>(sin((*a)), cos((*a))));
}

fn castSkinwristTurn() -> mat2x2<f32> {
    var param_1: f32;
    let along: f32 = dot((castSkinposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
    param_1 = ((2.5f - castSkinelbowFlex_1[3u]) * smoothstep(-0.057f, 0.044f, along));
    let _e323 = castSkinarmTurnf1_((&param_1));
    return _e323;
}

fn castSkinshoulderTurnvf4vf3_(q: ptr<function, vec4<f32>>, p: ptr<function, vec3<f32>>) -> vec3<f32> {
    return ((*p) + (cross((*q).xyz, (cross((*q).xyz, (*p)) + ((*p) * (*q)[3u]))) * 2f));
}

fn castSkinelbowStation() -> f32 {
    return dot((castSkinposition_1.yz + vec2<f32>(0.305f, 0f)), vec2<f32>(-0.950796f, 0.309816f));
}

fn castSkingripWeightu1_(code: ptr<function, u32>) -> f32 {
    var middle: f32;
    var little: f32;
    var offset: f32;
    if (castSkinelbowFlex_1[1u] == 0f) {
        return 0f;
    }
    let _e320 = (*code);
    let digit: u32 = ((_e320 >> bitcast<u32>(18u)) & 7u);
    let bits: u32 = (bitcast<u32>(castSkinelbowFlex_1[1u]) - 8388608u);
    if (digit == 0u) {
        let _e330 = bits;
        let _e334 = bits;
        return ((f32((((_e330 & 63u) << bitcast<u32>(1u)) | (_e334 >> bitcast<u32>(31u)))) / 63f) - 1f);
    }
    if (digit == 4u) {
        let _e343 = bits;
        return ((f32(((_e343 >> bitcast<u32>(24u)) & 63u)) / 31f) - 1f);
    }
    let _e350 = bits;
    middle = ((f32(((_e350 >> bitcast<u32>(6u)) & 127u)) / 63f) - 1f);
    let _e357 = bits;
    little = ((f32(((_e357 >> bitcast<u32>(13u)) & 63u)) / 31f) - 1f);
    if (digit == 1u) {
        return middle;
    }
    if (digit == 3u) {
        return little;
    }
    let _e370 = bits;
    offset = ((f32(((_e370 >> bitcast<u32>(19u)) & 31u)) - 15f) * 0.021f);
    return clamp((mix(middle, little, 0.6f) + offset), -1f, 1f);
}

fn castSkinelbowTurnf1_(rate: ptr<function, f32>) -> mat2x2<f32> {
    var param_2: f32;
    var phi_126_: bool;
    var phi_127_: bool;
    (*rate) = 0f;
    let _e316 = (castSkinelbowFlex_1[0u] == 0f);
    phi_127_ = _e316;
    if !(_e316) {
        let _e320 = (castSkinelbowFlex_1[2u] > 0f);
        phi_126_ = _e320;
        if _e320 {
            phi_126_ = (castSkinelbowFlex_1[3u] <= 1f);
        }
        phi_127_ = phi_126_;
    }
    let _e327 = phi_127_;
    if _e327 {
        return mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));
    }
    let _e328 = castSkinelbowStation();
    let t_1: f32 = clamp((0.5f + (_e328 / 0.212f)), 0f, 1f);
    let _e333 = castSkinelbowFlex_1[0u];
    let _e335 = t_1;
    let _e337 = t_1;
    (*rate) = (((28.301888f * _e333) * _e335) * (1f - _e337));
    param_2 = (((castSkinelbowFlex_1[0u] * t_1) * t_1) * (3f - (2f * t_1)));
    let _e350 = castSkinarmTurnf1_((&param_2));
    return _e350;
}

fn castSkinmain_1() {
    var param_3: f32;
    var gripCode: u32;
    var grip: f32;
    var carpus: vec4<f32>;
    var param_4: u32;
    var fitted: vec3<f32>;
    var occlusion: f32;
    var hood: bool;
    var waistband: f32;
    var fastened: f32;
    var overcoat: f32;
    var looseTop: f32;
    var size_1: f32;
    var local: f32;
    var t_2: f32;
    var upper: f32;
    var lower: f32;
    var biceps: f32;
    var forearm: f32;
    var growth: f32;
    var radial: vec2<f32>;
    var depth: f32;
    var objectNormal: vec3<f32>;
    var param_5: vec4<f32>;
    var param_6: vec3<f32>;
    var local_1: f32;
    var axis: vec3<f32>;
    var local_2: vec3<f32>;
    var local_3: vec3<f32>;
    var local_4: vec3<f32>;
    var param_7: vec4<f32>;
    var param_8: vec3<f32>;
    var n_1: vec3<f32>;
    var param_9: vec2<f32>;
    var param_10: f32;
    var param_11: f32;
    var param_12: vec4<f32>;
    var param_13: vec3<f32>;
    var outward: vec3<f32>;
    var lift: f32;
    var m_1: mat3x3<f32>;
    var lengths: vec3<f32>;
    var lockWeight: f32;
    var raised: vec3<f32>;
    var local_5: vec3<f32>;
    var param_14: mat3x3<f32>;
    var local_6: f32;
    var n_2: vec2<f32>;
    var down_1: vec3<f32>;
    var cut_1: f32;
    var bend_1: f32;
    var edge: f32;
    var param_15: vec2<f32>;
    var param_16: vec3<f32>;
    var param_17: f32;
    var param_18: f32;
    var param_19: f32;
    var gap: f32;
    var contact_1: f32;
    var shade_1: f32;
    var runoff: vec2<f32>;
    var point: vec4<f32>;
    var offset_1: vec3<f32>;
    var posed: vec3<f32>;
    var line: f32;
    var cover: f32;
    var jaw: f32;
    var sweep_1: f32;
    var free: f32;
    var pin: f32;
    var chest: mat3x3<f32>;
    var bend_2: mat3x3<f32>;
    var slope_1: f32;
    var across: vec3<f32>;
    var columnFactors: vec3<f32>;
    var shift: mat3x3<f32>;
    var plane: vec3<f32>;
    var param_20: mat3x3<f32>;
    var visible: f32;
    var shade_2: vec3<f32>;
    var transformed: vec3<f32>;
    var param_21: vec4<f32>;
    var param_22: vec3<f32>;
    var curve: vec3<f32>;
    var rounding: f32;
    var param_23: vec4<f32>;
    var param_24: vec3<f32>;
    var param_25: vec2<f32>;
    var param_26: f32;
    var ring: vec3<f32>;
    var param_27: vec2<f32>;
    var param_28: f32;
    var param_29: f32;
    var centre: vec3<f32>;
    var param_30: vec4<f32>;
    var param_31: vec3<f32>;
    var param_32: vec4<f32>;
    var param_33: vec3<f32>;
    var p_2: vec4<f32>;
    var local_7: vec3<f32>;
    var pin_1: f32;
    var face: f32;
    var bend_3: f32;
    var phi_670_: bool;
    var phi_676_: bool;
    var phi_682_: bool;
    var phi_694_: bool;
    var phi_711_: bool;
    var phi_712_: bool;
    var phi_836_: bool;
    var phi_1238_: bool;
    var phi_1377_: bool;
    var phi_1670_: bool;
    var phi_1676_: bool;
    var phi_2216_: bool;
    var phi_2217_: bool;
    var phi_2218_: bool;
    var phi_2280_: bool;
    var phi_2469_: bool;
    let _e464 = castSkinelbowTurnf1_((&param_3));
    let bendRate: f32 = param_3;
    let hinge: mat2x2<f32> = _e464;
    gripCode = 0u;
    grip = 0f;
    carpus = vec4<f32>(0f, 0f, 0f, 1f);
    if (castSkinanchor_1[3u] >= 2f) {
        carpus = normalize(mix(carpus, castSkinyokeX_1, vec4((castSkinanchor_1[3u] - 2f))));
    } else {
        if (castSkinanchor_1[3u] > 1f) {
            gripCode = u32(((castSkinanchor_1[3u] - 1.125f) * 8388608f));
            param_4 = gripCode;
            let _e486 = castSkingripWeightu1_((&param_4));
            grip = _e486;
        }
    }
    let contact: vec4<f32> = vec4<f32>(0f, 0f, 0f, 0f);
    let sweep: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    fitted = castSkinposition_1;
    let clothSlope: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    occlusion = 1f;
    let bareArm: bool = (castSkinelbowFlex_1[3u] > 1.5f);
    let _e493 = (castSkinelbowFlex_1[2u] == 4f);
    phi_670_ = _e493;
    if _e493 {
        phi_670_ = (castSkinuv_1[1u] < 0.5f);
    }
    let _e498 = phi_670_;
    phi_676_ = _e498;
    if _e498 {
        phi_676_ = (castSkinanchor_1[3u] == 0f);
    }
    let _e503 = phi_676_;
    phi_682_ = _e503;
    if _e503 {
        phi_682_ = (castSkinanchor_1[1u] != 0f);
    }
    let _e508 = phi_682_;
    phi_694_ = _e508;
    if _e508 {
        phi_694_ = ((abs(castSkinanchor_1[0u]) + abs(castSkinanchor_1[2u])) > 0.02f);
    }
    hood = phi_694_;
    waistband = 1f;
    fastened = 0f;
    overcoat = 0f;
    looseTop = 0f;
    let _e521 = (castSkinelbowFlex_1[2u] < 0f);
    phi_712_ = _e521;
    if !(_e521) {
        let _e523 = bareArm;
        phi_711_ = _e523;
        if _e523 {
            phi_711_ = (castSkinanchor_1[3u] == 0f);
        }
        phi_712_ = phi_711_;
    }
    let _e530 = phi_712_;
    if _e530 {
        let _e531 = bareArm;
        if _e531 {
            local = ((0.01f * floor(((100f * castSkinelbowFlex_1[2u]) + 0.5f))) - 1f);
        } else {
            local = (0.01f * (floor((castSkinelbowFlex_1[1u] / 16f)) - 32f));
        }
        size_1 = local;
        let _e546 = castSkinelbowStation();
        t_2 = _e546;
        upper = smoothstep(-0.292f, -0.165f, t_2);
        lower = (1f - smoothstep(0.093f, 0.224f, t_2));
        biceps = (1f - smoothstep(-0.134f, 0.007f, t_2));
        forearm = smoothstep(-0.026f, 0.069f, t_2);
        growth = (((size_1 * upper) * lower) * ((0.37f + (0.63f * biceps)) + (0.36f * forearm)));
        radial = mix(vec2<f32>(0f, 1f), vec2<f32>(0.589145f, 0.808028f), vec2(smoothstep(-0.06f, 0.06f, t_2)));
        depth = dot((castSkinposition_1.yz + vec2<f32>(0.305f, 0f)), radial);
        fitted[0u] = (fitted[0u] + (castSkinposition_1[0u] * growth));
        let _e593 = (fitted.yz + ((radial * depth) * growth));
        fitted = vec3<f32>(fitted.x, _e593.x, _e593.y);
        let _e599 = bareArm;
        if _e599 {
            let _e608 = (fitted.xz * (0.69f + (0.31f * smoothstep(0.097f, 0.139f, -(castSkinposition_1[1u])))));
            fitted = vec3<f32>(_e608.x, fitted.y, _e608.y);
        }
    }
    castSkinvMapUv = castSkinuv_1;
    phi_836_ = false;
    if false {
        phi_836_ = (castSkinvMapUv[0u] < 0.5f);
    }
    let _e619 = phi_836_;
    if _e619 {
        castSkinvMapUv[0u] = (castSkinvMapUv[0u] + 0.5f);
        castSkinvMapUv[1u] = (castSkinvMapUv[1u] + ((0.091f * smoothstep(0f, 0.083f, castSkinposition_1[2u])) * (1f - smoothstep(0.12f, 0.27f, abs(castSkinposition_1[1u])))));
    }
    castSkinvColor = (castSkincolor_1 * castSkininstanceColor_1);
    if (castSkinanchor_1[3u] < 0f) {
        castSkinvColor = (castSkinvColor * (1f + ((0.46f * castSkinanchor_1[3u]) * smoothstep(0.14f, 0.92f, (-(sign(castSkinyokeY_1[3u])) * normalize(castSkinposition_1.xz).x)))));
    }
    objectNormal = castSkinnormal_1;
    if (castSkinelbowFlex_1[2u] != 0f) {
        objectNormal = normalize((objectNormal + clothSlope));
    }
    if (castSkinanchor_1[3u] >= 2f) {
        param_5 = carpus;
        param_6 = objectNormal;
        let _e674 = castSkinshoulderTurnvf4vf3_((&param_5), (&param_6));
        objectNormal = _e674;
    } else {
        if (castSkinanchor_1[3u] > 1f) {
            let _e678 = gripCode;
            let digit_1: u32 = ((_e678 >> bitcast<u32>(18u)) & 7u);
            let thumb: bool = (digit_1 == 4u);
            let travel: f32 = length(castSkinanchor_1.xyz);
            let _e687 = thumb;
            let _e689 = travel;
            let _e690 = thumb;
            if _e690 {
                local_1 = 16.95f;
            } else {
                local_1 = (20f + (0.61f * f32((digit_1 * digit_1))));
            }
            let flex: f32 = (min(select(0.91f, 0.55f, _e687), (_e689 * local_1)) * grip);
            let _e702 = gripCode;
            let side_3: f32 = select(-1f, 1f, ((_e702 & 2097152u) != 0u));
            if (castSkinelbowFlex_1[3u] > 1.5f) {
                if (side_3 > 0f) {
                    local_2 = select(vec3<f32>(0.80613f, -0.23784f, -0.54183f), vec3<f32>(0.445f, -0.84977f, -0.28261f), vec3(thumb));
                } else {
                    local_2 = select(vec3<f32>(0.90235f, 0.03005f, 0.42995f), vec3<f32>(0.7365f, 0.67303f, 0.06783f), vec3(thumb));
                }
                axis = local_2;
            } else {
                if (castSkinelbowFlex_1[3u] == 1f) {
                    let _e721 = thumb;
                    if _e721 {
                        local_3 = vec3<f32>(0.71397f, (-0.69697f * side_3), (-0.067f * side_3));
                    } else {
                        local_3 = vec3<f32>(1f, 0f, 0f);
                    }
                    axis = local_3;
                } else {
                    let _e728 = thumb;
                    if _e728 {
                        local_4 = vec3<f32>(0.57366f, (-0.69697f * side_3), (-0.4303f * side_3));
                    } else {
                        local_4 = vec3<f32>(0.85252f, 0f, (-0.52269f * side_3));
                    }
                    axis = local_4;
                }
            }
            let tangent: vec3<f32> = cross(axis, objectNormal);
            objectNormal = (objectNormal + ((tangent + (cross(axis, tangent) * flex)) * ((2f * flex) / (1f + (flex * flex)))));
            let wall: f32 = abs(dot(objectNormal, axis));
            let shade: f32 = (((wall * wall) * (0.55f + (0.45f * grip))) * min(1f, (95f * travel)));
            let inner: f32 = select(1f, -1f, (digit_1 == 0u));
            castSkinvColor = (castSkinvColor * (1f - (shade * (0.188f + (0.159f * max(0f, ((-(side_3) * inner) * dot(objectNormal, axis))))))));
        }
    }
    if (castSkinelbowFlex_1[3u] > 1.5f) {
        let _e795 = castSkinwristTurn();
        let _e798 = (_e795 * objectNormal.yz);
        objectNormal = vec3<f32>(objectNormal.x, _e798.x, _e798.y);
        let _e804 = castSkinforearmSpin();
        param_7 = _e804;
        param_8 = objectNormal;
        let _e806 = castSkinshoulderTurnvf4vf3_((&param_7), (&param_8));
        objectNormal = _e806;
    }
    if (bendRate != 0f) {
        let lever: vec2<f32> = vec2<f32>(castSkinposition_1[2u], (-(castSkinposition_1[1u]) - 0.305f));
        let gradient: vec2<f32> = (vec2<f32>(-0.950796f, 0.309816f) * bendRate);
        let area: f32 = max(0.18f, (1f + dot(lever, gradient)));
        let _e833 = (objectNormal.yz - (gradient * (dot(lever, objectNormal.yz) / area)));
        objectNormal = vec3<f32>(objectNormal.x, _e833.x, _e833.y);
    }
    let _e842 = (hinge * objectNormal.yz);
    objectNormal = vec3<f32>(objectNormal.x, _e842.x, _e842.y);
    if (castSkinanchor_1[3u] < 0f) {
        let _e851 = castSkinsleeveStation();
        let station_2: vec2<f32> = _e851;
        let side_4: f32 = sign(castSkinyokeY_1[3u]);
        let up_1: f32 = (side_4 * station_2[0u]);
        let cap: vec3<f32> = vec3<f32>((station_2[0u] * (1f + (0.68f * min(up_1, 0f)))), (-0.52f - (0.47f * max(0f, -(up_1)))), (0.91f * station_2[1u]));
        n_1 = mix(objectNormal, normalize(cap), vec3(smoothstep(0.07f, 0.91f, -(castSkinanchor_1[3u]))));
        let _e884 = station_2;
        let _e886 = castSkinanchor_1[3u];
        param_9 = station_2;
        param_10 = side_4;
        param_11 = (1f + _e886);
        let _e890 = castSkinsleeveFoldvf2f1f1_((&param_9), (&param_10), (&param_11));
        let _e896 = (n_1.xz + (_e884 * (76f * _e890.y)));
        n_1 = vec3<f32>(_e896.x, n_1.y, _e896.y);
        let _e902 = castSkinshoulderBlend();
        let _e903 = n_1;
        param_12 = _e902;
        param_13 = normalize(_e903);
        let _e905 = castSkinshoulderTurnvf4vf3_((&param_12), (&param_13));
        objectNormal = _e905;
    }
    let _e908 = (castSkinanchor_1[3u] > 0f);
    phi_1238_ = _e908;
    if _e908 {
        phi_1238_ = (castSkinanchor_1[3u] <= 1f);
    }
    let _e913 = phi_1238_;
    if _e913 {
        if (contact[3u] > 0.002f) {
            outward = normalize((castSkinposition_1 * vec3<f32>(1f, 0f, 1.42f)));
            lift = (0.82f * smoothstep(0.002f, 0.039f, contact[3u]));
            objectNormal = normalize((objectNormal + ((contact.xyz - outward) * (lift * dot(objectNormal, outward)))));
        }
        let _e938 = castSkinyokeX_1.xyz;
        let _e940 = castSkinyokeY_1.xyz;
        let _e942 = castSkinyokeZ_1.xyz;
        m_1 = transpose(mat3x3<f32>(vec3<f32>(_e938.x, _e938.y, _e938.z), vec3<f32>(_e940.x, _e940.y, _e940.z), vec3<f32>(_e942.x, _e942.y, _e942.z)));
        let _e958 = m_1[0];
        let _e960 = m_1[0];
        let _e963 = m_1[1];
        let _e965 = m_1[1];
        let _e968 = m_1[2];
        let _e970 = m_1[2];
        lengths = vec3<f32>(dot(_e958, _e960), dot(_e963, _e965), dot(_e968, _e970));
        lockWeight = castSkinanchor_1[3u];
        if false {
            lockWeight = (1f - smoothstep(0f, (0.139f - (0.66f * castSkinanchor_1[2u])), abs(fitted[1u])));
        }
        if false {
            param_14 = m_1;
            let _e985 = castSkinclothCofactormf33_((&param_14));
            local_5 = (_e985 * objectNormal);
        } else {
            local_5 = (m_1 * (objectNormal / lengths));
        }
        raised = local_5;
        objectNormal = normalize(mix(objectNormal, normalize(raised), vec3(lockWeight)));
    }
    castSkindermis = castSkinposition_1;
    let jersey: bool = (abs(castSkindrift_1) > 1.5f);
    let _e1005 = jersey;
    if _e1005 {
        local_6 = ((fract(abs(castSkindrift_1)) - 0.5f) / 0.4375f);
    } else {
        local_6 = castSkindrift_1;
    }
    let chartDrift: f32 = local_6;
    let _e1013 = jersey;
    phi_1377_ = _e1013;
    if _e1013 {
        phi_1377_ = (castSkinposition_1[1u] > -0.297f);
    }
    let _e1018 = phi_1377_;
    if _e1018 {
        n_2 = normalize(castSkinposition_1.xz);
        let _e1022 = castSkinaxisA_1;
        let _e1023 = castSkinaxisB_1;
        let _e1024 = castSkinaxisC_1;
        let _e1025 = castSkincenter_1;
        let _e1049 = castSkinaxisA_1;
        let _e1050 = castSkinaxisB_1;
        let _e1051 = castSkinaxisC_1;
        let _e1052 = castSkincenter_1;
        let _e1076 = castSkinaxisA_1;
        let _e1077 = castSkinaxisB_1;
        let _e1078 = castSkinaxisC_1;
        let _e1079 = castSkincenter_1;
        down_1 = -(normalize(vec3<f32>(mat4x4<f32>(vec4<f32>(_e1022.x, _e1022.y, _e1022.z, _e1022.w), vec4<f32>(_e1023.x, _e1023.y, _e1023.z, _e1023.w), vec4<f32>(_e1024.x, _e1024.y, _e1024.z, _e1024.w), vec4<f32>(_e1025.x, _e1025.y, _e1025.z, _e1025.w))[0].y, mat4x4<f32>(vec4<f32>(_e1049.x, _e1049.y, _e1049.z, _e1049.w), vec4<f32>(_e1050.x, _e1050.y, _e1050.z, _e1050.w), vec4<f32>(_e1051.x, _e1051.y, _e1051.z, _e1051.w), vec4<f32>(_e1052.x, _e1052.y, _e1052.z, _e1052.w))[1].y, mat4x4<f32>(vec4<f32>(_e1076.x, _e1076.y, _e1076.z, _e1076.w), vec4<f32>(_e1077.x, _e1077.y, _e1077.z, _e1077.w), vec4<f32>(_e1078.x, _e1078.y, _e1078.z, _e1078.w), vec4<f32>(_e1079.x, _e1079.y, _e1079.z, _e1079.w))[2].y)));
        cut_1 = (((floor(abs(castSkindrift_1)) - 2f) / 255f) - 0.46f);
        bend_1 = smoothstep(0.18f, 1.92f, (0.63f + castSkinelbowFlex_1[0u]));
        let _e1116 = castSkindrift_1;
        param_15 = n_2;
        param_16 = down_1;
        param_17 = cut_1;
        param_18 = bend_1;
        param_19 = sign(_e1116);
        let _e1122 = castSkinjerseyPullvf2vf3f1f1f1_((&param_15), (&param_16), (&param_17), (&param_18), (&param_19));
        edge = ((0.161f + _e1122) - (0.008f * n_2[1u]));
        gap = (-(castSkinposition_1[1u]) - edge);
        contact_1 = (1f - smoothstep(-0.014f, 0.019f, gap));
        shade_1 = (1f - smoothstep(-0.018f, 0.056f, gap));
        castSkinvColor = (castSkinvColor * (vec3((1f - (0.403f * contact_1))) - (vec3<f32>(0.219f, 0.197f, 0.171f) * shade_1)));
    }
    let nape: f32 = (smoothstep(0.113f, 0.228f, abs((castSkinuv_1[0u] - 0.5f))) * smoothstep(0.803f, 0.923f, castSkinuv_1[1u]));
    let lower_1: f32 = (smoothstep(0.655f, 0.707f, castSkinuv_1[1u]) * (1f - smoothstep(0.791f, 0.877f, castSkinuv_1[1u])));
    let shaft: f32 = (smoothstep(0.223f, 0.358f, castSkinuv_1[1u]) * (1f - smoothstep(0.489f, 0.632f, castSkinuv_1[1u])));
    runoff = (vec2<f32>((((lower_1 * (0.043f + (0.012f * sin(((castSkinuv_1[0u] * 15f) + (castSkinuv_1[1u] * 21f)))))) + (0.037f * nape)) + (0.017f * shaft)), (0.057f * shaft)) * chartDrift);
    let knuckles: f32 = (smoothstep(0.145f, 0.175f, castSkinuv_1[1u]) * (1f - smoothstep(0.195f, 0.242f, castSkinuv_1[1u])));
    runoff[0u] = (runoff[0u] + ((0.022f * chartDrift) * knuckles));
    castSkinvMapUv = (castSkinvMapUv + runoff);
    castSkindryness = (clamp((0.5f + (0.75f * chartDrift)), 0f, 1f) * (smoothstep(0.655f, 0.707f, castSkinuv_1[1u]) + shaft));
    castSkindryness = (castSkindryness + (((smoothstep(-0.21f, 0.78f, chartDrift) * smoothstep(0.07f, 0.147f, castSkinuv_1[1u])) * (1f - smoothstep(0.196f, 0.244f, castSkinuv_1[1u]))) * 0.849f));
    let _e1241 = (castSkinuv_1[1u] > 0.665f);
    phi_1670_ = _e1241;
    if _e1241 {
        phi_1670_ = (castSkinanchor_1[3u] > 0f);
    }
    let _e1246 = phi_1670_;
    phi_1676_ = _e1246;
    if _e1246 {
        phi_1676_ = (castSkinanchor_1[3u] < 1f);
    }
    let _e1251 = phi_1676_;
    if _e1251 {
        let _e1253 = castSkinanchor_1.xyz;
        point = vec4<f32>(_e1253.x, _e1253.y, _e1253.z, 1f);
        offset_1 = ((vec3<f32>(dot(castSkinyokeX_1, point), dot(castSkinyokeY_1, point), dot(castSkinyokeZ_1, point)) - castSkinanchor_1.xyz) + vec3<f32>(0f, 0.234f, 0.068f));
        castSkindermis = mix(castSkinposition_1, (castSkinanchor_1.xyz - vec3<f32>(0f, 0.234f, 0.068f)), vec3(castSkinanchor_1[3u]));
        posed = (castSkindermis + (offset_1 * castSkinanchor_1[3u]));
        line = (0.105f + (0.68f * posed[2u]));
        cover = (smoothstep(-0.041f, 0.002f, (posed[1u] + line)) * smoothstep(-0.043f, 0.002f, posed[2u]));
        jaw = (smoothstep(-0.045f, -0.019f, posed[2u]) * (1f - smoothstep(-0.011f, 0.036f, posed[2u])));
        sweep_1 = ((jaw * smoothstep(0.643f, 0.802f, castSkinuv_1[1u])) * (1f - smoothstep(0.862f, 0.959f, castSkinuv_1[1u])));
        free = ((4f * castSkinanchor_1[3u]) * (1f - castSkinanchor_1[3u]));
        castSkinvColor = (castSkinvColor * (vec3(1f) - ((vec3<f32>(0.39f, 0.452f, 0.486f) * max(cover, sweep_1)) * free)));
        pin = castSkinanchor_1[3u];
        let _e1337 = castSkinyokeX_1.xyz;
        let _e1339 = castSkinyokeY_1.xyz;
        let _e1341 = castSkinyokeZ_1.xyz;
        chest = transpose(mat3x3<f32>(vec3<f32>(_e1337.x, _e1337.y, _e1337.z), vec3<f32>(_e1339.x, _e1339.y, _e1339.z), vec3<f32>(_e1341.x, _e1341.y, _e1341.z)));
        let _e1357 = (1f - pin);
        let _e1361 = mat3x3<f32>(vec3<f32>(_e1357, 0f, 0f), vec3<f32>(0f, _e1357, 0f), vec3<f32>(0f, 0f, _e1357));
        let _e1364 = (chest * pin);
        bend_2 = mat3x3<f32>((_e1361[0] + _e1364[0]), (_e1361[1] + _e1364[1]), (_e1361[2] + _e1364[2]));
        slope_1 = (sqrt((pin * (1f - pin))) * (16f + (5f * smoothstep(0.008f, 0.069f, castSkinanchor_1[2u]))));
        across = vec3<f32>(0f, 1f, 0.43f);
        columnFactors = (across * slope_1);
        let _e1392 = (offset_1 * columnFactors[0u]);
        let _e1396 = (offset_1 * columnFactors[1u]);
        let _e1400 = (offset_1 * columnFactors[2u]);
        shift = mat3x3<f32>(vec3<f32>(_e1392.x, _e1392.y, _e1392.z), vec3<f32>(_e1396.x, _e1396.y, _e1396.z), vec3<f32>(_e1400.x, _e1400.y, _e1400.z));
        let _e1414 = bend_2;
        let _e1415 = shift;
        param_20 = mat3x3<f32>((_e1414[0] - _e1415[0]), (_e1414[1] - _e1415[1]), (_e1414[2] - _e1415[2]));
        let _e1426 = castSkinclothCofactormf33_((&param_20));
        plane = (_e1426 * castSkinnormal_1);
        visible = (smoothstep(0.047f, 0.32f, pin) * (1f - smoothstep(0.87f, 1f, pin)));
        objectNormal = normalize(mix(objectNormal, (plane / vec3(max(0.55f, length(plane)))), vec3((0.86f * visible))));
    }
    let pigment: f32 = (1f - smoothstep(0.495f, 0.784f, (castSkininstanceColor_1[2u] / max(0.001f, castSkininstanceColor_1[0u]))));
    shade_2 = mix(vec3<f32>(0.966f, 0.872f, 0.853f), vec3<f32>(0.54f, 0.584f, 0.592f), vec3(pigment));
    let shorn: f32 = (smoothstep(0.91f, 0.985f, castSkinuv_1[1u]) * smoothstep(0.244f, 0.422f, abs((castSkinuv_1[0u] - 0.5f))));
    shade_2 = (shade_2 * (1f + ((0.58f * shorn) * pigment)));
    castSkinvColor = (castSkinvColor * mix(vec3<f32>(1f, 1f, 1f), shade_2, vec3(nape)));
    let flank: f32 = abs((castSkinuv_1[0u] - 0.5f));
    let beard: f32 = (((smoothstep(0.709f, 0.828f, castSkinuv_1[1u]) * (1f - smoothstep(0.856f, 0.966f, castSkinuv_1[1u]))) * smoothstep(0.089f, 0.191f, flank)) * (1f - smoothstep(0.26f, 0.376f, flank)));
    castSkinvColor = (castSkinvColor * (1f - ((0.092f + (0.201f * pigment)) * beard)));
    castSkinvColor = (castSkinvColor * (1f + ((smoothstep(0.722f, 0.813f, castSkinuv_1[1u]) * (1f - nape)) * (0.067f + (0.31f * (1f - castSkincolor_1[1u]))))));
    let _e1522 = castSkinaxisA_1;
    let _e1523 = castSkinaxisB_1;
    let _e1524 = castSkinaxisC_1;
    let _e1525 = castSkincenter_1;
    let _e1546 = mat4x4<f32>(vec4<f32>(_e1522.x, _e1522.y, _e1522.z, _e1522.w), vec4<f32>(_e1523.x, _e1523.y, _e1523.z, _e1523.w), vec4<f32>(_e1524.x, _e1524.y, _e1524.z, _e1524.w), vec4<f32>(_e1525.x, _e1525.y, _e1525.z, _e1525.w));
    let axis_1: mat3x3<f32> = mat3x3<f32>(_e1546[0].xyz, _e1546[1].xyz, _e1546[2].xyz);
    let _e1554 = axis_1;
    let _e1555 = objectNormal;
    let _e1557 = axis_1[0];
    let _e1559 = axis_1[0];
    let _e1562 = axis_1[1];
    let _e1564 = axis_1[1];
    let _e1567 = axis_1[2];
    let _e1569 = axis_1[2];
    let transformedNormal: vec3<f32> = (_e1554 * (_e1555 / vec3<f32>(dot(_e1557, _e1559), dot(_e1562, _e1564), dot(_e1567, _e1569))));
    transformed = castSkinposition_1;
    let _e1575 = bareArm;
    if _e1575 {
        transformed = fitted;
    }
    if (castSkinanchor_1[3u] >= 2f) {
        param_21 = carpus;
        param_22 = castSkinposition_1;
        let _e1582 = castSkinshoulderTurnvf4vf3_((&param_21), (&param_22));
        transformed = _e1582;
    } else {
        if (castSkinanchor_1[3u] > 1f) {
            let _e1586 = gripCode;
            curve = (vec3<f32>(((vec3(_e1586) >> bitcast<vec3<u32>>(vec3<u32>(0u, 6u, 12u))) & vec3(63u))) - vec3(32f));
            let bits_1: vec3<f32> = floor(((castSkinanchor_1.xyz * 65536f) + vec3(0.5f)));
            let rest: vec3<f32> = (((castSkinanchor_1.xyz * 65536f) - bits_1) * 0.125f);
            let q_1: vec3<f32> = floor((bits_1 * 0.125f));
            let chord: vec3<f32> = (q_1 / vec3(8192f));
            curve = ((((curve * 8f) + bits_1) - (q_1 * 8f)) * 0.0002f);
            rounding = ((grip * (1f - (grip * grip))) * min(0.331f, (5.8f * length(chord))));
            let _e1632 = gripCode;
            if (((_e1632 >> bitcast<u32>(18u)) & 7u) == 4u) {
                rounding = (rounding * 0.55f);
            }
            transformed = (transformed + ((rest + (chord * (grip + rounding))) + (curve * ((grip * grip) + (rounding * (0.47f + (0.5f * grip)))))));
        }
    }
    if (castSkinelbowFlex_1[2u] < 0f) {
        transformed = fitted;
    }
    let _e1666 = (castSkinanchor_1[3u] == 0f);
    phi_2218_ = _e1666;
    if _e1666 {
        let _e1669 = (castSkinelbowFlex_1[2u] < 0f);
        phi_2217_ = _e1669;
        if !(_e1669) {
            let _e1673 = (castSkinelbowFlex_1[3u] == 0f);
            phi_2216_ = _e1673;
            if _e1673 {
                phi_2216_ = (abs(castSkinyokeY_1[3u]) > 65535f);
            }
            phi_2217_ = phi_2216_;
        }
        phi_2218_ = phi_2217_;
    }
    let _e1683 = phi_2218_;
    if _e1683 {
        transformed = (transformed + castSkinanchor_1.xyz);
    }
    if (castSkinelbowFlex_1[3u] > 1.5f) {
        let _e1691 = castSkinelbowStation();
        let joint: f32 = (1f - smoothstep(0.013f, 0.086f, abs((_e1691 - 0.005f))));
        transformed[0u] = (transformed[0u] * (1f + (0.018f * joint)));
        let _e1703 = castSkinwristTurn();
        let _e1707 = (_e1703 * (transformed.yz - vec2<f32>(-0.536036f, 0.167498f)));
        transformed = vec3<f32>(transformed.x, _e1707.x, _e1707.y);
        let _e1713 = castSkinforearmSpin();
        param_23 = _e1713;
        param_24 = transformed;
        let _e1715 = castSkinshoulderTurnvf4vf3_((&param_23), (&param_24));
        transformed = _e1715;
        let _e1718 = (transformed.yz + vec2<f32>(-0.536036f, 0.167498f));
        transformed = vec3<f32>(transformed.x, _e1718.x, _e1718.y);
    }
    let _e1729 = ((hinge * (transformed.yz + vec2<f32>(0.305f, 0f))) - vec2<f32>(0.305f, 0f));
    transformed = vec3<f32>(transformed.x, _e1729.x, _e1729.y);
    phi_2280_ = false;
    if !(false) {
        let _e1737 = castSkinelbowFlex_1[2u];
        let _e1739 = bareArm;
        phi_2280_ = ((_e1737 > 0f) && !(_e1739));
    }
    let _e1743 = phi_2280_;
    if _e1743 {
        transformed = fitted;
    }
    if (castSkinanchor_1[3u] < 0f) {
        let root: f32 = -(castSkinanchor_1[3u]);
        let tip: f32 = (1f - root);
        let side_5: f32 = sign(castSkinyokeY_1[3u]);
        let _e1756 = castSkinsleeveStation();
        let d_2: vec2<f32> = _e1756;
        let _e1762 = floor((vec3(abs(castSkinyokeY_1[3u])) / vec3<f32>(1f, 256f, 65536f)));
        const _e1763 = vec3(256f);
        let size_2: vec3<f32> = ((_e1762 - (floor((_e1762 / _e1763)) * _e1763)) / vec3<f32>(144f, 112f, 144f));
        param_25 = d_2;
        param_26 = side_5;
        let _e1771 = castSkinarmholevf2f1_((&param_25), (&param_26));
        let p_1: vec3<f32> = _e1771;
        let cap_1: vec3<f32> = vec3<f32>(((side_5 * p_1[1u]) * size_2[1u]), ((0.157f - (side_5 * p_1[0u])) * size_2[0u]), (p_1[2u] * size_2[2u]));
        let head: f32 = (side_5 * d_2[0u]);
        let crown: f32 = smoothstep(-0.71f, 0.85f, head);
        let ease: f32 = (root * tip);
        ring = mix(vec3<f32>(fitted[0u], 0f, fitted[2u]), cap_1, vec3(root));
        ring = (ring + (vec3<f32>(d_2[0u], -0.72f, d_2[1u]) * castSkinanchor_1[2u]));
        let pit_1: f32 = (1f - smoothstep(-0.82f, 0.21f, head));
        let _e1832 = (ring.xz * (1f - (ease * (0.25f + (0.36f * pit_1)))));
        ring = vec3<f32>(_e1832.x, ring.y, _e1832.y);
        ring[1u] = (ring[1u] - (ease * (0.006f + (0.029f * crown))));
        param_27 = d_2;
        param_28 = side_5;
        param_29 = tip;
        let _e1850 = castSkinsleeveFoldvf2f1f1_((&param_27), (&param_28), (&param_29));
        ring[1u] = (ring[1u] + _e1850.x);
        centre = ((castSkinyokeY_1.xyz * (1f - (tip * tip))) + (vec3<f32>(0f, (fitted[1u] - (0.192f * root)), 0f) * (tip * tip)));
        let _e1874 = ease;
        let _e1876 = crown;
        param_30 = castSkinyokeX_1;
        param_31 = vec3<f32>(0f, (-(_e1874) * (0.062f + (0.032f * _e1876))), 0f);
        let _e1882 = castSkinshoulderTurnvf4vf3_((&param_30), (&param_31));
        centre = (centre + _e1882);
        let _e1885 = centre;
        let _e1886 = castSkinshoulderBlend();
        param_32 = _e1886;
        param_33 = ring;
        let _e1888 = castSkinshoulderTurnvf4vf3_((&param_32), (&param_33));
        transformed = (_e1885 + _e1888);
    }
    let _e1892 = (castSkinanchor_1[3u] > 0f);
    phi_2469_ = _e1892;
    if _e1892 {
        phi_2469_ = (castSkinanchor_1[3u] <= 1f);
    }
    let _e1897 = phi_2469_;
    if _e1897 {
        if false {
            local_7 = fitted;
        } else {
            local_7 = ((castSkinanchor_1.xyz + (fitted - castSkinposition_1)) + (contact.xyz * contact[3u]));
        }
        let _e1911 = local_7;
        p_2 = vec4<f32>(_e1911.x, _e1911.y, _e1911.z, 1f);
        pin_1 = castSkinanchor_1[3u];
        if false {
            face = clamp(((castSkinposition_1[2u] - 0.01f) * 10.7f), -1f, 1f);
            bend_3 = 0f;
            p_2[1u] = (p_2[1u] * (1f + (bend_3 * ((-0.39f + (0.46f * face)) + (0.34f * max(0f, face))))));
            if false {
                pin_1 = (1f - smoothstep(0f, (0.139f - (0.66f * castSkinanchor_1[2u])), abs(fitted[1u])));
            }
        }
        transformed = (mix(transformed, vec3<f32>(dot(castSkinyokeX_1, p_2), dot(castSkinyokeY_1, p_2), dot(castSkinyokeZ_1, p_2)), vec3(pin_1)) + sweep);
    }
    castSkinpoint_1 = transformed;
    castSkinsurface = transformedNormal;
    let _e1964 = transformed;
    return;
}

struct castSkinArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,manchor:vec4f,myokeX:vec4f,myokeY:vec4f,myokeZ:vec4f,mdrift:f32,melbowFlex:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mcenter:vec4f}
struct castSkinResult {mvMapUv:vec2f,mvColor:vec3f,mdermis:vec3f,mdryness:f32,mpoint:vec3f,msurface:vec3f}
fn castSkinWarp(args:castSkinArgs)->castSkinResult{
castSkinposition_1=args.mposition;
castSkinnormal_1=args.mnormal;
castSkinuv_1=args.muv;
castSkincolor_1=args.mcolor;
castSkininstanceColor_1=args.minstanceColor;
castSkinanchor_1=args.manchor;
castSkinyokeX_1=args.myokeX;
castSkinyokeY_1=args.myokeY;
castSkinyokeZ_1=args.myokeZ;
castSkindrift_1=args.mdrift;
castSkinelbowFlex_1=args.melbowFlex;
castSkinaxisA_1=args.maxisA;
castSkinaxisB_1=args.maxisB;
castSkinaxisC_1=args.maxisC;
castSkincenter_1=args.mcenter;
castSkinmain_1();
var value:castSkinResult;
value.mvMapUv=castSkinvMapUv;
value.mvColor=castSkinvColor;
value.mdermis=castSkindermis;
value.mdryness=castSkindryness;
value.mpoint=castSkinpoint_1;
value.msurface=castSkinsurface;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvMapUv:vec2f,mvColor:vec3f,mdermis:vec3f,mdryness:f32}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castSkinArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;
{ let end=u32(castPose[66u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/12u;
let sampleId=(block%12u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2184u,${farCount(5)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(84918u,${farStart(5)}u,light)+vi);
bwPickedPose=u32(castPose[4u])+id*27u;
bwChannel0=35454u;bwChannel1=36855u;bwChannel2=37789u;bwChannel3=39190u;bwChannel4=40591u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[67u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(84u,${Math.ceil(farCount(5)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<16080u);
 bwPickedIndex=castBothU(742850u+vi);
 bwChannel0=326995u;bwChannel1=335881u;bwChannel2=341805u;bwChannel3=350691u;bwChannel4=359577u;
}else{
 if(sampleId>=select(2184u,${farCount(5)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(84918u,${farStart(5)}u,light)+sampleId);
 bwChannel0=35454u;bwChannel1=36855u;bwChannel2=37789u;bwChannel3=39190u;bwChannel4=40591u;
}
bwPickedPose=u32(castPose[5u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[70u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/12u;
let sampleId=(block%12u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2184u,${farCount(9)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(120912u,${farStart(9)}u,light)+vi);
bwPickedPose=u32(castPose[8u])+id*27u;
bwChannel0=53451u;bwChannel1=54852u;bwChannel2=55786u;bwChannel3=57187u;bwChannel4=58588u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[71u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(84u,${Math.ceil(farCount(9)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<16080u);
 bwPickedIndex=castBothU(990470u+vi);
 bwChannel0=450805u;bwChannel1=459691u;bwChannel2=465615u;bwChannel3=474501u;bwChannel4=483387u;
}else{
 if(sampleId>=select(2184u,${farCount(9)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(120912u,${farStart(9)}u,light)+sampleId);
 bwChannel0=53451u;bwChannel1=54852u;bwChannel2=55786u;bwChannel3=57187u;bwChannel4=58588u;
}
bwPickedPose=u32(castPose[9u])+id*27u;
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
let modelAnchor=vec4f(castBothF(bwChannel4+4u*castId),castBothF((bwChannel4+1u)+4u*castId),castBothF((bwChannel4+2u)+4u*castId),castBothF((bwChannel4+3u)+4u*castId));
let poseYokeX=castFour(castOffset+19u);
let poseElbowFlex=castFour(castOffset+23u);
var attributes:castSkinArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=poseYokeX;
attributes.myokeY=vec4f(0.);
attributes.myokeZ=vec4f(0.);
attributes.mdrift=0.;
attributes.melbowFlex=poseElbowFlex;
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;
{ let end=u32(castPose[74u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/16u;
let sampleId=(block%16u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2940u,${farCount(13)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(160896u,${farStart(13)}u,light)+vi);
bwPickedPose=u32(castPose[12u])+id*24u;
bwChannel0=71448u;bwChannel1=73248u;bwChannel2=74448u;bwChannel3=76248u;bwChannel4=78048u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[75u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(130u,${Math.ceil(farCount(13)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<24816u);
 bwPickedIndex=castBothU(1282610u+vi);
 bwChannel0=574615u;bwChannel1=587953u;bwChannel2=596845u;bwChannel3=610183u;bwChannel4=623521u;
}else{
 if(sampleId>=select(2940u,${farCount(13)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(160896u,${farStart(13)}u,light)+sampleId);
 bwChannel0=71448u;bwChannel1=73248u;bwChannel2=74448u;bwChannel3=76248u;bwChannel4=78048u;
}
bwPickedPose=u32(castPose[13u])+id*24u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[76u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/16u;
let sampleId=(block%16u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2940u,${farCount(15)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(181836u,${farStart(15)}u,light)+vi);
bwPickedPose=u32(castPose[14u])+id*24u;
bwChannel0=81918u;bwChannel1=83718u;bwChannel2=84918u;bwChannel3=86718u;bwChannel4=88518u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[77u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(130u,${Math.ceil(farCount(15)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<24816u);
 bwPickedIndex=castBothU(1440806u+vi);
 bwChannel0=653713u;bwChannel1=667051u;bwChannel2=675943u;bwChannel3=689281u;bwChannel4=702619u;
}else{
 if(sampleId>=select(2940u,${farCount(15)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(181836u,${farStart(15)}u,light)+sampleId);
 bwChannel0=81918u;bwChannel1=83718u;bwChannel2=84918u;bwChannel3=86718u;bwChannel4=88518u;
}
bwPickedPose=u32(castPose[15u])+id*24u;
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
let modelAnchor=vec4f(castBothF(bwChannel4+4u*castId),castBothF((bwChannel4+1u)+4u*castId),castBothF((bwChannel4+2u)+4u*castId),castBothF((bwChannel4+3u)+4u*castId));
let poseElbowFlex=castFour(castOffset+19u);
let poseDrift=castPose[castOffset+23u];
var attributes:castSkinArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=vec4f(0.);
attributes.myokeY=vec4f(0.);
attributes.myokeZ=vec4f(0.);
attributes.mdrift=poseDrift;
attributes.melbowFlex=poseElbowFlex;
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;
{ let end=u32(castPose[78u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/4u;
let sampleId=(block%4u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(588u,${farCount(17)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(188376u,${farStart(17)}u,light)+vi);
bwPickedPose=u32(castPose[16u])+id*32u;
bwChannel0=92388u;bwChannel1=92748u;bwChannel2=93108u;bwChannel3=93348u;bwChannel4=93708u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[79u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(216u,${Math.ceil(farCount(17)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<41340u);
 bwPickedIndex=castBothU(1677482u+vi);
 bwChannel0=732811u;bwChannel1=753997u;bwChannel2=775183u;bwChannel3=789307u;bwChannel4=810493u;
}else{
 if(sampleId>=select(588u,${farCount(17)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(188376u,${farStart(17)}u,light)+sampleId);
 bwChannel0=92388u;bwChannel1=92748u;bwChannel2=93108u;bwChannel3=93348u;bwChannel4=93708u;
}
bwPickedPose=u32(castPose[17u])+id*32u;
bwUseRow=true;taken=true;}start=end;}
if(bwUseRow){
let castId=bwPickedIndex;
let castOffset=bwPickedPose;
let castModel=castMatrix(castOffset);
let castTint=castFour(castOffset+15u).yzw;
let modelPosition=vec3f(castBothF(bwChannel0+3u*castId),castBothF((bwChannel0+1u)+3u*castId),castBothF((bwChannel0+2u)+3u*castId));
let modelNormal=vec3f(castBothF(bwChannel1+3u*castId),castBothF((bwChannel1+1u)+3u*castId),castBothF((bwChannel1+2u)+3u*castId));
let modelUv=vec2f(castBothF(bwChannel2+2u*castId),castBothF((bwChannel2+1u)+2u*castId));
let modelColor=vec3f(castBothF(bwChannel3+3u*castId),castBothF((bwChannel3+1u)+3u*castId),castBothF((bwChannel3+2u)+3u*castId));
let modelAnchor=vec4f(castBothF(bwChannel4+4u*castId),castBothF((bwChannel4+1u)+4u*castId),castBothF((bwChannel4+2u)+4u*castId),castBothF((bwChannel4+3u)+4u*castId));
let poseDrift=castPose[castOffset+19u];
let poseYokeX=castFour(castOffset+20u);
let poseYokeY=castFour(castOffset+24u);
let poseYokeZ=castFour(castOffset+28u);
var attributes:castSkinArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=poseYokeX;
attributes.myokeY=poseYokeY;
attributes.myokeZ=poseYokeZ;
attributes.mdrift=poseDrift;
attributes.melbowFlex=vec4f(0.,0.,0.,1.);
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
let warped=castSkinWarp(args);var result:VertexOutput;
result.at=(model*vec4f(warped.mpoint,1.)).xyz;
if(model[0].w>0.){result.at.y=max(result.at.y,model[0].w-1024.012);}
result.coatNormal=normalize(warped.msurface);
result.mvMapUv=warped.mvMapUv;
result.mvColor=warped.mvColor;
result.mdermis=warped.mdermis;
result.mdryness=warped.mdryness;
return result;}
fn stirShade(c:VertexOutput)->bool{return true;}

${surface}`;
