// Last Ride Out, skin. Original pigment, detail and surface response.
// No @diagnostic stands on a function here: Safari 26 refuses the program for
// it, and Spawn's own word over each text says the same for all browsers.
import {maps} from './outfit.js';
export const textures={castKnit:maps.castKnit,castKnitMask:maps.castKnitMask};
export const surface=`
var<private> bodyPigmentsampleKnit_1: vec4<f32>;
var<private> bodyPigmentvMapUv_1: vec2<f32>;
var<private> bodyPigmentdryness_1: f32;
var<private> bodyPigmentvColor_1: vec3<f32>;
var<private> bodyPigmentvViewPosition_1: vec3<f32>;
var<private> bodyPigmentdermis_1: vec3<f32>;
var<private> bodyPigmentsurfaceN_1: vec3<f32>;
var<private> bodyPigmentpigment_1: vec4<f32>;
var<private> bodyPigmentreliefResult: vec4<f32>;
var<private> bodyPigmentextra: vec2<f32>;

fn bodyPigmentskinNormalvf3vf3f1f1vf3_(n: ptr<function, vec3<f32>>, p: ptr<function, vec3<f32>>, height: ptr<function, f32>, region: ptr<function, f32>, plane: ptr<function, vec3<f32>>) -> vec3<f32> {
    var gradient: vec3<f32>;
    var scale: f32;
    let _e311 = (*p);
    let _e312 = (dpdx(_e311)+dpdyFine(dpdxFine(_e311)-dpdx(_e311)));
    let dx: vec3<f32> = _e312;
    let _e314 = -dpdy((*p));
    let dy: vec3<f32> = _e314;
    let r: vec3<f32> = cross(dy, (*n));
    let s: vec3<f32> = cross((*n), dx);
    let det: f32 = dot(dx, r);
    let _e324 = r;
    let _e325 = (*height);
    let _e326 = (dpdx(_e325)+dpdyFine(dpdxFine(_e325)-dpdx(_e325)));
    let _e328 = s;
    let _e330 = -dpdy((*height));
    gradient = ((_e324 * _e326) + (_e328 * _e330));
    scale = (sign(det) / max(0.0000000001f, abs(det)));
    let _e339 = (*n);
    (*plane) = _e339;
    return normalize(((*plane) - (gradient * (0.00047f * scale))));
}

fn bodyPigmenttissueNoisevf3_(p_1: ptr<function, vec3<f32>>) -> f32 {
    var f: vec3<f32>;
    var g: vec4<f32>;
    f = fract((*p_1));
    f = ((f * f) * (vec3(3f) - (f * 2f)));
    let cell: vec3<f32> = floor((*p_1));
    let v: f32 = dot(cell, vec3<f32>(1f, 37f, 113f));
    let a: vec4<f32> = (vec4(v) + vec4<f32>(0f, 1f, 37f, 38f));
    g = mix(fract((sin(a) * 4375.17f)), fract((sin((a + vec4(113f))) * 4375.17f)), vec4(f[2u]));
    return (mix(mix(g[0u], g[1u], f[0u]), mix(g[2u], g[3u], f[0u]), f[1u]) - 0.5f);
}

fn bodyPigmentmain_1() {
    var sampledDiffuseColor: vec4<f32>;
    var diffuseColor: vec4<f32>;
    var p_2: vec2<f32>;
    var d: f32;
    var veil: f32;
    var roughnessFactor: f32;
    var stain: f32;
    var pores: f32;
    var nearArm: f32;
    var base: vec3<f32>;
    var bloom: f32;
    var param: vec3<f32>;
    var speck: f32;
    var param_1: vec3<f32>;
    var h: f32;
    var side: f32;
    var a_1: f32;
    var show: f32;
    var near: f32;
    var path: f32;
    var vein: f32;
    var fork: f32;
    var root_1: f32;
    var raised: f32;
    var joint: f32;
    var flank: f32;
    var nearHand: f32;
    var grain: f32;
    var param_2: vec3<f32>;
    var fine: f32;
    var param_3: vec3<f32>;
    var dry: f32;
    var detail: f32;
    var pigment: vec3<f32>;
    var chart: vec2<f32>;
    var inside: f32;
    var x: f32;
    var y: f32;
    var line: f32;
    var groove: f32;
    var lip: f32;
    var fold: f32;
    var trace: vec3<f32>;
    var span: vec3<f32>;
    var cut: vec3<f32>;
    var rim: vec3<f32>;
    var param_4: vec3<f32>;
    var param_5: vec3<f32>;
    var normal: vec3<f32>;
    var skinPlane: vec3<f32>;
    var param_6: vec3<f32>;
    var param_7: vec3<f32>;
    var param_8: f32;
    var param_9: f32;
    var param_10: vec3<f32>;
    var phi_214_: bool;
    var phi_221_: bool;
    var phi_669_: bool;
    var phi_750_: bool;
    var phi_758_: bool;
    var phi_946_: bool;
    sampledDiffuseColor = bodyPigmentsampleKnit_1;
    diffuseColor = sampledDiffuseColor;
    let crease: f32 = (smoothstep(0.328f, 0.466f, bodyPigmentvMapUv_1[1u]) * (1f - smoothstep(0.524f, 0.615f, bodyPigmentvMapUv_1[1u])));
    let wash: f32 = (max((crease * 0.73f), (bodyPigmentdryness_1 * (1f - step(0.65f, bodyPigmentvMapUv_1[1u])))) * (1f - smoothstep(0.056f, 0.584f, sampledDiffuseColor[1u])));
    let _e414 = (sampledDiffuseColor.xyz + (vec3<f32>(0.422f, 0.325f, 0.293f) * wash));
    sampledDiffuseColor = vec4<f32>(_e414.x, _e414.y, _e414.z, sampledDiffuseColor.w);
    sampledDiffuseColor[3u] = mix(sampledDiffuseColor[3u], 0.856f, wash);
    let _e428 = (bodyPigmentvMapUv_1[1u] > 0.175f);
    phi_214_ = _e428;
    if _e428 {
        phi_214_ = (bodyPigmentvMapUv_1[1u] < 0.29f);
    }
    let _e433 = phi_214_;
    phi_221_ = _e433;
    if _e433 {
        phi_221_ = (bodyPigmentvMapUv_1[0u] < 0.445f);
    }
    let _e438 = phi_221_;
    if _e438 {
        p_2 = vec2<f32>(((fract((bodyPigmentvMapUv_1[0u] * 2f)) * 512f) - 256f), ((1f - bodyPigmentvMapUv_1[1u]) * 1024f));
        let _e452 = (p_2[0u] + 20f);
        d = abs((((_e452 - (floor((_e452 / 304f)) * 304f)) - 155f) + (0.32f * (p_2[1u] - 761f))));
        veil = ((1f - smoothstep(13f, 39f, d)) * (1f - smoothstep(3f, 34f, abs((p_2[1u] - 761f)))));
        sampledDiffuseColor = mix(sampledDiffuseColor, vec4<f32>(0.882f, 0.669f, 0.574f, 0.72f), vec4(veil));
    }
    let _e481 = (diffuseColor.xyz * bodyPigmentvColor_1);
    diffuseColor = vec4<f32>(_e481.x, _e481.y, _e481.z, diffuseColor.w);
    let tissue: vec3<f32> = sampledDiffuseColor.xyz;
    let intact: f32 = smoothstep(0.34f, 0.673f, sampledDiffuseColor[3u]);
    let arm: f32 = (1f - smoothstep(0.61f, 0.68f, bodyPigmentvMapUv_1[1u]));
    let dryGround: vec3<f32> = ((tissue * mix(vec3<f32>(0.975f, 1.026f, 1.117f), vec3<f32>(0.976f, 1.068f, 1.15f), vec3(arm))) + (mix(vec3<f32>(0.036f, 0.049f, 0.065f), vec3<f32>(0.022f, 0.128f, 0.145f), vec3(arm)) * tissue[0u]));
    let fluid = tissue * (.37 + tissue*.77) * vec3f(.951,.771,.827);
    let _e522 = (bodyPigmentvColor_1 * mix(fluid, dryGround, vec3(intact)));
    diffuseColor = vec4<f32>(_e522.x, _e522.y, _e522.z, diffuseColor.w);
    let shaftSkin: f32 = ((intact * smoothstep(0.274f, 0.421f, bodyPigmentvMapUv_1[1u])) * (1f - smoothstep(0.607f, 0.659f, bodyPigmentvMapUv_1[1u])));
    let _e545 = (diffuseColor.xyz * (vec3(1f) - (vec3<f32>(0.224f, 0.136f, 0.119f) * shaftSkin)));
    diffuseColor = vec4<f32>(_e545.x, _e545.y, _e545.z, diffuseColor.w);
    if (bodyPigmentvMapUv_1[1u] < 0.06f) {
        let xy: vec2<f32> = (vec2<f32>(bodyPigmentvMapUv_1[0u], (1f - bodyPigmentvMapUv_1[1u])) * 1024f);
        let _e564 = (xy[0u] - 13f);
        let d_1: vec2<f32> = vec2<f32>((((_e564 - (floor((_e564 / 100f)) * 100f)) - 50f) / 14f), ((xy[1u] - 990.57f) / 14.25f));
        let edge: f32 = max((abs(d_1[0u]) + ((0.081f * d_1[1u]) * d_1[1u])), ((0.932f * abs(d_1[1u])) + ((0.184f * d_1[0u]) * d_1[0u])));
        let nail: f32 = (1f - smoothstep(0.74f, 1.33f, edge));
        let cuticle: f32 = (1f - smoothstep(-1.02f, 0.68f, d_1[1u]));
        let angle: f32 = (fract((floor(((xy[0u] - 13f) * 0.01f)) * 0.618f)) - 0.5f);
        let end: f32 = (((d_1[1u] + ((0.23f * d_1[0u]) * d_1[0u])) + (angle * d_1[0u])) + (0.28f * (tissue[1u] - (0.48f * tissue[0u]))));
        let free: f32 = smoothstep(0.54f, 0.84f, end);
        let dirt: f32 = (smoothstep(0.72f, 1.02f, end) * (0.56f + (0.41f * abs(d_1[0u]))));
        let root: f32 = (1f - smoothstep(-0.96f, -0.57f, (d_1[1u] - ((0.24f * d_1[0u]) * d_1[0u]))));
        let bed: vec3<f32> = ((((vec3<f32>(0.567f, 0.321f, 0.277f) + (vec3<f32>(0.178f, 0.221f, 0.172f) * free)) + (vec3<f32>(0.065f, 0.083f, 0.082f) * root)) - (vec3<f32>(0.568f, 0.407f, 0.354f) * dirt)) - vec3((0.05f * cuticle)));
        let _e680 = mix(diffuseColor.xyz, (bodyPigmentvColor_1 * bed), vec3((nail * (0.63f + (0.287f * cuticle)))));
        diffuseColor = vec4<f32>(_e680.x, _e680.y, _e680.z, diffuseColor.w);
    }
    roughnessFactor = max(((0.306f + (0.01f * arm)) + (0.214f * bodyPigmentdryness_1)), sampledDiffuseColor[3u]);
    stain = ((1f - smoothstep(0.18f, 0.78f, roughnessFactor)) * ((0.845f - (0.135f * arm)) - (0.392f * bodyPigmentdryness_1)));
    pores = (arm * (tissue[1u] - (0.56f * tissue[0u])));
    let fleck: f32 = ((arm * intact) * (tissue[1u] - (0.74f * tissue[0u])));
    let grainScale: f32 = (arm * smoothstep(0.215f, 0.293f, bodyPigmentvMapUv_1[1u]));
    let surface: f32 = (grainScale * clamp((roughnessFactor - 0.703f), -0.039f, 0.047f));
    let _e744 = (diffuseColor.xyz * ((vec3(1f) + (vec3<f32>(0.31f, 0.441f, 0.49f) * fleck)) + vec3((2.16f * surface))));
    diffuseColor = vec4<f32>(_e744.x, _e744.y, _e744.z, diffuseColor.w);
    pores = (pores + ((0.85f * fleck) + (2.42f * surface)));
    let _e759 = (shaftSkin > 0f);
    phi_669_ = _e759;
    if _e759 {
        phi_669_ = (dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1) < 8f);
    }
    let _e765 = phi_669_;
    if _e765 {
        nearArm = (shaftSkin * (1f - smoothstep(1.4f, 8f, dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1))));
        base = (bodyPigmentdermis_1 + vec3<f32>((0.19f * bodyPigmentdryness_1), 0f, (0.11f * bodyPigmentdryness_1)));
        param = (base * 38f);
        let _e782 = bodyPigmenttissueNoisevf3_((&param));
        bloom = _e782;
        param_1 = (base * 214f);
        let _e785 = bodyPigmenttissueNoisevf3_((&param_1));
        speck = _e785;
        let _e801 = (diffuseColor.xyz * (vec3(1f) + ((((vec3<f32>(0.248f, 0.408f, 0.456f) * bloom) + (vec3<f32>(0.224f, 0.302f, 0.277f) * speck)) - (vec3<f32>(0.096f, 0.047f, 0.022f) * abs(bloom))) * nearArm)));
        diffuseColor = vec4<f32>(_e801.x, _e801.y, _e801.z, diffuseColor.w);
        pores = (pores + (nearArm * ((0.105f * speck) + (0.057f * bloom))));
    }
    let _e819 = (bodyPigmentvMapUv_1[1u] > 0.167f);
    phi_750_ = _e819;
    if _e819 {
        phi_750_ = (bodyPigmentvMapUv_1[1u] < 0.619f);
    }
    let _e824 = phi_750_;
    phi_758_ = _e824;
    if _e824 {
        phi_758_ = (dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1) < 11f);
    }
    let _e830 = phi_758_;
    if _e830 {
        h = ((bodyPigmentvMapUv_1[1u] - 0.226f) * 1.055f);
        side = sign((0.5f - bodyPigmentvMapUv_1[0u]));
        a_1 = ((side * (fract((2f * bodyPigmentvMapUv_1[0u])) - 0.5f)) * 10.5822f);
        show = ((intact * smoothstep(-0.059f, -0.014f, h)) * (1f - smoothstep(0.225f, 0.319f, h)));
        near = (1f - smoothstep(2.2f, 11f, dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1)));
        path = (((a_1 + (0.126f * sin(((47f * h) + side)))) + (0.051f * sin((93f * h)))) + (0.43f * bodyPigmentdryness_1));
        vein = ((path + 0.82f) - (3.41f * h));
        fork = ((path + 0.142f) + (3.36f * h));
        root_1 = (max(0f, (1f - (6.92f * abs(vein)))) + ((0.71f * max(0f, (1f - (9.5f * abs(fork))))) * (1f - smoothstep(0.067f, 0.117f, h))));
        raised = ((((root_1 * root_1) * show) * near) * (0.56f + (5.1f * surface)));
        joint = (smoothstep(0.127f, 0.283f, h) * (1f - smoothstep(0.283f, 0.394f, h)));
        flank = sin(((a_1 + (2.9f * h)) - 0.25f));
        let _e941 = (diffuseColor.xyz * ((vec3(1f) + (((vec3<f32>(0.035f, -0.031f, -0.045f) * joint) + (vec3<f32>(0.081f, 0.014f, -0.043f) * flank)) * (show * near))) - (vec3<f32>(0.264f, 0.094f, 0.024f) * raised)));
        diffuseColor = vec4<f32>(_e941.x, _e941.y, _e941.z, diffuseColor.w);
        pores = (pores + (0.49f * raised));
        roughnessFactor = (roughnessFactor - ((0.076f * show) * near));
    }
    let _e960 = (bodyPigmentvMapUv_1[1u] < 0.283f);
    phi_946_ = _e960;
    if _e960 {
        phi_946_ = (dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1) < 4f);
    }
    let _e966 = phi_946_;
    if _e966 {
        nearHand = ((1f - smoothstep(0.221f, 0.283f, bodyPigmentvMapUv_1[1u])) * (1f - smoothstep(0.41f, 4f, dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1))));
        param_2 = (bodyPigmentdermis_1 * 213f);
        let _e979 = bodyPigmenttissueNoisevf3_((&param_2));
        grain = _e979;
        param_3 = (bodyPigmentdermis_1 * 886f);
        let _e982 = bodyPigmenttissueNoisevf3_((&param_3));
        fine = (_e982 * (1f - smoothstep(0.23f, 1.12f, dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1))));
        dry = smoothstep(0.36f, 0.68f, roughnessFactor);
        detail = ((0.61f + (0.39f * dry)) * ((0.54f * grain) + (0.81f * fine)));
        pigment = (vec3<f32>(0.951f, 1.008f, 1.014f) + (vec3<f32>(0.24f, 0.343f, 0.388f) * detail));
        if (bodyPigmentvMapUv_1[1u] > 0.151f) {
            chart = vec2<f32>(((fract((2f * bodyPigmentvMapUv_1[0u])) - 0.5f) * 10.5822f), (((1f - bodyPigmentvMapUv_1[1u]) * 1024f) - 793f));
            inside = smoothstep(0.09f, 0.65f, -(cos(chart[0u])));
            x = ((sign((0.5f - bodyPigmentvMapUv_1[0u])) * sin(chart[0u])) * 39f);
            y = ((chart[1u] + (1.54f * grain)) + (0.47f * fine));
            line = (((y + 6f) + (0.134f * x)) - ((0.005f * x) * x));
            groove = (clamp((1f - (0.81f * abs(line))), 0f, 1f) + (0.72f * clamp((1f - abs(((line + 4.2f) - (0.108f * x)))), 0f, 1f)));
            lip = clamp((1f - (0.51f * abs((line - 1.91f)))), 0f, 1f);
            fold = (((0.283f * groove) - (0.12f * lip)) * (1f - smoothstep(13f, 36f, abs(x))));
            trace = vec3<f32>((((x + 2f) + ((0.021f * (y - 24f)) * (y - 24f))) + (0.13f * (y - 24f))), (((y - 40f) + (0.225f * x)) - ((0.008f * x) * x)), (((y - 56f) + (0.18f * x)) + ((0.0026f * x) * x)));
            span = clamp((vec3(1.36f) - abs(vec3<f32>(((y - 29f) * 0.037f), ((x + 9f) * 0.044f), ((x - 12f) * 0.04f)))), vec3(0f), vec3(1f));
            cut = max(vec3<f32>(0f, 0f, 0f), (vec3(1f) - (abs(trace) * vec3<f32>(0.62f, 0.764f, 0.858f))));
            rim = max(vec3<f32>(0f, 0f, 0f), (vec3(1f) - (abs((trace - vec3(1.94f))) * 0.469f)));
            fold = (fold + dot(span, (((cut * 0.36f) * cut) - (rim * 0.083f))));
            fold = (fold * (inside * (1f - smoothstep(61f, 72f, y))));
            pigment = (pigment - (vec3<f32>(0.839f, 1.12f, 1.05f) * fold));
            pores = (pores - (nearHand * fold));
        }
        let _e1178 = (diffuseColor.xyz * mix(vec3<f32>(1f, 1f, 1f), pigment, vec3(nearHand)));
        diffuseColor = vec4<f32>(_e1178.x, _e1178.y, _e1178.z, diffuseColor.w);
        pores = (pores + (nearHand * ((0.27f * detail) + (0.32f * (tissue[1u] - (0.55f * tissue[0u]))))));
        roughnessFactor = max(0.302f, (roughnessFactor - (nearHand * ((0.081f * dry) + (0.11f * detail)))));
    }
    if (bodyPigmentvMapUv_1[1u] > 0.671f) {
        let grain_1: f32 = (tissue[1u] - (0.79f * tissue[0u]));
        let drySkin: f32 = smoothstep(0.35f, 0.69f, roughnessFactor);
        pores = (pores + (drySkin * ((grain_1 * 0.79f) + ((tissue[2u] - 0.63f) * 0.24f))));
        let _e1239 = diffuseColor.xyz * (1. + vec3f(.47,.68,.51)*drySkin*grain_1);
        diffuseColor = vec4<f32>(_e1239.x, _e1239.y, _e1239.z, diffuseColor.w);
        roughnessFactor = (roughnessFactor - (drySkin * clamp((0.034f - (0.24f * grain_1)), 0f, 0.14f)));
        let close: f32 = (1f - smoothstep(0.54f, 2.7f, dot(bodyPigmentvViewPosition_1, bodyPigmentvViewPosition_1)));
        if (close > 0f) {
            param_4 = (bodyPigmentdermis_1 * 177f);
            let _e1263 = bodyPigmenttissueNoisevf3_((&param_4));
            param_5 = (bodyPigmentdermis_1 * 533f);
            let _e1266 = bodyPigmenttissueNoisevf3_((&param_5));
            let grain3D: f32 = (_e1263 + (0.71f * _e1266));
            let _e1277 = diffuseColor.xyz * (1. + vec3f(.39,.52,.46)*close*grain3D);
            diffuseColor = vec4<f32>(_e1277.x, _e1277.y, _e1277.z, diffuseColor.w);
            pores = (pores + ((close * 0.114f) * grain3D));
        }
        let pocket: f32 = (1f - smoothstep(0.69f, 0.794f, bodyPigmentvMapUv_1[1u]));
        let dryWash: f32 = ((bodyPigmentdryness_1 * bodyPigmentdryness_1) * (1f - drySkin));
        stain = (stain * (1f - (0.78f * max(pocket, dryWash))));
        let trail: f32 = (1f - smoothstep(0.05f, 0.477f, tissue[1u]));
        // Dry blood settles into the existing throat folds and wound track.
        let _e1322 = mix(diffuseColor.xyz,bodyPigmentvColor_1*vec3f(.49,.159,.128),
            bodyPigmentdryness_1*bodyPigmentdryness_1*trail*.87);
        diffuseColor = vec4<f32>(_e1322.x, _e1322.y, _e1322.z, diffuseColor.w);
        roughnessFactor = mix(roughnessFactor, 0.86f, max(pocket, dryWash));
    }
    diffuseColor[3u] = 1f;
    normal = bodyPigmentsurfaceN_1;
    let geometric: vec3<f32> = normal;
    let _e1338 = bodyPigmentvViewPosition_1;
    let _e1340 = stain;
    let _e1341 = stain;
    let _e1345 = pores;
    param_6 = normal;
    param_7 = -(_e1338);
    param_8 = ((_e1340 * (0.54f + (0.74f * _e1341))) + (0.57f * _e1345));
    param_9 = 0f;
    let _e1349 = bodyPigmentskinNormalvf3vf3f1f1vf3_((&param_6), (&param_7), (&param_8), (&param_9), (&param_10));
    skinPlane = param_10;
    normal = _e1349;
    let _e1351 = geometric;
    let _e1352 = (dpdx(_e1351)+dpdyFine(dpdxFine(_e1351)-dpdx(_e1351)));
    let _e1355 = -dpdy(geometric);
    let dq: vec3<f32> = max(abs(_e1352), abs(_e1355));
    let r_1: f32 = min(1f, (max(0.045f, roughnessFactor) + max(dq[0u], max(dq[1u], dq[2u]))));
    let _e1371 = diffuseColor.xyz;
    bodyPigmentpigment_1 = vec4<f32>(_e1371.x, _e1371.y, _e1371.z, r_1);
    let _e1377 = normal;
    bodyPigmentreliefResult = vec4<f32>(_e1377.x, _e1377.y, _e1377.z, (stain + (0.176f * intact)));
    bodyPigmentextra = vec2<f32>((0.31f + (0.285f * (1f - smoothstep(0.075f, 0.291f, bodyPigmentvMapUv_1[1u])))), (((0.43f + (0.61f * arm)) * smoothstep(0.019f, 0.124f, bodyPigmentvColor_1[0u])) * smoothstep(0.025f, 0.152f, diffuseColor[0u])));
    return;
}

struct bodyPigmentInput {mvMapUv:vec2f,mvColor:vec3f,mdermis:vec3f,mdryness:f32,msampleKnit:vec4f,msurfaceN:vec3f,mvViewPosition:vec3f}
struct bodyPigmentOutput {mpigment:vec4f,mreliefResult:vec4f,mextra:vec2f}
fn bodyPigment(q:bodyPigmentInput)->bodyPigmentOutput{
bodyPigmentvMapUv_1=q.mvMapUv;
bodyPigmentvColor_1=q.mvColor;
bodyPigmentdermis_1=q.mdermis;
bodyPigmentdryness_1=q.mdryness;
bodyPigmentsampleKnit_1=q.msampleKnit;
bodyPigmentsurfaceN_1=q.msurfaceN;
bodyPigmentvViewPosition_1=q.mvViewPosition;
bodyPigmentmain_1();
var out:bodyPigmentOutput;
out.mpigment=bodyPigmentpigment_1;
out.mreliefResult=bodyPigmentreliefResult;
out.mextra=bodyPigmentextra;
return out;
}
var<private> bodyScatterworldY_1: vec3<f32>;
var<private> bodyScatterresult: vec3<f32>;
var<private> bodyScatterbaseLight_1: vec3<f32>;
var<private> bodyScatterdye_1: vec3<f32>;
var<private> bodyScatterviewN_1: vec3<f32>;
var<private> bodyScatterviewDir_1: vec3<f32>;
var<private> bodyScattercoat_1: vec3<f32>;
var<private> bodyScattersunView_1: vec3<f32>;
var<private> bodyScatterindirectLight_1: vec3<f32>;
var<private> bodyScattergeometricN_1: vec3<f32>;
var<private> bodyScatterkeyLight_1: vec3<f32>;
var<private> bodyScattersunBeam_1: vec3<f32>;

fn bodyScatterscatterSkinvf3vf3vf3vf3f1vf3f1vf3f1vf3vf3vf3_(lit: ptr<function, vec3<f32>>, base: ptr<function, vec3<f32>>, N: ptr<function, vec3<f32>>, V: ptr<function, vec3<f32>>, wet: ptr<function, f32>, L: ptr<function, vec3<f32>>, thin: ptr<function, f32>, indirect: ptr<function, vec3<f32>>, exposed: ptr<function, f32>, plane: ptr<function, vec3<f32>>, direct: ptr<function, vec3<f32>>, beam: ptr<function, vec3<f32>>) -> vec3<f32> {
    var diffusion: vec3<f32>;
    var gleam: f32;
    var reflection: vec3<f32>;
    let nv: f32 = clamp(dot((*N), (*V)), 0f, 1f);
    let edge: f32 = (1f - nv);
    let rim: f32 = ((edge * edge) * edge);
    let lens: f32 = clamp(-((*thin)), 0f, 1f);
    let _e212 = (*thin);
    (*thin) = max(0f, _e212);
    let R: vec3<f32> = reflect(-((*V)), (*N));
    let up: vec3<f32> = bodyScatterworldY_1;
    let horizon: f32 = dot(R, up);
    let altitude: f32 = dot((*plane), up);
    let nl: f32 = dot((*N), (*L));
    let facing: f32 = dot((*plane), (*L));
    let liquid: f32 = smoothstep(0.54f, 0.93f, (*wet));
    let light: vec3<f32> = clamp(((*indirect) / max(vec3<f32>(0.007f, 0.007f, 0.007f), (*base))), vec3<f32>(0f, 0f, 0f), vec3<f32>(1.39f, 1.39f, 1.39f));
    let fill: f32 = dot(light, vec3<f32>(0.27f, 0.57f, 0.16f));
    let diffuse: f32 = ((*exposed) * (1f - ((0.76f * (*wet)) * (*wet))));
    let smoothKey: f32 = (max(0f, facing) - max(0f, nl));
    let path: vec3<f32> = (vec3<f32>(0.543f, 0.235f, 0.124f) * (0.36f + (1.09f * (*thin))));
    let wrap: vec3<f32> = ((sqrt((vec3((facing * facing)) + (path * path))) - vec3(abs(facing))) * 0.5f);
    let energy: vec3<f32> = (((*beam) * 0.31831f) * (*base));
    let incident: vec3<f32> = min(energy, ((*direct) / vec3(max(0.082f, nl))));
    let through: f32 = max(0f, dot((*V), -((*L))));
    let spill: vec3<f32> = min(energy, ((*indirect) * 1.26f));
    let boundary: vec3<f32> = mix(spill, min(incident, (spill * 1.68f)), vec3(smoothstep(0.018f, 0.23f, nl)));
    diffusion = (((wrap * boundary) * vec3<f32>(1.04f, 0.82f, 0.67f)) + ((incident * smoothKey) * vec3<f32>(0.72f, 0.43f, 0.29f)));
    diffusion = (diffusion + ((spill * ((((through * through) * through) * (*thin)) * (0.2f + (1.73f * rim)))) * vec3<f32>(1.55f, 0.259f, 0.046f)));
    let ground: vec3<f32> = (vec3<f32>(0.149f, 0.124f, 0.103f) * (1f - smoothstep(-0.47f, 0.49f, altitude)));
    let elevation: f32 = dot((*L), up);
    let side: f32 = ((facing - (altitude * elevation)) * clamp((1.69f * elevation), 0f, 1f));
    diffusion = (diffusion + ((*indirect) * (((ground + (vec3<f32>(0.34f, 0.408f, 0.451f) * altitude)) - vec3<f32>(0.031f, 0.037f, 0.043f)) + (vec3<f32>(0.342f, 0.446f, 0.513f) * side))));
    let opening: f32 = smoothstep(-0.1f, 0.54f, horizon);
    let key: f32 = clamp(dot(R, (*L)), 0f, 1f);
    gleam = (key * key);
    gleam = (gleam * gleam);
    gleam = (gleam * gleam);
    let oil: f32 = ((0.178f + (1.37f * (*wet))) * (1f - (0.78f * liquid)));
    let cloud: f32 = ((0.037f + (opening * (0.72f + (0.64f * horizon)))) + (gleam * (0.183f + ((5.06f * gleam) * gleam))));
    reflection = ((((vec3<f32>(0.839f, 0.935f, 1f) * min(1.22f, fill)) * oil) * (0.034f + (0.163f * rim))) * cloud);
    reflection = (reflection + (vec3<f32>(0.119f, 0.089f, 0.061f) * ((((min(1f, fill) * rim) * edge) * (1f - (*wet))) * smoothstep(-0.58f, 0.32f, altitude))));
    let _e414 = diffusion;
    let _e415 = diffuse;
    let _e417 = reflection;
    let _e418 = (*exposed);
    let _e421 = (*lit);
    (*lit) = (_e421 + ((_e414 * _e415) + (_e417 * _e418)));
    let _e423 = (*wet);
    let _e425 = lens;
    if ((_e423 > 0.46f) && (_e425 < 1f)) {
        let shine: f32 = max(dot((*N), zCastDirection((*V) + (*L))), 0f);
        let glint: vec3<f32> = normalize(mix((((*L) * 0.41f) + vec3<f32>(-0.16f, 0.39f, 0.89f)), (((*L) * 0.57f) + vec3<f32>(-0.12f, 0.12f, 1.41f)), vec3(lens)));
        let highlight: f32 = max(0f, dot(R, glint));
        let arc: f32 = ((horizon + (0.043f * sin((19f * R[0u])))) + (0.026f * sin(((31f * R[2u]) + (8f * R[0u])))));
        let strip: f32 = ((smoothstep(0.18f, 0.21f, arc) * (1f - smoothstep(0.35f, 0.61f, arc))) * smoothstep(0.13f, 0.65f, R[2u]));
        let bounce: f32 = max(0f, dot(R, vec3<f32>(-0.572f, -0.213f, 0.792f)));
        let spark: f32 = ((1.86f * pow(highlight, 231f)) + (0.76f * pow(bounce, 174f)));
        let spec: f32 = (((*wet) * (*wet)) * ((0.062f * pow(shine, 24f)) + ((0.18f + (1.37f * liquid)) * pow(shine, 216f))));
        let sky: f32 = ((((*wet) * (*wet)) * smoothstep(0.1f, 0.38f, arc)) * (0.033f + (0.17f * rim)));
        let sheen: vec3<f32> = (vec3<f32>(0.89f, 0.94f, 1f) * (((liquid * (((0.126f * pow(highlight, 48f)) + spark) + (0.144f * strip))) + spec) + sky));
        let water: f32 = (smoothstep(-0.09f, 0.14f, arc) * (1f - smoothstep(0.23f, 0.59f, arc)));
        let _e531 = (*wet);
        let _e533 = fill;
        let _e537 = sheen;
        let _e538 = water;
        let _e541 = R[2u];
        let _e544 = lens;
        let _e548 = (*lit);
        (*lit) = (_e548 + (mix(_e537, ((vec3<f32>(0.009f, 0.013f, 0.017f) * _e538) * smoothstep(0.38f, 0.85f, _e541)), vec3(_e544)) * (smoothstep(0.46f, 0.673f, _e531) * min(1.12f, (_e533 * 1.67f)))));
    }
    return (*lit);
}

fn bodyScattermain_1() {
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
    param = bodyScatterbaseLight_1;
    param_1 = bodyScatterdye_1;
    param_2 = bodyScatterviewN_1;
    param_3 = bodyScatterviewDir_1;
    param_4 = bodyScattercoat_1[0u];
    param_5 = bodyScattersunView_1;
    param_6 = bodyScattercoat_1[1u];
    param_7 = bodyScatterindirectLight_1;
    param_8 = bodyScattercoat_1[2u];
    param_9 = bodyScattergeometricN_1;
    param_10 = bodyScatterkeyLight_1;
    param_11 = bodyScattersunBeam_1;
    let _e170 = bodyScatterscatterSkinvf3vf3vf3vf3f1vf3f1vf3f1vf3vf3vf3_((&param), (&param_1), (&param_2), (&param_3), (&param_4), (&param_5), (&param_6), (&param_7), (&param_8), (&param_9), (&param_10), (&param_11));
    bodyScatterresult = _e170;
    return;
}

struct bodyScatterInput {mbaseLight:vec3f,mdye:vec3f,mviewN:vec3f,mviewDir:vec3f,mcoat:vec3f,mworldY:vec3f,msunView:vec3f,msunBeam:vec3f,mindirectLight:vec3f,mgeometricN:vec3f,mkeyLight:vec3f}
struct bodyScatterOutput {mresult:vec3f}
fn bodyScatter(q:bodyScatterInput)->bodyScatterOutput{
bodyScatterbaseLight_1=q.mbaseLight;
bodyScatterdye_1=q.mdye;
bodyScatterviewN_1=q.mviewN;
bodyScatterviewDir_1=q.mviewDir;
bodyScattercoat_1=q.mcoat;
bodyScatterworldY_1=q.mworldY;
bodyScattersunView_1=q.msunView;
bodyScattersunBeam_1=q.msunBeam;
bodyScatterindirectLight_1=q.mindirectLight;
bodyScattergeometricN_1=q.mgeometricN;
bodyScatterkeyLight_1=q.mkeyLight;
bodyScattermain_1();
var out:bodyScatterOutput;
out.mresult=bodyScatterresult;
return out;
}

fn skinInView(p:vec3f)->vec3f{
 return vec3f(dot(p,camera.right),dot(p,camera.up),-dot(p,camera.forward));
}
fn skinInWorld(p:vec3f)->vec3f{return camera.right*p.x+camera.up*p.y-camera.forward*p.z;}
// An edge can interpolate opposing normals or face directly away from
// the key. Keep a collapsed normal finite and a missing half-vector dark.
fn zCastDirection(v:vec3f)->vec3f{
 return v*inverseSqrt(max(dot(v,v),1.e-20));
}
fn zCastBasis(v:vec3f)->vec3f{
 let d=dot(v,v);
 return select(vec3f(0.,1.,0.),v*inverseSqrt(max(d,1.e-20)),d>1.e-20);
}
// Retain the cold crawler and sickly bloater dyes on hands and necks.
// Only intact skin takes this wash, leaving bruises and cuts saturated.
fn zCastPallor(dye:vec3f)->vec3f{
 let value=dot(dye,vec3f(.34,.53,.13));
 return mix(dye,value*vec3f(.91,1.113,.981),.54);
}
struct WestFinish { color:vec3f, at:vec3f, normal:vec3f, roughness:f32, metalness:f32, emissive:vec3f, coat:vec4f, rimTint:vec3f, day:vec4f }
struct ZCastResponse {irradiance:vec3f,gloss:vec3f}
struct ZCastLight {lit:vec3f,spec:vec3f,key:vec3f,indirect:vec3f,v:vec3f,range2:f32}
// Aftershock's sun, sky, silhouettes, explosions and aerial perspective
// replace the source street's precomputed light grid and camera buffers.
fn zCastAxis()->vec3f{
 if(!zombieNight()){return cityFxSun.xyz;}
 let axis=normalize(mix(obLunar(),obSolar(),obGlow()));
 let trim=rayShift[2];
 if(trim.w<.5){return axis;}
 // Project the fixed sky into the listing hull's local collision frame.
 let up=normalize(vec3f(trim.y,1.,-trim.z));
 let east=normalize(vec3f(1.,-trim.y,0.));
 return east*axis.x+up*axis.y+cross(east,up)*axis.z;
}
fn zCastKey()->vec3f{
 if(zombieNight()){return mix(vec3f(.38,.59,1.)*1.72,vec3f(1.,.49,.235)*4.53,obGlow());}
 return vec3f(4.78,4.22,3.71)*sunlightPower()*(1.-nightfall());
}
fn zCastSky(s:WestFinish,basis:vec3f,ray:vec3f,range2:f32,beam:vec3f,loss:f32)->ZCastResponse{
 let n=s.normal;
 let skin=s.day.x==22.||s.day.x==23.;
 let ocean=select(.32,.085,skin);
 let night=zombieNight();
 var access:f32;
 var irradiance:vec3f;
 var rain=0.;
 if(night){
  let dusk=obGlow();
  access=.27+.42*dusk;
  let overcast=mix(vec3f(.15,.213,.34),vec3f(.29,.246,.28),dusk);
  irradiance=3.14159265*overcast*(1.+.32*n.y);
  rain=(.67+.33*basis.y)*(1.-.55*dusk);
 }else{
  access=1.-nightfall()*.84;
  irradiance=3.141592653589793*(max(daylightIrradiance(n),vec3f(0.))*(.785-.62*nightfall())+vec3f(.173,.138,.126));
 }
 // Follow the figure's outline with the smooth mesh normal. Keep the
 // sampled pores and weave in the reflection, clear of the narrow rim.
 let r=reflect(-ray,n);
 let rim=1.-clamp(dot(basis,ray),0.,1.);
 let cool=vec3f(.198,.259,.36)*access;
 let amber=vec3f(.852,.813,.757)*access*(1.-.76*loss)*(1.-.57*ocean);
 let toward=max(0.,dot(n,beam));
 irradiance+=3.141592653589793*(.28*cool+amber*(.88*toward));
 irradiance*=1.-.235*loss;
 let facing=max(0.,dot(r,beam));
 var reflection=facing*facing;reflection*=reflection;
 let ceiling=smoothstep(-.33,.57,r.y);
 let rough=s.roughness;
 let grazing=rim*rim;
 let edge=grazing*grazing;
 let fresnel=.024+.119*edge;
 let broad=reflection*(.84+(.85-rough)*(.52+1.62*reflection));
 let nap=rough*rough*(.32+.68*rim)*toward;
 let environment=cool*(.31+1.53*ceiling)+amber*(broad*(1.18+1.09*reflection)+nap*select(1.61,.45,skin));
 let blend=select(1.,.46+.54*smoothstep(7.84,29.16,range2),skin);
 // Only the wet edge picks up the strain colour. The same fourth-power
 // falloff as Fresnel keeps it off broad planes and out of the sockets.
 var sheen=environment*(blend*fresnel);
 if(night){
  let wet=select(vec3f(.069,.112,.164),vec3f(.052,.064,.074)+.13*s.rimTint,any(s.rimTint>vec3f(0.)));
  sheen+=wet*(rain*edge*(1.24-.48*rough));
 }
 return ZCastResponse(irradiance,sheen);
}
fn zCastLight(s:WestFinish,basis:vec3f,beam:vec3f,sunKey:vec3f)->ZCastLight{
 let delta=camera.at-s.at;
 let range2=dot(delta,delta);
 let v=delta*inverseSqrt(max(range2,1.e-20));
 // Each material normalizes its own relief before the lighting step.
 let n=s.normal;
 let nl=clamp(dot(n,beam),0.,1.);
 let lambert=s.color*.3183098862;
 let exposure=sunlit(s.at,basis);
 let skyLight=zCastSky(s,basis,v,range2,beam,1.-exposure);
 let indirect=lambert*skyLight.irradiance;
 let direct=sunKey*nl*exposure;
 let key=(direct+3.14159265*firelight(s.at,n)+obShotLight(s.at,n))*lambert;
 var spec=vec3f(0.);
 if(nl>0.&&direct.x>0.){
  // The non-perturbed normal derivative is already in pigment roughness.
  let rough=clamp(s.roughness,.045,1.);
  let h=zCastDirection(beam+v);
  let nv=clamp(dot(n,v),0.,1.);
  let nh=clamp(dot(n,h),0.,1.);
  let vh=clamp(dot(v,h),0.,1.);
  let alpha=rough*rough;
  let a2=alpha*alpha;
  let visibility=.5/max(1.e-6,nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl));
  let d=nh*nh*(a2-1.)+1.;
  let density=.3183098862*a2/(d*d);
  let fresnel=mix(vec3f(.04),vec3f(1.),exp2((-5.55473*vh-6.98316)*vh));
  spec=direct*fresnel*visibility*density;
 }
 return ZCastLight(key+spec+indirect+skyLight.gloss,spec,key,indirect,v,range2);
}
fn castFabric(litColor:vec3f,s:WestFinish,v:vec3f)->vec3f{
 let n=s.normal;
 let edge=1.-clamp(dot(n,v),0.,1.);
 // Outbreak shirts.js nap, on dry raised fibres only.
 var out=litColor+(.004+.089*sqrt(max(s.color,vec3f(0.))))*(edge*edge*s.day.z);
 let film=s.day.y;
 if(dot(s.at-camera.at,camera.forward)<3.15&&film>.08){
  let r=reflect(-v,n);
  let viewR=vec3f(dot(r,camera.right),dot(r,camera.up),-dot(r,camera.forward));
  let sky=smoothstep(.11,.38,viewR.y+.072*sin(19.*viewR.x));
  let glint=pow(max(0.,dot(viewR,vec3f(-.31,.45,.837))),131.);
  out+=vec3f(.84,.91,1.)*film*film*(.014*sky+.093*glint);
 }
 return out;
}
fn zCastCloth(s:WestFinish,basis:vec3f)->vec4f{
 let light=zCastLight(s,basis,zCastAxis(),zCastKey());
 return vec4f(aerial(castFabric(light.lit,s,light.v),s.at),1.);
}

fn keep(c:VertexOutput)->bool{return c.frontFacing;}
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.mvMapUv.x,1.-c.mvMapUv.y);
 let texel=textureSample(castKnit,repeatSampler,uv).rgb;
 let mask=textureSample(castKnitMask,repeatSampler,uv).r;
 let basis=zCastBasis(c.coatNormal);
 let surf=skinInView(basis);
 let q=bodyPigmentInput(c.mvMapUv,c.mvColor,c.mdermis,c.mdryness,vec4f(texel,mask),surf,skinInView(camera.at-c.at));
 let p=bodyPigment(q);
 let n=skinInWorld(p.mreliefResult.xyz);
 let intact=smoothstep(.34,.673,mask);
 let flesh=mix(p.mpigment.rgb,zCastPallor(p.mpigment.rgb),intact);
 let material=WestFinish(flesh,c.at,n,p.mpigment.w,0.,vec3f(0.),vec4f(surf,0.),vec3f(0.),vec4f(22.,p.mreliefResult.w,p.mextra));
 let beam=zCastAxis();
 let sunKey=zCastKey();
 let light=zCastLight(material,basis,beam,sunKey);
 var result=light.lit;
 if(light.range2<16.){
  let args=bodyScatterInput(result,material.color,p.mreliefResult.xyz,skinInView(light.v),material.day.yzw,skinInView(vec3f(0.,1.,0.)),
   skinInView(beam),sunKey,light.indirect,material.coat.rgb,light.key);
  result=mix(bodyScatter(args).mresult,result,smoothstep(9.,16.,light.range2));
 }
 return vec4f(aerial(result,c.at),1.);
}
`;
