// Datos del juego en un solo archivo comprimido, para que el navegador no necesite SQLite.
// Adaptado de pant4321/uma-legacy (Apache 2.0), rust/uma-tt-sim-wasm/src/packed.rs.
use std::collections::HashMap;
use std::io::Read;

use flate2::read::GzDecoder;
use serde::{Deserialize, Serialize};
use uma_race_sim::data::{CourseEvents, CourseLaneAnim, GameData, Master, ParamDefine, SkillData};

#[derive(Serialize, Deserialize)]
pub struct Paquete {
    pub param: ParamDefine,
    pub master: Master,
    pub skills: HashMap<i32, SkillData>,
    pub course_event_params: HashMap<String, CourseEvents>,
    pub course_paths: HashMap<String, CourseLaneAnim>,
}

pub fn abrir(bytes: &[u8]) -> Result<GameData, String> {
    let mut raw = Vec::new();
    GzDecoder::new(bytes).read_to_end(&mut raw).map_err(|e| format!("gzip: {e}"))?;
    let p: Paquete = bincode::deserialize(&raw).map_err(|e| format!("bincode: {e}"))?;
    Ok(GameData::from_packed_parts(p.param, p.master, p.skills, p.course_event_params, p.course_paths))
}
