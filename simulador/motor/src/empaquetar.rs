// Junta los datos que necesita Team Trials. Adaptado de pant4321/uma-legacy (Apache 2.0), pack_tt_data.rs.
use std::collections::{HashMap, HashSet};
use std::io::Write;
use std::path::PathBuf;

use flate2::Compression;
use flate2::write::GzEncoder;
use motor::paquete::Paquete;
use uma_race_sim::data::{DataEra, GameData, course};

fn main() {
    let mut args = std::env::args().skip(1);
    let data_dir = PathBuf::from(args.next().expect("carpeta data del simulador"));
    let out = PathBuf::from(args.next().expect("archivo de salida"));
    let data = GameData::load(&data_dir, DataEra::current()).expect("no se pudieron leer los datos");

    let mut course_event_params = HashMap::new();
    let mut course_paths = HashMap::new();
    let mut seen = HashSet::new();
    for (&cid, cs) in &data.master.race_course_set {
        if motor::pista(cs.ground, cs.distance).is_none() {
            continue;
        }
        let key = cid.to_string();
        let Some(ep) = data.course_event_params.get(&key) else { continue };
        let lane = course::lane_path_name(cs.race_track_id, cs.distance, cs.ground, cs.inout, 0);
        let Some(cp) = data.course_paths.get(&lane) else { continue };
        course_event_params.insert(key, (*ep).clone());
        if seen.insert(lane.clone()) {
            course_paths.insert(lane, (*cp).clone());
        }
        let round = course::round_lane_path_name(cs.race_track_id, cs.ground, 0);
        if seen.insert(round.clone()) {
            if let Some(cp) = data.course_paths.get(&round) {
                course_paths.insert(round, (*cp).clone());
            }
        }
    }

    let paquete = Paquete { param: data.param, master: data.master, skills: data.skills, course_event_params, course_paths };
    let raw = bincode::serialize(&paquete).expect("serializar");
    let mut enc = GzEncoder::new(Vec::new(), Compression::best());
    enc.write_all(&raw).expect("comprimir");
    let gz = enc.finish().expect("comprimir");
    std::fs::write(&out, &gz).expect("escribir");
    println!("datos: {} pistas, {} habilidades, {:.1} MB", paquete.course_event_params.len(), paquete.skills.len(), gz.len() as f64 / 1048576.0);
}
