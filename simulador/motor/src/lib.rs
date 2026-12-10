//! Capa propia sobre el motor de carreras de kachi-dev/uma-race-simulator (MIT): corre varias veces una build, sola
//! o con sus companeras, contra el mismo grupo de rivales, y cuenta cuantas veces se activa cada habilidad y en que
//! puesto llega cada una. No calcula el puntaje.
//! Los rivales de relleno siguen los de pant4321/uma-legacy (Apache 2.0); son inventados, no datos del juego.
pub mod paquete;

use std::cell::RefCell;
use std::collections::{BTreeMap, HashSet};

use serde::{Deserialize, Serialize};
use uma_race_sim::api::{HorseInput, RaceInput, SkillInput, event_kind};
use uma_race_sim::data::{GameData, course};
use uma_race_sim::sim::simulate;
use wasm_bindgen::prelude::*;

/// Pista de Team Trials que corresponde a una superficie (1 cesped, 2 tierra) y distancia.
pub fn pista(ground: i32, distance: i32) -> Option<&'static str> {
    match (ground, distance) {
        (2, 1600..=1800) => Some("dirt"),
        (1, 1000..=1400) => Some("sprint"),
        (1, 1500..=1800) => Some("mile"),
        (1, 2000..=2400) => Some("medium"),
        (1, 2500..=3600) => Some("long"),
        _ => None,
    }
}

#[derive(Deserialize)]
struct Build {
    chara: i32,
    card: i32,
    /// speed, stamina, power, guts, wit
    stats: [i32; 5],
    /// 1 Front, 2 Pace, 3 Late, 4 End
    style: i32,
    /// 1 = G ... 8 = S: turf, dirt, sprint, mile, medium, long, front, pace, late, end
    apt: [i32; 10],
    rarity: i32,
    skills: Vec<(i32, i32)>,
}

#[derive(Deserialize)]
struct Request {
    track: String,
    build: Build,
    /// hasta dos companeras de tu equipo; los puestos que falten se completan con inventadas
    #[serde(default)]
    mates: Vec<Build>,
    /// primera carrera y cuantas; la carrera n es igual para cualquier build
    from: usize,
    count: usize,
    /// fuerza de los rivales: 1.0 normal
    strength: f64,
}

#[derive(Serialize, Default)]
struct Runner {
    /// habilidad -> carreras en las que se activo al menos una vez
    hits: BTreeMap<i32, usize>,
    /// carreras en las que llego 1.a, 2.a, ... 12.a
    places: [usize; 12],
}

#[derive(Serialize)]
struct Response {
    races: usize,
    /// la build y despues sus companeras, en el orden pedido
    runners: Vec<Runner>,
    /// habilidades que el motor no conoce
    unknown: Vec<i32>,
}

fn skill_list(ids: &[i32], level: i32, data: &GameData) -> Vec<SkillInput> {
    ids.iter().filter(|id| data.skills.contains_key(id)).map(|&skill_id| SkillInput { skill_id, level }).collect()
}

fn tested(b: &Build, data: &GameData) -> HorseInput {
    let a = b.apt;
    HorseInput {
        chara_id: b.chara,
        card_id: b.card,
        speed: b.stats[0],
        stamina: b.stats[1],
        pow: b.stats[2],
        guts: b.stats[3],
        wiz: b.stats[4],
        running_style: b.style.clamp(1, 4),
        motivation: 4,
        proper_distance: [a[2], a[3], a[4], a[5]],
        proper_running_style: [a[6], a[7], a[8], a[9]],
        proper_ground: [a[0], a[1]],
        skills: b.skills.iter().filter(|s| data.skills.contains_key(&s.0)).map(|&(skill_id, level)| SkillInput { skill_id, level }).collect(),
        team_id: 1,
        viewer_id: 1,
        rarity: b.rarity,
        talent_level: 5,
        ..Default::default()
    }
}

/// Companero o rival: estadisticas segun la pista y la fuerza pedida.
fn runner(i: i32, style: i32, team: i32, track: &str, strength: f64, data: &GameData) -> HorseInput {
    let (spd, sta, pow, guts, wit) = match track {
        "sprint" => (1430.0, 530.0, 1100.0, 610.0, 960.0),
        "mile" => (1410.0, 650.0, 1085.0, 610.0, 960.0),
        "dirt" => (1380.0, 650.0, 1065.0, 600.0, 950.0),
        "long" => (1220.0, 1040.0, 950.0, 670.0, 930.0),
        _ => (1330.0, 850.0, 1040.0, 630.0, 970.0),
    };
    let x = |v: f64| (v * 1.075 * strength).round() as i32;
    let mut ids = vec![100011, 200331, 200461, 200492, 200511, 201611, 201591, 200501];
    ids.extend_from_slice(match style {
        1 => &[201242, 201252, 200531],
        2 => &[201312, 201322, 200581],
        3 => &[201392, 201382, 200601],
        _ => &[201452, 201462, 200642],
    });
    if matches!(track, "medium" | "long") {
        ids.push(200351);
    }
    HorseInput {
        chara_id: 9000 + i,
        card_id: 100101,
        speed: x(spd),
        stamina: x(sta),
        pow: x(pow),
        guts: x(guts),
        wiz: x(wit),
        running_style: style,
        motivation: 3,
        proper_distance: [7; 4],
        proper_running_style: [7; 4],
        proper_ground: [7; 2],
        skills: skill_list(&ids, 2, data),
        team_id: team,
        viewer_id: team as i64,
        rarity: 4,
        talent_level: 5,
        ..Default::default()
    }
}

