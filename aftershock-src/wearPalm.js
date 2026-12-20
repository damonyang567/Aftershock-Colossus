import {textures as images,surface} from "./outbreak/cast/art/palm.js";
import {farCount,farStart} from "./outbreak/cast/wardrobe/far.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearPalm_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`var<private> castPalmposition_1: vec3<f32>;
var<private> castPalmelbowFlex_1: vec4<f32>;
var<private> castPalmanchor_1: vec4<f32>;
var<private> castPalmyokeX_1: vec4<f32>;
var<private> castPalmuv_1: vec2<f32>;
var<private> castPalmvMapUv: vec2<f32>;
var<private> castPalmvColor: vec3<f32>;
var<private> castPalmcolor_1: vec3<f32>;
var<private> castPalminstanceColor_1: vec3<f32>;
var<private> castPalmyokeY_1: vec4<f32>;
var<private> castPalmnormal_1: vec3<f32>;
var<private> castPalmbloodCoord_1: vec3<f32>;
var<private> castPalmyokeZ_1: vec4<f32>;
var<private> castPalmaxisA_1: vec4<f32>;
var<private> castPalmaxisB_1: vec4<f32>;
var<private> castPalmaxisC_1: vec4<f32>;
var<private> castPalmcenter_1: vec4<f32>;
var<private> castPalmtransfer: vec3<f32>;
var<private> castPalmwashOut: vec3<f32>;
var<private> castPalmpiping: vec2<f32>;
var<private> castPalmpoint: vec3<f32>;
var<private> castPalmsurface: vec3<f32>;

var<private> castPalmvClothCut: vec4<f32>;

fn castPalmarmholevf2f1_(d: ptr<function, vec2<f32>>, side: ptr<function, f32>) -> vec3<f32> {
    var up: f32;
    up = ((*side) * (*d)[0u]);
    return vec3<f32>(((*side) * (((0.156f - (0.015f * up)) - ((0.013f * (*d)[1u]) * (*d)[1u])) - (0.002f * (*d)[1u]))), (((0.069f * up) - 0.009f) + (0.004f * (*d)[1u])), ((0.081f * (*d)[1u]) + ((0.008f * (*d)[1u]) * (*d)[1u])));
}

fn castPalmclothCofactormf33_(m: ptr<function, mat3x3<f32>>) -> mat3x3<f32> {
    let _e219 = (*m)[1];
    let _e221 = (*m)[2];
    let _e222 = cross(_e219, _e221);
    let _e224 = (*m)[2];
    let _e226 = (*m)[0];
    let _e227 = cross(_e224, _e226);
    let _e229 = (*m)[0];
    let _e231 = (*m)[1];
    let _e232 = cross(_e229, _e231);
    return mat3x3<f32>(vec3<f32>(_e222.x, _e222.y, _e222.z), vec3<f32>(_e227.x, _e227.y, _e227.z), vec3<f32>(_e232.x, _e232.y, _e232.z));
}

fn castPalmshoulderBlend() -> vec4<f32> {
    return normalize(mix(vec4<f32>(0f, 0f, 0f, 1f), castPalmyokeX_1, vec4(-(castPalmanchor_1[3u]))));
}

fn castPalmtuckEdgef1_(d_1: ptr<function, f32>) -> vec2<f32> {
    var profile: vec2<f32>;
    var slope: vec2<f32>;
    let x: vec2<f32> = vec2<f32>((*d_1), ((1.36f * (*d_1)) - 1.65f));
    profile = (vec2(1f) / (vec2(1f) + (x * x)));
    slope = (((x * -2f) * profile) * profile);
    return vec2<f32>((profile[0u] - (0.72f * profile[1u])), (slope[0u] - (0.9792f * slope[1u])));
}

fn castPalmsleeveFoldvf2f1f1_(station: ptr<function, vec2<f32>>, side_1: ptr<function, f32>, t: ptr<function, f32>) -> vec2<f32> {
    var param: f32;
    let hang: f32 = (((*side_1) * 2f) * ((castPalmyokeX_1[0u] * castPalmyokeX_1[1u]) + (castPalmyokeX_1[2u] * castPalmyokeX_1[3u])));
    let pit: f32 = (1f - smoothstep(-0.82f, 0.21f, ((*side_1) * (*station)[0u])));
    let slack: f32 = (((pit * (*t)) * (1f - (*t))) * (0.024f + (0.019f * hang)));
    let _e254 = slack;
    param = (24f * ((((*t) - 0.42f) + (0.092f * (*station)[1u])) - (0.074f * hang)));
    let _e265 = castPalmtuckEdgef1_((&param));
    return (_e265 * _e254);
}

fn castPalmsleeveStation() -> vec2<f32> {
    return ((castPalmanchor_1.xy - vec2<f32>(0.12f, -0.134f)) * 50f);
}

fn castPalmforearmSpin() -> vec4<f32> {
    var halfTurn: f32;
    let station_1: f32 = dot((castPalmposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
    let size: f32 = (castPalmelbowFlex_1[2u] * 100f);
    halfTurn = (((size - floor((size + 0.5f))) * 1.25f) * smoothstep(-0.235f, -0.039f, station_1));
    let _e238 = (vec3<f32>(0f, 0.808028f, -0.589145f) * sin(halfTurn));
    return vec4<f32>(_e238.x, _e238.y, _e238.z, cos(halfTurn));
}

fn castPalmarmTurnf1_(a: ptr<function, f32>) -> mat2x2<f32> {
    return mat2x2<f32>(vec2<f32>(cos((*a)), -(sin((*a)))), vec2<f32>(sin((*a)), cos((*a))));
}

fn castPalmwristTurn() -> mat2x2<f32> {
    var param_1: f32;
    let along: f32 = dot((castPalmposition_1.yz - vec2<f32>(-0.536036f, 0.167498f)), vec2<f32>(-0.808028f, 0.589145f));
    param_1 = ((2.5f - castPalmelbowFlex_1[3u]) * smoothstep(-0.057f, 0.044f, along));
    let _e229 = castPalmarmTurnf1_((&param_1));
    return _e229;
}

fn castPalmshoulderTurnvf4vf3_(q: ptr<function, vec4<f32>>, p: ptr<function, vec3<f32>>) -> vec3<f32> {
    return ((*p) + (cross((*q).xyz, (cross((*q).xyz, (*p)) + ((*p) * (*q)[3u]))) * 2f));
}

fn castPalmyardagevf2_(st: ptr<function, vec2<f32>>) -> vec2<f32> {
    return (*st);
}

fn castPalmelbowStation() -> f32 {
    return dot((castPalmposition_1.yz + vec2<f32>(0.305f, 0f)), vec2<f32>(-0.950796f, 0.309816f));
}

fn castPalmgripWeightu1_(code: ptr<function, u32>) -> f32 {
    var middle: f32;
    var little: f32;
    var offset: f32;
    if (castPalmelbowFlex_1[1u] == 0f) {
        return 0f;
    }
    let _e226 = (*code);
    let digit: u32 = ((_e226 >> bitcast<u32>(18u)) & 7u);
    let bits: u32 = (bitcast<u32>(castPalmelbowFlex_1[1u]) - 8388608u);
    if (digit == 0u) {
        let _e236 = bits;
        let _e240 = bits;
        return ((f32((((_e236 & 63u) << bitcast<u32>(1u)) | (_e240 >> bitcast<u32>(31u)))) / 63f) - 1f);
    }
    if (digit == 4u) {
        let _e249 = bits;
        return ((f32(((_e249 >> bitcast<u32>(24u)) & 63u)) / 31f) - 1f);
    }
    let _e256 = bits;
    middle = ((f32(((_e256 >> bitcast<u32>(6u)) & 127u)) / 63f) - 1f);
    let _e263 = bits;
    little = ((f32(((_e263 >> bitcast<u32>(13u)) & 63u)) / 31f) - 1f);
    if (digit == 1u) {
        return middle;
    }
    if (digit == 3u) {
        return little;
    }
    let _e276 = bits;
    offset = ((f32(((_e276 >> bitcast<u32>(19u)) & 31u)) - 15f) * 0.021f);
    return clamp((mix(middle, little, 0.6f) + offset), -1f, 1f);
}

fn castPalmelbowTurnf1_(rate: ptr<function, f32>) -> mat2x2<f32> {
    var param_2: f32;
    var phi_122_: bool;
    var phi_123_: bool;
    (*rate) = 0f;
    let _e222 = (castPalmelbowFlex_1[0u] == 0f);
    phi_123_ = _e222;
    if !(_e222) {
        let _e226 = (castPalmelbowFlex_1[2u] > 0f);
        phi_122_ = _e226;
        if _e226 {
            phi_122_ = (castPalmelbowFlex_1[3u] <= 1f);
        }
        phi_123_ = phi_122_;
    }
    let _e233 = phi_123_;
    if _e233 {
        return mat2x2<f32>(vec2<f32>(1f, 0f), vec2<f32>(0f, 1f));
    }
    let _e234 = castPalmelbowStation();
    let t_1: f32 = clamp((0.5f + (_e234 / 0.212f)), 0f, 1f);
    let _e239 = castPalmelbowFlex_1[0u];
    let _e241 = t_1;
    let _e243 = t_1;
    (*rate) = (((28.301888f * _e239) * _e241) * (1f - _e243));
    param_2 = (((castPalmelbowFlex_1[0u] * t_1) * t_1) * (3f - (2f * t_1)));
    let _e256 = castPalmarmTurnf1_((&param_2));
    return _e256;
}

fn castPalmmain_1() {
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
    var param_5: vec2<f32>;
    var objectNormal: vec3<f32>;
    var param_6: vec4<f32>;
    var param_7: vec3<f32>;
    var local_1: f32;
    var axis: vec3<f32>;
    var local_2: vec3<f32>;
    var local_3: vec3<f32>;
    var local_4: vec3<f32>;
    var param_8: vec4<f32>;
    var param_9: vec3<f32>;
    var local_5: vec3<f32>;
    var n: vec3<f32>;
    var param_10: vec2<f32>;
    var param_11: f32;
    var param_12: f32;
    var param_13: vec4<f32>;
    var param_14: vec3<f32>;
    var outward: vec3<f32>;
    var lift: f32;
    var m_1: mat3x3<f32>;
    var lengths: vec3<f32>;
    var lockWeight: f32;
    var raised: vec3<f32>;
    var local_6: vec3<f32>;
    var param_15: mat3x3<f32>;
    var transformedNormal: vec3<f32>;
    var param_16: mat3x3<f32>;
    var transformed: vec3<f32>;
    var param_17: vec4<f32>;
    var param_18: vec3<f32>;
    var curve: vec3<f32>;
    var rounding: f32;
    var param_19: vec4<f32>;
    var param_20: vec3<f32>;
    var param_21: vec2<f32>;
    var param_22: f32;
    var ring: vec3<f32>;
    var param_23: vec2<f32>;
    var param_24: f32;
    var param_25: f32;
    var centre: vec3<f32>;
    var param_26: vec4<f32>;
    var param_27: vec3<f32>;
    var param_28: vec4<f32>;
    var param_29: vec3<f32>;
    var p_2: vec4<f32>;
    var local_7: vec3<f32>;
    var pin: f32;
    var face: f32;
    var bend: f32;
    var phi_610_: bool;
    var phi_616_: bool;
    var phi_622_: bool;
    var phi_634_: bool;
    var phi_651_: bool;
    var phi_652_: bool;
    var phi_776_: bool;
    var phi_1118_: bool;
    var phi_1210_: bool;
    var phi_1557_: bool;
    var phi_1558_: bool;
    var phi_1559_: bool;
    var phi_1621_: bool;
    var phi_1811_: bool;
    let _e329 = castPalmelbowTurnf1_((&param_3));
    let bendRate: f32 = param_3;
    let hinge: mat2x2<f32> = _e329;
    gripCode = 0u;
    grip = 0f;
    carpus = vec4<f32>(0f, 0f, 0f, 1f);
    if (castPalmanchor_1[3u] >= 2f) {
        carpus = normalize(mix(carpus, castPalmyokeX_1, vec4((castPalmanchor_1[3u] - 2f))));
    } else {
        if (castPalmanchor_1[3u] > 1f) {
            gripCode = u32(((castPalmanchor_1[3u] - 1.125f) * 8388608f));
            param_4 = gripCode;
            let _e351 = castPalmgripWeightu1_((&param_4));
            grip = _e351;
        }
    }
    let contact: vec4<f32> = vec4<f32>(0f, 0f, 0f, 0f);
    let sweep: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    fitted = castPalmposition_1;
    let clothSlope: vec3<f32> = vec3<f32>(0f, 0f, 0f);
    occlusion = 1f;
    let bareArm: bool = (castPalmelbowFlex_1[3u] > 1.5f);
    let _e358 = (castPalmelbowFlex_1[2u] == 4f);
    phi_610_ = _e358;
    if _e358 {
        phi_610_ = (castPalmuv_1[1u] < 0.5f);
    }
    let _e363 = phi_610_;
    phi_616_ = _e363;
    if _e363 {
        phi_616_ = (castPalmanchor_1[3u] == 0f);
    }
    let _e368 = phi_616_;
    phi_622_ = _e368;
    if _e368 {
        phi_622_ = (castPalmanchor_1[1u] != 0f);
    }
    let _e373 = phi_622_;
    phi_634_ = _e373;
    if _e373 {
        phi_634_ = ((abs(castPalmanchor_1[0u]) + abs(castPalmanchor_1[2u])) > 0.02f);
    }
    hood = phi_634_;
    waistband = 1f;
    fastened = 0f;
    overcoat = 0f;
    looseTop = 0f;
    let _e386 = (castPalmelbowFlex_1[2u] < 0f);
    phi_652_ = _e386;
    if !(_e386) {
        let _e388 = bareArm;
        phi_651_ = _e388;
        if _e388 {
            phi_651_ = (castPalmanchor_1[3u] == 0f);
        }
        phi_652_ = phi_651_;
    }
    let _e395 = phi_652_;
    if _e395 {
        let _e396 = bareArm;
        if _e396 {
            local = ((0.01f * floor(((100f * castPalmelbowFlex_1[2u]) + 0.5f))) - 1f);
        } else {
            local = (0.01f * (floor((castPalmelbowFlex_1[1u] / 16f)) - 32f));
        }
        size_1 = local;
        let _e411 = castPalmelbowStation();
        t_2 = _e411;
        upper = smoothstep(-0.292f, -0.165f, t_2);
        lower = (1f - smoothstep(0.093f, 0.224f, t_2));
        biceps = (1f - smoothstep(-0.134f, 0.007f, t_2));
        forearm = smoothstep(-0.026f, 0.069f, t_2);
        growth = (((size_1 * upper) * lower) * ((0.37f + (0.63f * biceps)) + (0.36f * forearm)));
        radial = mix(vec2<f32>(0f, 1f), vec2<f32>(0.589145f, 0.808028f), vec2(smoothstep(-0.06f, 0.06f, t_2)));
        depth = dot((castPalmposition_1.yz + vec2<f32>(0.305f, 0f)), radial);
        fitted[0u] = (fitted[0u] + (castPalmposition_1[0u] * growth));
        let _e458 = (fitted.yz + ((radial * depth) * growth));
        fitted = vec3<f32>(fitted.x, _e458.x, _e458.y);
        let _e464 = bareArm;
        if _e464 {
            let _e473 = (fitted.xz * (0.69f + (0.31f * smoothstep(0.097f, 0.139f, -(castPalmposition_1[1u])))));
            fitted = vec3<f32>(_e473.x, fitted.y, _e473.y);
        }
    }
    castPalmvMapUv = castPalmuv_1;
    phi_776_ = false;
    if false {
        phi_776_ = (castPalmvMapUv[0u] < 0.5f);
    }
    let _e484 = phi_776_;
    if _e484 {
        castPalmvMapUv[0u] = (castPalmvMapUv[0u] + 0.5f);
        castPalmvMapUv[1u] = (castPalmvMapUv[1u] + ((0.091f * smoothstep(0f, 0.083f, castPalmposition_1[2u])) * (1f - smoothstep(0.12f, 0.27f, abs(castPalmposition_1[1u])))));
    }
    param_5 = castPalmvMapUv;
    let _e504 = castPalmyardagevf2_((&param_5));
    castPalmvMapUv = _e504;
    castPalmvColor = (castPalmcolor_1 * castPalminstanceColor_1);
    if (castPalmanchor_1[3u] < 0f) {
        castPalmvColor = (castPalmvColor * (1f + ((0.46f * castPalmanchor_1[3u]) * smoothstep(0.14f, 0.92f, (-(sign(castPalmyokeY_1[3u])) * normalize(castPalmposition_1.xz).x)))));
    }
    objectNormal = castPalmnormal_1;
    if (castPalmelbowFlex_1[2u] != 0f) {
        objectNormal = normalize((objectNormal + clothSlope));
    }
    if (castPalmanchor_1[3u] >= 2f) {
        param_6 = carpus;
        param_7 = objectNormal;
        let _e541 = castPalmshoulderTurnvf4vf3_((&param_6), (&param_7));
        objectNormal = _e541;
    } else {
        if (castPalmanchor_1[3u] > 1f) {
            let _e545 = gripCode;
            let digit_1: u32 = ((_e545 >> bitcast<u32>(18u)) & 7u);
            let thumb: bool = (digit_1 == 4u);
            let travel: f32 = length(castPalmanchor_1.xyz);
            let _e554 = thumb;
            let _e556 = travel;
            let _e557 = thumb;
            if _e557 {
                local_1 = 16.95f;
            } else {
                local_1 = (20f + (0.61f * f32((digit_1 * digit_1))));
            }
            let flex: f32 = (min(select(0.91f, 0.55f, _e554), (_e556 * local_1)) * grip);
            let _e569 = gripCode;
            let side_2: f32 = select(-1f, 1f, ((_e569 & 2097152u) != 0u));
            if (castPalmelbowFlex_1[3u] > 1.5f) {
                if (side_2 > 0f) {
                    local_2 = select(vec3<f32>(0.80613f, -0.23784f, -0.54183f), vec3<f32>(0.445f, -0.84977f, -0.28261f), vec3(thumb));
                } else {
                    local_2 = select(vec3<f32>(0.90235f, 0.03005f, 0.42995f), vec3<f32>(0.7365f, 0.67303f, 0.06783f), vec3(thumb));
                }
                axis = local_2;
            } else {
                if (castPalmelbowFlex_1[3u] == 1f) {
                    let _e588 = thumb;
                    if _e588 {
                        local_3 = vec3<f32>(0.71397f, (-0.69697f * side_2), (-0.067f * side_2));
                    } else {
                        local_3 = vec3<f32>(1f, 0f, 0f);
                    }
                    axis = local_3;
                } else {
                    let _e595 = thumb;
                    if _e595 {
                        local_4 = vec3<f32>(0.57366f, (-0.69697f * side_2), (-0.4303f * side_2));
                    } else {
                        local_4 = vec3<f32>(0.85252f, 0f, (-0.52269f * side_2));
                    }
                    axis = local_4;
                }
            }
            let tangent: vec3<f32> = cross(axis, objectNormal);
            objectNormal = (objectNormal + ((tangent + (cross(axis, tangent) * flex)) * ((2f * flex) / (1f + (flex * flex)))));
            let wall: f32 = abs(dot(objectNormal, axis));
            let shade: f32 = (((wall * wall) * (0.55f + (0.45f * grip))) * min(1f, (95f * travel)));
            let inner: f32 = select(1f, -1f, (digit_1 == 0u));
            castPalmvColor = (castPalmvColor * (1f - (shade * (0.188f + (0.159f * max(0f, ((-(side_2) * inner) * dot(objectNormal, axis))))))));
        }
    }
    if (castPalmelbowFlex_1[3u] > 1.5f) {
        let _e662 = castPalmwristTurn();
        let _e665 = (_e662 * objectNormal.yz);
        objectNormal = vec3<f32>(objectNormal.x, _e665.x, _e665.y);
        let _e671 = castPalmforearmSpin();
        param_8 = _e671;
        param_9 = objectNormal;
        let _e673 = castPalmshoulderTurnvf4vf3_((&param_8), (&param_9));
        objectNormal = _e673;
    }
    if (bendRate != 0f) {
        let lever: vec2<f32> = vec2<f32>(castPalmposition_1[2u], (-(castPalmposition_1[1u]) - 0.305f));
        let gradient: vec2<f32> = (vec2<f32>(-0.950796f, 0.309816f) * bendRate);
        let area: f32 = max(0.18f, (1f + dot(lever, gradient)));
        let _e700 = (objectNormal.yz - (gradient * (dot(lever, objectNormal.yz) / area)));
        objectNormal = vec3<f32>(objectNormal.x, _e700.x, _e700.y);
    }
    let _e709 = (hinge * objectNormal.yz);
    objectNormal = vec3<f32>(objectNormal.x, _e709.x, _e709.y);
    if false {
        objectNormal = normalize((objectNormal + (clothSlope * objectNormal[1u])));
    }
    if false {
        phi_1118_ = false;
        if false {
            phi_1118_ = (castPalmposition_1[1u] < 0.206f);
        }
        let _e726 = phi_1118_;
        if _e726 {
            local_5 = castPalmbloodCoord_1;
        } else {
            local_5 = normalize((objectNormal + clothSlope));
        }
        objectNormal = local_5;
    }
    if (castPalmanchor_1[3u] < 0f) {
        let _e736 = castPalmsleeveStation();
        let station_2: vec2<f32> = _e736;
        let side_3: f32 = sign(castPalmyokeY_1[3u]);
        let up_1: f32 = (side_3 * station_2[0u]);
        let cap: vec3<f32> = vec3<f32>((station_2[0u] * (1f + (0.68f * min(up_1, 0f)))), (-0.52f - (0.47f * max(0f, -(up_1)))), (0.91f * station_2[1u]));
        n = mix(objectNormal, normalize(cap), vec3(smoothstep(0.07f, 0.91f, -(castPalmanchor_1[3u]))));
        let _e769 = station_2;
        let _e771 = castPalmanchor_1[3u];
        param_10 = station_2;
        param_11 = side_3;
        param_12 = (1f + _e771);
        let _e775 = castPalmsleeveFoldvf2f1f1_((&param_10), (&param_11), (&param_12));
        let _e781 = (n.xz + (_e769 * (76f * _e775.y)));
        n = vec3<f32>(_e781.x, n.y, _e781.y);
        let _e787 = castPalmshoulderBlend();
        let _e788 = n;
        param_13 = _e787;
        param_14 = normalize(_e788);
        let _e790 = castPalmshoulderTurnvf4vf3_((&param_13), (&param_14));
        objectNormal = _e790;
    }
    let _e793 = (castPalmanchor_1[3u] > 0f);
    phi_1210_ = _e793;
    if _e793 {
        phi_1210_ = (castPalmanchor_1[3u] <= 1f);
    }
    let _e798 = phi_1210_;
    if _e798 {
        if (contact[3u] > 0.002f) {
            outward = normalize((castPalmposition_1 * vec3<f32>(1f, 0f, 1.42f)));
            lift = (0.82f * smoothstep(0.002f, 0.039f, contact[3u]));
            objectNormal = normalize((objectNormal + ((contact.xyz - outward) * (lift * dot(objectNormal, outward)))));
        }
        let _e823 = castPalmyokeX_1.xyz;
        let _e825 = castPalmyokeY_1.xyz;
        let _e827 = castPalmyokeZ_1.xyz;
        m_1 = transpose(mat3x3<f32>(vec3<f32>(_e823.x, _e823.y, _e823.z), vec3<f32>(_e825.x, _e825.y, _e825.z), vec3<f32>(_e827.x, _e827.y, _e827.z)));
        let _e843 = m_1[0];
        let _e845 = m_1[0];
        let _e848 = m_1[1];
        let _e850 = m_1[1];
        let _e853 = m_1[2];
        let _e855 = m_1[2];
        lengths = vec3<f32>(dot(_e843, _e845), dot(_e848, _e850), dot(_e853, _e855));
        lockWeight = castPalmanchor_1[3u];
        if false {
            lockWeight = (1f - smoothstep(0f, (0.139f - (0.66f * castPalmanchor_1[2u])), abs(fitted[1u])));
        }
        if false {
            param_15 = m_1;
            let _e870 = castPalmclothCofactormf33_((&param_15));
            local_6 = (_e870 * objectNormal);
        } else {
            local_6 = (m_1 * (objectNormal / lengths));
        }
        raised = local_6;
        objectNormal = normalize(mix(objectNormal, normalize(raised), vec3(lockWeight)));
    }
    let _e886 = castPalmaxisA_1;
    let _e887 = castPalmaxisB_1;
    let _e888 = castPalmaxisC_1;
    let _e889 = castPalmcenter_1;
    let _e910 = mat4x4<f32>(vec4<f32>(_e886.x, _e886.y, _e886.z, _e886.w), vec4<f32>(_e887.x, _e887.y, _e887.z, _e887.w), vec4<f32>(_e888.x, _e888.y, _e888.z, _e888.w), vec4<f32>(_e889.x, _e889.y, _e889.z, _e889.w));
    let axis_1: mat3x3<f32> = mat3x3<f32>(_e910[0].xyz, _e910[1].xyz, _e910[2].xyz);
    let _e918 = axis_1;
    let _e919 = objectNormal;
    let _e921 = axis_1[0];
    let _e923 = axis_1[0];
    let _e926 = axis_1[1];
    let _e928 = axis_1[1];
    let _e931 = axis_1[2];
    let _e933 = axis_1[2];
    transformedNormal = (_e918 * (_e919 / vec3<f32>(dot(_e921, _e923), dot(_e926, _e928), dot(_e931, _e933))));
    if false {
        let _e938 = castPalmaxisA_1;
        let _e939 = castPalmaxisB_1;
        let _e940 = castPalmaxisC_1;
        let _e941 = castPalmcenter_1;
        let _e962 = mat4x4<f32>(vec4<f32>(_e938.x, _e938.y, _e938.z, _e938.w), vec4<f32>(_e939.x, _e939.y, _e939.z, _e939.w), vec4<f32>(_e940.x, _e940.y, _e940.z, _e940.w), vec4<f32>(_e941.x, _e941.y, _e941.z, _e941.w));
        param_16 = mat3x3<f32>(_e962[0].xyz, _e962[1].xyz, _e962[2].xyz);
        let _e970 = castPalmclothCofactormf33_((&param_16));
        transformedNormal = (_e970 * objectNormal);
    }
    transformed = castPalmposition_1;
    let _e974 = bareArm;
    if _e974 {
        transformed = fitted;
    }
    if (castPalmanchor_1[3u] >= 2f) {
        param_17 = carpus;
        param_18 = castPalmposition_1;
        let _e981 = castPalmshoulderTurnvf4vf3_((&param_17), (&param_18));
        transformed = _e981;
    } else {
        if (castPalmanchor_1[3u] > 1f) {
            let _e985 = gripCode;
            curve = (vec3<f32>(((vec3(_e985) >> bitcast<vec3<u32>>(vec3<u32>(0u, 6u, 12u))) & vec3(63u))) - vec3(32f));
            let bits_1: vec3<f32> = floor(((castPalmanchor_1.xyz * 65536f) + vec3(0.5f)));
            let rest: vec3<f32> = (((castPalmanchor_1.xyz * 65536f) - bits_1) * 0.125f);
            let q_1: vec3<f32> = floor((bits_1 * 0.125f));
            let chord: vec3<f32> = (q_1 / vec3(8192f));
            curve = ((((curve * 8f) + bits_1) - (q_1 * 8f)) * 0.0002f);
            rounding = ((grip * (1f - (grip * grip))) * min(0.331f, (5.8f * length(chord))));
            let _e1031 = gripCode;
            if (((_e1031 >> bitcast<u32>(18u)) & 7u) == 4u) {
                rounding = (rounding * 0.55f);
            }
            transformed = (transformed + ((rest + (chord * (grip + rounding))) + (curve * ((grip * grip) + (rounding * (0.47f + (0.5f * grip)))))));
        }
    }
    if (castPalmelbowFlex_1[2u] < 0f) {
        transformed = fitted;
    }
    let _e1065 = (castPalmanchor_1[3u] == 0f);
    phi_1559_ = _e1065;
    if _e1065 {
        let _e1068 = (castPalmelbowFlex_1[2u] < 0f);
        phi_1558_ = _e1068;
        if !(_e1068) {
            let _e1072 = (castPalmelbowFlex_1[3u] == 0f);
            phi_1557_ = _e1072;
            if _e1072 {
                phi_1557_ = (abs(castPalmyokeY_1[3u]) > 65535f);
            }
            phi_1558_ = phi_1557_;
        }
        phi_1559_ = phi_1558_;
    }
    let _e1082 = phi_1559_;
    if _e1082 {
        transformed = (transformed + castPalmanchor_1.xyz);
    }
    if (castPalmelbowFlex_1[3u] > 1.5f) {
        let _e1090 = castPalmelbowStation();
        let joint: f32 = (1f - smoothstep(0.013f, 0.086f, abs((_e1090 - 0.005f))));
        transformed[0u] = (transformed[0u] * (1f + (0.018f * joint)));
        let _e1102 = castPalmwristTurn();
        let _e1106 = (_e1102 * (transformed.yz - vec2<f32>(-0.536036f, 0.167498f)));
        transformed = vec3<f32>(transformed.x, _e1106.x, _e1106.y);
        let _e1112 = castPalmforearmSpin();
        param_19 = _e1112;
        param_20 = transformed;
        let _e1114 = castPalmshoulderTurnvf4vf3_((&param_19), (&param_20));
        transformed = _e1114;
        let _e1117 = (transformed.yz + vec2<f32>(-0.536036f, 0.167498f));
        transformed = vec3<f32>(transformed.x, _e1117.x, _e1117.y);
    }
    let _e1128 = ((hinge * (transformed.yz + vec2<f32>(0.305f, 0f))) - vec2<f32>(0.305f, 0f));
    transformed = vec3<f32>(transformed.x, _e1128.x, _e1128.y);
    phi_1621_ = false;
    if !(false) {
        let _e1136 = castPalmelbowFlex_1[2u];
        let _e1138 = bareArm;
        phi_1621_ = ((_e1136 > 0f) && !(_e1138));
    }
    let _e1142 = phi_1621_;
    if _e1142 {
        transformed = fitted;
    }
    if (castPalmanchor_1[3u] < 0f) {
        let root: f32 = -(castPalmanchor_1[3u]);
        let tip: f32 = (1f - root);
        let side_4: f32 = sign(castPalmyokeY_1[3u]);
        let _e1155 = castPalmsleeveStation();
        let d_2: vec2<f32> = _e1155;
        let _e1161 = floor((vec3(abs(castPalmyokeY_1[3u])) / vec3<f32>(1f, 256f, 65536f)));
        const _e1162 = vec3(256f);
        let size_2: vec3<f32> = ((_e1161 - (floor((_e1161 / _e1162)) * _e1162)) / vec3<f32>(144f, 112f, 144f));
        param_21 = d_2;
        param_22 = side_4;
        let _e1170 = castPalmarmholevf2f1_((&param_21), (&param_22));
        let p_1: vec3<f32> = _e1170;
        let cap_1: vec3<f32> = vec3<f32>(((side_4 * p_1[1u]) * size_2[1u]), ((0.157f - (side_4 * p_1[0u])) * size_2[0u]), (p_1[2u] * size_2[2u]));
        let head: f32 = (side_4 * d_2[0u]);
        let crown: f32 = smoothstep(-0.71f, 0.85f, head);
        let ease: f32 = (root * tip);
        ring = mix(vec3<f32>(fitted[0u], 0f, fitted[2u]), cap_1, vec3(root));
        ring = (ring + (vec3<f32>(d_2[0u], -0.72f, d_2[1u]) * castPalmanchor_1[2u]));
        let pit_1: f32 = (1f - smoothstep(-0.82f, 0.21f, head));
        let _e1231 = (ring.xz * (1f - (ease * (0.25f + (0.36f * pit_1)))));
        ring = vec3<f32>(_e1231.x, ring.y, _e1231.y);
        ring[1u] = (ring[1u] - (ease * (0.006f + (0.029f * crown))));
        param_23 = d_2;
        param_24 = side_4;
        param_25 = tip;
        let _e1249 = castPalmsleeveFoldvf2f1f1_((&param_23), (&param_24), (&param_25));
        ring[1u] = (ring[1u] + _e1249.x);
        centre = ((castPalmyokeY_1.xyz * (1f - (tip * tip))) + (vec3<f32>(0f, (fitted[1u] - (0.192f * root)), 0f) * (tip * tip)));
        let _e1273 = ease;
        let _e1275 = crown;
        param_26 = castPalmyokeX_1;
        param_27 = vec3<f32>(0f, (-(_e1273) * (0.062f + (0.032f * _e1275))), 0f);
        let _e1281 = castPalmshoulderTurnvf4vf3_((&param_26), (&param_27));
        centre = (centre + _e1281);
        let _e1284 = centre;
        let _e1285 = castPalmshoulderBlend();
        param_28 = _e1285;
        param_29 = ring;
        let _e1287 = castPalmshoulderTurnvf4vf3_((&param_28), (&param_29));
        transformed = (_e1284 + _e1287);
    }
    let _e1291 = (castPalmanchor_1[3u] > 0f);
    phi_1811_ = _e1291;
    if _e1291 {
        phi_1811_ = (castPalmanchor_1[3u] <= 1f);
    }
    let _e1296 = phi_1811_;
    if _e1296 {
        if false {
            local_7 = fitted;
        } else {
            local_7 = ((castPalmanchor_1.xyz + (fitted - castPalmposition_1)) + (contact.xyz * contact[3u]));
        }
        let _e1310 = local_7;
        p_2 = vec4<f32>(_e1310.x, _e1310.y, _e1310.z, 1f);
        pin = castPalmanchor_1[3u];
        if false {
            face = clamp(((castPalmposition_1[2u] - 0.01f) * 10.7f), -1f, 1f);
            bend = 0f;
            p_2[1u] = (p_2[1u] * (1f + (bend * ((-0.39f + (0.46f * face)) + (0.34f * max(0f, face))))));
            if false {
                pin = (1f - smoothstep(0f, (0.139f - (0.66f * castPalmanchor_1[2u])), abs(fitted[1u])));
            }
        }
        transformed = (mix(transformed, vec3<f32>(dot(castPalmyokeX_1, p_2), dot(castPalmyokeY_1, p_2), dot(castPalmyokeZ_1, p_2)), vec3(pin)) + sweep);
    }
    castPalmtransfer = castPalmbloodCoord_1;
    castPalmwashOut = vec3<f32>(0f, 0f, 0f);
    castPalmpiping = vec2<f32>(0f, 0f);
    castPalmpoint = transformed;
    castPalmsurface = transformedNormal;
    let _e1364 = transformed;
    return;
}

struct castPalmArgs {mposition:vec3f,mnormal:vec3f,muv:vec2f,mcolor:vec3f,minstanceColor:vec3f,manchor:vec4f,myokeX:vec4f,myokeY:vec4f,myokeZ:vec4f,mbloodCoord:vec3f,melbowFlex:vec4f,maxisA:vec4f,maxisB:vec4f,maxisC:vec4f,mcenter:vec4f}
struct castPalmResult {mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f,mpoint:vec3f,msurface:vec3f}
fn castPalmWarp(args:castPalmArgs)->castPalmResult{
castPalmposition_1=args.mposition;
castPalmnormal_1=args.mnormal;
castPalmuv_1=args.muv;
castPalmcolor_1=args.mcolor;
castPalminstanceColor_1=args.minstanceColor;
castPalmanchor_1=args.manchor;
castPalmyokeX_1=args.myokeX;
castPalmyokeY_1=args.myokeY;
castPalmyokeZ_1=args.myokeZ;
castPalmbloodCoord_1=args.mbloodCoord;
castPalmelbowFlex_1=args.melbowFlex;
castPalmaxisA_1=args.maxisA;
castPalmaxisB_1=args.maxisB;
castPalmaxisC_1=args.maxisC;
castPalmcenter_1=args.mcenter;
castPalmmain_1();
var value:castPalmResult;
value.mvMapUv=castPalmvMapUv;
value.mvColor=castPalmvColor;
value.mtransfer=castPalmtransfer;
value.mwashOut=castPalmwashOut;
value.mpiping=castPalmpiping;
value.mvClothCut=castPalmvClothCut;
value.mpoint=castPalmpoint;
value.msurface=castPalmsurface;
return value;
}


struct VertexOutput {at:vec3f,coatNormal:vec3f,mvMapUv:vec2f,mvColor:vec3f,mtransfer:vec3f,mwashOut:vec3f,mpiping:vec2f,mvClothCut:vec4f}
// The main eye uses every authored vertex. Secondary cameras keep the
// same actor and pose with the donor’s matching distance model.
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
let eye=camera.at;var args:castPalmArgs;var model:mat4x4f;
var start=0u;var taken=false;
{
var bwUseRow=false;var bwPickedIndex=0u;var bwPickedPose=0u;
var bwChannel0=0u;var bwChannel1=0u;var bwChannel2=0u;var bwChannel3=0u;var bwChannel4=0u;var bwChannel5=0u;
{ let end=u32(castPose[68u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/14u;
let sampleId=(block%14u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2508u,${farCount(7)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(104394u,${farStart(7)}u,light)+vi);
bwPickedPose=u32(castPose[6u])+id*27u;
bwChannel0=43551u;bwChannel1=45123u;bwChannel2=46171u;bwChannel3=47743u;bwChannel4=98630u;bwChannel5=50101u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[69u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(107u,${Math.ceil(farCount(7)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<20448u);
 bwPickedIndex=castBothU(881162u+vi);
 bwChannel0=379465u;bwChannel1=390577u;bwChannel2=397985u;bwChannel3=409097u;bwChannel4=840418u;bwChannel5=425765u;
}else{
 if(sampleId>=select(2508u,${farCount(7)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(104394u,${farStart(7)}u,light)+sampleId);
 bwChannel0=43551u;bwChannel1=45123u;bwChannel2=46171u;bwChannel3=47743u;bwChannel4=98630u;bwChannel5=50101u;
}
bwPickedPose=u32(castPose[7u])+id*27u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[72u]);
if(!taken&&instance<end){
let block=instance-start;let id=block/14u;
let sampleId=(block%14u)*192u+v.vertexIndex;
let light=!isMainCamera&&bwCastCompact();let corners=select(2508u,${farCount(11)}u,light);
if(light&&sampleId>=corners){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
let vi=select(0u,sampleId,sampleId<corners);
bwPickedIndex=castU(select(140388u,${farStart(11)}u,light)+vi);
bwPickedPose=u32(castPose[10u])+id*27u;
bwChannel0=61548u;bwChannel1=63120u;bwChannel2=64168u;bwChannel3=65740u;bwChannel4=134624u;bwChannel5=68098u;
bwUseRow=true;taken=true;}start=end;}
{ let end=u32(castPose[73u]);
if(!taken&&instance<end){
let light=bwCastCompact();let blocks=select(107u,${Math.ceil(farCount(11)/192)}u,light);
let block=instance-start;let id=block/blocks;
let sampleId=(block%blocks)*192u+v.vertexIndex;
if(isMainCamera&&!light){
 let vi=select(0u,sampleId,sampleId<20448u);
 bwPickedIndex=castBothU(1128782u+vi);
 bwChannel0=503275u;bwChannel1=514387u;bwChannel2=521795u;bwChannel3=532907u;bwChannel4=1088038u;bwChannel5=549575u;
}else{
 if(sampleId>=select(2508u,${farCount(11)}u,light)){var off:VertexOutput;off.at=camera.at-camera.forward;return off;}
 bwPickedIndex=castU(select(140388u,${farStart(11)}u,light)+sampleId);
 bwChannel0=61548u;bwChannel1=63120u;bwChannel2=64168u;bwChannel3=65740u;bwChannel4=134624u;bwChannel5=68098u;
}
bwPickedPose=u32(castPose[11u])+id*27u;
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
let poseElbowFlex=castFour(castOffset+23u);
var attributes:castPalmArgs;
attributes.mposition=modelPosition;
attributes.mnormal=modelNormal;
attributes.muv=modelUv;
attributes.mcolor=modelColor;
attributes.minstanceColor=castTint;
attributes.manchor=modelAnchor;
attributes.myokeX=poseYokeX;
attributes.myokeY=vec4f(0.);
attributes.myokeZ=vec4f(0.);
attributes.mbloodCoord=modelBloodCoord;
attributes.melbowFlex=poseElbowFlex;
attributes.maxisA=castModel[0];
attributes.maxisB=castModel[1];
attributes.maxisC=castModel[2];
attributes.mcenter=castModel[3];

model=castModel;args=attributes;
}
}
let warped=castPalmWarp(args);var result:VertexOutput;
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