fn mob(i: i32, style: i32, data: &GameData) -> HorseInput {
    HorseInput {
        chara_id: 8000 + i,
        speed: 780,
        stamina: 720,
        pow: 740,
        guts: 550,
        wiz: 620,
        running_style: style,
        motivation: 3,
        proper_distance: [7; 4],
        proper_running_style: [7; 4],
        proper_ground: [7; 2],
        skills: skill_list(&[200332], 1, data),
        npc_type: 1,
        mob_id: 100 + i,
        ..Default::default()
    }
}

fn run(req: &Request, data: &GameData) -> Result<Response, String> {
    let mut courses: Vec<i32> = data.master.race_course_set.iter()
        .filter(|(id, c)| pista(c.ground, c.distance) == Some(req.track.as_str())
            && data.course_event_params.get(&id.to_string()).is_some()
            && data.course_paths.get(&course::lane_path_name(c.race_track_id, c.distance, c.ground, c.inout, 0)).is_some())
        .map(|(&id, _)| id)
        .collect();
    courses.sort();
    if courses.is_empty() {
        return Err(format!("no hay pistas para {}", req.track));
    }

    // estilos de los tres rivales, rotando entre composiciones corrientes
    const COMPS: [[i32; 3]; 10] = [[1, 2, 3], [1, 2, 4], [1, 2, 3], [1, 3, 4], [2, 3, 4], [1, 2, 4], [1, 1, 2], [1, 2, 3], [2, 3, 4], [2, 2, 3]];

    let builds: Vec<&Build> = std::iter::once(&req.build).chain(req.mates.iter().take(2)).collect();
    let team: Vec<HorseInput> = builds.iter().map(|b| tested(b, data)).collect();
    let unknown = builds.iter().flat_map(|b| b.skills.iter().map(|s| s.0)).filter(|id| !data.skills.contains_key(id)).collect();
    let mut runners: Vec<Runner> = team.iter().map(|_| Runner::default()).collect();
    for r in req.from..req.from + req.count {
        let comp = COMPS[r % 10];
        // 12 corredoras: tu equipo (completado con inventadas), 3 rivales y 6 de relleno
        let mut horses = team.clone();
        horses.extend([1, 3].iter().enumerate().skip(team.len() - 1).map(|(i, &s)| runner(i as i32, s, 1, &req.track, req.strength, data)));
        horses.extend((0..3).map(|i| runner(2 + i as i32, comp[i], 2, &req.track, req.strength, data)));
        horses.extend([1, 2, 2, 3, 3, 4].iter().enumerate().map(|(i, &s)| mob(i as i32, s, data)));
        horses.rotate_right(r % 12); // los cajones rotan: la corredora k sale por el (k + r) % 12
        let input = RaceInput {
            random_seed: 20000 + r as i32 * 131,
            course_set_id: courses[(r * 7) % courses.len()],
            ground_condition: if r % 10 == 0 { 2 } else { 1 },
            weather: 1,
            season: (r % 4) as i32 + 1,
            time: 2,
            race_type: 14,
            horses,
            race_instance_id: 0,
        };
        let out = simulate(&input, data);
        let first = out.results.iter().map(|x| x.finish_order).min().unwrap_or(0);
        for (k, me) in runners.iter_mut().enumerate() {
            let gate = (k + r) % 12;
            let seen: HashSet<i32> = out.events.iter()
                .filter(|e| e.kind == event_kind::SKILL && e.params[0] == gate as i32)
                .map(|e| e.params[1])
                .collect();
            for id in seen {
                *me.hits.entry(id).or_insert(0) += 1;
            }
            if let Some(result) = out.results.get(gate) {
                me.places[(result.finish_order - first).clamp(0, 11) as usize] += 1;
            }
        }
    }
    Ok(Response { races: req.count, runners, unknown })
}

thread_local! {
    static DATA: RefCell<Option<GameData>> = const { RefCell::new(None) };
}

#[wasm_bindgen]
pub fn iniciar(datos: &[u8]) -> Result<(), JsValue> {
    let data = paquete::abrir(datos).map_err(|e| JsValue::from_str(&e))?;
    DATA.with(|d| *d.borrow_mut() = Some(data));
    Ok(())
}

#[wasm_bindgen]
pub fn simular(request: &str) -> Result<String, JsValue> {
    let req: Request = serde_json::from_str(request).map_err(|e| JsValue::from_str(&e.to_string()))?;
    DATA.with(|d| {
        let data = d.borrow();
        let data = data.as_ref().ok_or_else(|| JsValue::from_str("faltan los datos"))?;
        let res = run(&req, data).map_err(|e| JsValue::from_str(&e))?;
        serde_json::to_string(&res).map_err(|e| JsValue::from_str(&e.to_string()))
    })
}
