#!/usr/bin/env python3
"""Genera data.js (y cm.json) para el team builder, pidiendo lo menos posible a cada sitio.

Fuentes (solo lectura, sin cuenta ni API key):
  - GameTora : umas, cartas, habilidades, evoluciones, escenarios, estrenos previstos, afinidad,
               pistas de los Champions Meeting
  - uma.moe  : factores (que se puede heredar), nombres de variantes, que evoluciones existen ya
               en el juego Global y que carreras son G1

Como se porta con los sitios:
  - Primero mira los indices (manifiestos). Si nada cambio, no descarga nada mas: 2 peticiones.
  - Respeta robots.txt, se identifica, espera entre peticiones y para si el sitio lo rechaza.

Uso:  python actualizar_datos.py          (lo normal)
      python actualizar_datos.py --forzar (vuelve a bajar todo)
"""
import datetime as dt
import gzip
import json
import re
import sys
import time
import urllib.error
import urllib.request
import urllib.robotparser
from pathlib import Path
from urllib.parse import urlsplit

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / "data.js"
GRUPOS = AQUI / "uma_moe_grupos.json"   # grupos de habilidades recomendadas, editables a mano
GT = "https://gametora.com/data"
UM = "https://uma.moe"
AGENTE = "uma-team-builder/1.0"
PAUSA = 2.0                      # segundos minimos entre peticiones al mismo sitio
FORMATO = 10                     # subir si cambia la forma de data.js

CM_JSON = AQUI / "cm.json"

ARCHIVOS_GT = ("skills", "character-cards", "support-cards", "scenarios", "evolutions",
               "events/champions-meeting", "en/events/champions-meeting", "en/foresight/timeline",
               "en/foresight/predicted_releases", "static/skill_conditions", "dict/te_names_by_id_en",
               "en/db-files/succession_relation", "en/db-files/succession_relation_member", "races")

_robots, _ultima = {}, {}


class Rechazado(Exception):
    """El sitio no quiere que lo pidamos: no insistir."""


def permitido(url):
    partes = urlsplit(url)
    base = f"{partes.scheme}://{partes.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            rp.parse(_pedir(base + "/robots.txt").decode("utf-8", "replace").splitlines())
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise Rechazado(f"no se pudo leer robots.txt de {partes.netloc} ({e.code})")
            rp.parse([])
        _robots[base] = rp
    return _robots[base].can_fetch(AGENTE, url)


def _pedir(url):
    sitio = urlsplit(url).netloc
    espera = PAUSA - (time.monotonic() - _ultima.get(sitio, -PAUSA))
    if espera > 0:
        time.sleep(espera)
    req = urllib.request.Request(url, headers={"User-Agent": AGENTE, "Accept-Encoding": "gzip"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            b = r.read()
    finally:
        _ultima[sitio] = time.monotonic()
    return gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b


def bajar(url):
    if not permitido(url):
        raise Rechazado(f"robots.txt no permite {url}")
    for intento in range(2):
        try:
            return _pedir(url)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 429):
                raise Rechazado(f"{urlsplit(url).netloc} rechazo la peticion ({e.code})")
            if e.code < 500 or intento:
                raise
        except urllib.error.URLError:
            if intento:
                raise
        time.sleep(10)


def bajar_json(url):
    return json.loads(bajar(url))


def leer_anterior():
    try:
        texto = SALIDA.read_text(encoding="utf-8")
        return json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    except (OSError, ValueError):
        return None


def leer_grupos():
    """None si no hay archivo; si esta roto se detiene, para no borrar los grupos sin avisar."""
    if not GRUPOS.exists():
        return None
    try:
        grupos = json.loads(GRUPOS.read_text(encoding="utf-8-sig"))
        assert isinstance(grupos.get("generica"), list)
    except (ValueError, AssertionError, AttributeError):
        sys.exit(f"{GRUPOS.name} no tiene el formato esperado; no se cambia data.js")
    return {k: grupos[k] for k in ("generica", "estilo", "distancia", "dirt", "combo", "nombres") if k in grupos}


# ---------------------------------------------------------------- datos del juego

def nombre_skill(s):
    return s.get("name_en") or s.get("enname") or s.get("jpname") or str(s["id"])


def condiciones(grupos):
    return [[g.get("precondition", ""), g.get("condition", ""),
             [[e["type"], e.get("value")] for e in g.get("effects", [])], g.get("base_time")]
            for g in grupos or []]


def efectos(grupos):
    return sorted({e["type"] for g in grupos or [] for e in g.get("effects", [])})


# Skills de los escenarios rehechos: GameTora no las marca. Dato de jugador de Global.
ESCENARIO_EXTRA = {
    1: range(210091, 210142, 10),                                   # URA: Racing Spirit
    2: [210000 + n * 10 + v for n in range(1, 6) for v in (1, 2)],  # Unity Cup: Ignited / Burning Spirit
}
ABREVIA = {"speed": "spd", "stamina": "sta", "power": "pwr", "guts": "guts", "wit": "wit"}


def clave_chispa(nombre):
    """(nombre comparable, es la version '+')"""
    n = re.sub(r"\s+", " ", (nombre or "").strip().lower())
    mas = n.endswith(" +")
    n = n[:-2] if mas else n
    m = re.match(r"ignited spirit:? (\w+)$", n)
    if m:
        n = f"ignited spirit {ABREVIA.get(m.group(1), m.group(1))}"
    return n, mas


def asignar_chispas(skills, factores):
    """La chispa blanca de cada skill se busca por nombre: en las de escenario el numero de la
    chispa NO coincide con el de la skill."""
    por_nombre = {}
    for k in sorted((k for k, f in factores.items() if f["t"] == 3), key=int):
        nombre, mas = clave_chispa(factores[k]["n"])
        por_nombre.setdefault(nombre, ([], []))[1 if mas else 0].append(k)

    propias = {}
    en_global = {clave_chispa(s["n"])[0] for s in skills.values() if s["gl"] and "orig" not in s}
    for sid, s in skills.items():
        if s["r"] == 1 and "orig" not in s and not s.get("neg"):
            bases, mas = por_nombre.get(clave_chispa(s["n"])[0], ([], []))
            numero = str(sid // 10 * 10)
            # una version futura con el nombre de otra de Global no se lleva su chispa
            repetida = not s["gl"] and numero not in bases and clave_chispa(s["n"])[0] in en_global
            if bases and not repetida:
                propias[sid] = (numero if numero in bases else bases[0], mas)
    # la chispa de un ○ tambien sirve a las otras versiones blancas de su grupo (◎)
    for sid, s in skills.items():
        if s["r"] == 1 and "orig" not in s and not s.get("neg") and sid not in propias:
            hermana = next((v for v in s["ver"] if v in propias), None)
            if hermana:
                propias[sid] = propias[hermana]
    for sid, (base, mas) in propias.items():
        skills[sid]["factor"] = base
        if mas:
            skills[sid]["plus"] = mas

    usadas = {x for base, mas in propias.values() for x in [base, *mas]}
    return sorted(f["n"] for k, f in factores.items() if f["t"] == 3 and k not in usadas)


def construir_skills(crudas):
    skills = {}
    for s in crudas:
        loc = (s.get("loc") or {}).get("en") or {}
        v = {**s, **{k: loc[k] for k in ("condition_groups", "cost", "type") if k in loc}}
        base = {
            "n": nombre_skill(s),
            "r": s.get("rarity", 1),
            "cost": v.get("cost"),
            "icon": s.get("iconid"),
            "desc": s.get("desc_en") or s.get("endesc") or "",
            "cond": condiciones(v.get("condition_groups")),
            "fx": efectos(v.get("condition_groups")),
            "ver": s.get("versions") or [],
            "gl": "en" not in (s.get("unreleased") or []),
        }
        escenarios = set(s.get("sce_e") or [])
        escenarios.update(e for e, ids in ESCENARIO_EXTRA.items() if s["id"] in ids)
        if escenarios:
            base["sce"] = sorted(escenarios)
        # negativas (icono morado, terminado en 4): no todas llevan "×" en el nombre
        if "×" in base["n"] or str(s.get("iconid") or "").endswith("4"):
            base["neg"] = True
        if s.get("pre_evo"):
            base["pre"] = s["pre_evo"]["old"]
        if "dbf" in (v.get("type") or []):
            base["deb"] = True        # sus efectos negativos son sobre las rivales
        skills[s["id"]] = base

        # la version heredada de una unica; Global puede traer solo los campos que cambian
        gen = {**(s.get("gene_version") or {}), **(loc.get("gene_version") or {})}
        if gen.get("id"):
            skills[gen["id"]] = {
                **base,
                "r": 1,
                "cost": gen.get("cost", 200),
                "cond": condiciones(gen.get("condition_groups")),
                "fx": efectos(gen.get("condition_groups")),
                "desc": gen.get("desc_en") or base["desc"],
                "icon": gen.get("iconid", base["icon"]),
                "ver": [],
                "orig": s["id"],
            }
    return skills


def construir_evoluciones(crudas, en_global):
    """Solo las que ya estan en el archivo del juego Global: {carta: [[dorada, evolucion, condiciones]]}"""
    return {c["card_id"]: [[e["old"], e["new"], e["conditions"]] for e in c["evolutions"] if e["new"] in en_global]
            for c in crudas if "card_id" in c}   # las demas son de escenarios que Global no tiene


def construir_umas(crudas, nombres_um, evoluciones, previstos):
    umas = []
    for c in crudas:
        cid, card = c["char_id"], c["card_id"]
        skin = (nombres_um.get(str(cid), {}).get("skins") or {}).get(f"{card % 100:02d}")
        umas.append({
            "id": card,
            "cid": cid,
            "name": c.get("name_en") or c.get("name_jp"),
            "var": "" if skin in (None, "Original") else skin,
            "title": c.get("title_en_gl") or c.get("title") or "",
            "rar": c.get("rarity"),
            "apt": "".join(c.get("aptitude") or []),
            "uniq": c.get("skills_unique") or [],
            "innate": c.get("skills_innate") or [],
            "awake": (c.get("skills_awakening_en") or c.get("skills_awakening") or [])[:4],
            "event": c.get("skills_event") or [],
            "rel": c.get("release_en"),
            "pred": (previstos.get(str(card)) or {}).get("release_date"),
            "bonus": c.get("stat_bonus") or [],
            "evo": evoluciones.get(card, []),
        })
    return sorted(umas, key=lambda u: (u["name"], u["id"]))


def construir_cartas(crudas, previstas):
    tipos = {"intelligence": "wit"}
    cartas = []
    for c in crudas:
        cartas.append({
            "id": c["support_id"],
            "cid": c["char_id"],
            "name": c.get("char_name"),
            "title": (c.get("title_en") or "").strip("[]"),
            "rar": c.get("rarity"),
            "type": tipos.get(c.get("type"), c.get("type")),
            "hints": (c.get("hints") or {}).get("hint_skills") or [],
            "events": c.get("event_skills_en") or c.get("event_skills") or [],
            "rel": c.get("release_en"),
            "jp": c.get("release"),
            "pred": (previstas.get(str(c["support_id"])) or {}).get("release_date"),
        })
    return sorted(cartas, key=lambda x: (-x["rar"], x["name"] or "", x["id"]))


def construir_escenarios(crudos, previstos):
    """Escenarios ordenados por su fecha en Global (confirmada o estimada)."""
    lista = []
    for s in crudos:
        if s.get("start_en"):
            fecha, estimada = dt.datetime.fromtimestamp(s["start_en"], dt.timezone.utc).date().isoformat(), False
        else:
            fecha, estimada = (previstos.get(str(s["id"])) or {}).get("release_date"), True
        if fecha:
            lista.append({"id": s["id"], "name": s.get("name_en") or s["url_name"], "date": fecha, "est": estimada})
    return sorted(lista, key=lambda s: s["date"])


def glosario(skills, crudo):
    """Explicacion de las variables que aparecen en las condiciones."""
    usadas = {v for s in skills.values() for g in s["cond"] for v in re.findall(r"([a-z_0-9]+)[=<>!]", g[0] + "&" + g[1])}
    return {c["name"]: c["desc"] for c in crudo if c["name"] in usadas}


def eventos_de_evolucion(umas, nombres):
    ids = {n for u in umas for _, _, grupos in u["evo"] for g in grupos for cond in g
           for n in cond[1:] if isinstance(n, int) and n >= 500000000}
    return {str(i): nombres[str(i)] for i in ids if str(i) in nombres}


def construir_relaciones(tipos, miembros):
    por_tipo = {}
    for m in miembros:
        por_tipo.setdefault(m["relation_type"], []).append(m["chara_id"])
    return [[t["relation_point"], por_tipo.get(t["relation_type"], [])] for t in tipos]


def datos_del_juego(anterior, forzar):
    """Devuelve (datos, versiones). Reutiliza los anteriores si los indices no cambiaron."""
    manifiesto = bajar_json(f"{GT}/manifests/umamusume.json")
    um = bajar_json(f"{UM}/resources/en/manifest.json")
    versiones = {"formato": FORMATO, "umamoe": um["version"],
                 "gametora": {k: manifiesto[k] for k in ARCHIVOS_GT}}

    if anterior and not forzar and anterior.get("meta", {}).get("sources") == versiones:
        print("  sin cambios en GameTora ni uma.moe")
        datos = {k: anterior[k] for k in ("umas", "cards", "factors", "scenarios", "relations",
                                          "glossary", "events", "g1", "races", "cm")}
        datos["skills"] = {int(k): v for k, v in anterior["skills"].items()}
        return datos, versiones

    def gt(clave_):
        return bajar_json(f"{GT}/umamusume/{clave_}.{manifiesto[clave_]}.json")

    rutas = {a["name"]: a["path"] for a in um["artifacts"]}
    factores = {f["id"]: {"n": f["text"], "t": f["type"]} for f in bajar_json(UM + rutas["factors.json"])}
    nombres_um = bajar_json(UM + rutas["character_names.json"])
    en_global = {s["skill_id"] for s in bajar_json(UM + rutas["simulator_skills.json"])["skills"]}
    previstos = gt("en/foresight/predicted_releases")
    carreras = bajar_json(UM + rutas["race_to_saddle_mapping.json"])["races"]
    # victorias G1 sueltas: sirven para contar las que un padre comparte con sus abuelos
    g1 = sorted({w["saddle_id"] for c in carreras for w in c["win_saddles"] if w["win_saddle_type"] == 3})
    skills = construir_skills(gt("skills"))
    sueltas = asignar_chispas(skills, factores)
    if sueltas:
        print(f"  chispas blancas sin habilidad: {len(sueltas)} {sueltas[:8]}")
    futuros = gt("en/foresight/timeline").get("future_cm", [])
    umas = construir_umas(gt("character-cards"), nombres_um,
                          construir_evoluciones(gt("evolutions"), en_global), previstos.get("char_cards", {}))
    datos = {
        "umas": umas,
        "cards": construir_cartas(gt("support-cards"), previstos.get("support_cards", {})),
        "skills": skills,
        "factors": factores,
        "scenarios": construir_escenarios(gt("scenarios"), previstos.get("scenarios", {})),
        "glossary": glosario(skills, gt("static/skill_conditions")),
        "events": eventos_de_evolucion(umas, gt("dict/te_names_by_id_en")),
        "g1": g1,
        "races": construir_carreras(carreras, gt("races")),
        "cm": construir_cm(gt("events/champions-meeting"), gt("en/events/champions-meeting"), futuros, skills),
        "relations": construir_relaciones(gt("en/db-files/succession_relation"),
                                          gt("en/db-files/succession_relation_member")),
    }
    if len(datos["umas"]) < 100 or len(datos["cards"]) < 200 or len(datos["skills"]) < 500:
        sys.exit("Los datos llegaron incompletos; no se reemplaza data.js")
    return datos, versiones


def construir_carreras(carreras, fichas):
    """Las G1 de Global con su superficie y distancia: para saber cuales puede correr una uma."""
    por_id = {f["id"]: f for f in fichas}
    out = {}
    for c in carreras:
        if not any(w["win_saddle_type"] == 3 for w in c["win_saddles"]):
            continue
        f = por_id.get(c["race_instance_id"]) or next((x for x in fichas if x.get("race_id") == c["race_id"]), None)
        if not f:
            continue
        metros = f["distance"]
        distancia = "sprint" if metros <= 1400 else "mile" if metros <= 1800 else "medium" if metros <= 2400 else "long"
        carrera = out.setdefault(c["name"], {"n": c["name"], "s": "dirt" if f["terrain"] == 2 else "turf", "d": distancia, "w": []})
        # una carrera puede dar varios titulos (cambia de sede): todos cuentan como la misma
        carrera["w"] = sorted(set(carrera["w"]) | {w["saddle_id"] for w in c["win_saddles"] if w["win_saddle_type"] == 3})
    return list(out.values())


# ---------------------------------------------------------------- Champions Meeting

PISTAS = {10001: "Sapporo", 10002: "Hakodate", 10003: "Niigata", 10004: "Fukushima", 10005: "Nakayama",
          10006: "Tokyo", 10007: "Chukyo", 10008: "Kyoto", 10009: "Hanshin", 10010: "Kokura", 10101: "Ooi"}
ESTACIONES = {1: "Spring", 2: "Summer", 3: "Autumn", 4: "Winter"}
CLIMAS = {1: "Sunny", 2: "Cloudy", 3: "Rainy", 4: "Snowy"}
ESTADOS = {1: "Firm", 2: "Good", 3: "Soft", 4: "Heavy"}
TERMINO = re.compile(r"^([a-z_0-9]+)(==|!=|>=|<=|>|<)(-?\d+)$")
OPERADORES = {"==": lambda a, b: a == b, "!=": lambda a, b: a != b, ">=": lambda a, b: a >= b,
              "<=": lambda a, b: a <= b, ">": lambda a, b: a > b, "<": lambda a, b: a < b}
DE_PISTA = re.compile(r"(^|&)(track_id|season|weather|ground_condition|rotation|course_distance|is_basis_distance)[=<>!]")
DE_DISTANCIA = re.compile(r"(^|&)(distance_type|ground_type)==")


def pide(pre, con, patron):
    return all(patron.search("&" + (pre or "") + "&" + alt) for alt in (con or "").split("@"))


def cumple(expr, ctx):
    """Misma regla que la web: lo que no depende de la pista se da por cumplido."""
    if not expr:
        return True
    for alternativa in expr.split("@"):
        ok = True
        for termino in alternativa.split("&"):
            m = TERMINO.match(termino)
            if m and m.group(1) in ctx and not OPERADORES[m.group(2)](ctx[m.group(1)], int(m.group(3))):
                ok = False
                break
        if ok:
            return True
    return False


def tipo_distancia(metros):
    return 1 if metros <= 1400 else 2 if metros <= 1800 else 3 if metros <= 2400 else 4


def contexto_de_pista(c):
    return {"track_id": c["track"], "rotation": c["turn"], "season": c["season"], "weather": c["weather"],
            "ground_condition": c["condition"], "ground_type": c["ground"], "course_distance": c["distance"],
            "is_basis_distance": 1 if c["distance"] % 400 == 0 else 0, "distance_type": tipo_distancia(c["distance"])}


def skills_de_pista(skills, ctx):
    """Que skills se activan por culpa de esta pista, no por el estilo ni la posicion."""
    por_pista, por_distancia, verdes = [], [], []
    for sid, s in sorted(skills.items()):
        if not s["gl"] or s["r"] > 2 or s.get("neg") or s.get("orig") or not s["cond"]:
            continue
        grupos = [(pre, con) for pre, con, *_ in s["cond"] if cumple(pre, ctx) and cumple(con, ctx)]
        if not grupos:
            continue
        # cada grupo de condiciones exige algo de la pista (todas sus alternativas)
        pide_pista = all(pide(pre, con, DE_PISTA) for pre, con, *_ in s["cond"])
        pide_distancia = all(pide(pre, con, DE_DISTANCIA) for pre, con, *_ in s["cond"])
        if pide_pista:
            por_pista.append(sid)
        elif pide_distancia:
            por_distancia.append(sid)
        if s["fx"] and all(f <= 5 for f in s["fx"]) and (pide_pista or pide_distancia):
            verdes.append(sid)
    return por_pista, por_distancia, verdes


def construir_cm(jp, en, futuros, skills):
    """Un registro por Champions Meeting. La pista sale de GameTora; las skills, de evaluar sus
    condiciones contra esa pista, asi que no depende de ninguna guia."""
    fechas = {c["id"]: (c["start"], c["end"], False) for c in en}
    for f in futuros:
        fechas.setdefault(f["id"], (f["display_start"], f["display_start"] + 6 * 86400, True))
    dia = lambda ts: dt.datetime.fromtimestamp(ts, dt.timezone.utc).date().isoformat()
    lista = []
    for c in sorted(jp, key=lambda c: c["id"]):
        r = c["race"]
        if c["id"] not in fechas:
            continue
        inicio, fin, estimada = fechas[c["id"]]
        por_pista, por_distancia, verdes = skills_de_pista(skills, contexto_de_pista(r))
        lista.append({
            "id": c["id"], "name": c.get("name_en") or c["name"], "start": dia(inicio), "end": dia(fin), "est": estimada,
            "course": {"track": PISTAS.get(r["track"], f"#{r['track']}"), "trackId": r["track"],
                       "surface": "Dirt" if r["ground"] == 2 else "Turf", "distance": r["distance"],
                       "direction": "Left" if r["turn"] == 2 else "Right", "season": ESTACIONES.get(r["season"]),
                       "weather": CLIMAS.get(r["weather"]), "condition": ESTADOS.get(r["condition"])},
            "skills": {"course": por_pista, "distance": por_distancia, "green": verdes},
        })
    return lista


# ---------------------------------------------------------------- principal

def main():
    forzar = "--forzar" in sys.argv
    anterior = leer_anterior()

    print("GameTora y uma.moe...")
    try:
        juego, versiones = datos_del_juego(anterior, forzar)
    except Rechazado as e:
        sys.exit(f"{e}. Se conserva el data.js anterior.")

    datos = {**juego, "groups": leer_grupos()}
    datos["meta"] = {"generated": dt.datetime.now().isoformat(timespec="minutes"),
                     "game": versiones["umamoe"], "sources": versiones}

    def sin_fecha(d):
        limpio = json.loads(json.dumps(d, ensure_ascii=False))
        limpio.get("meta", {}).pop("generated", None)
        return limpio

    if anterior and sin_fecha(anterior) == sin_fecha(datos):
        print("Nada nuevo: data.js queda igual.")
        return

    tmp = SALIDA.with_suffix(".tmp")
    tmp.write_text("window.UMA_DATA=" + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n",
                   encoding="utf-8", newline="\n")
    tmp.replace(SALIDA)

    hoy = dt.date.today().isoformat()
    print(f"Listo: {SALIDA.name} ({SALIDA.stat().st_size // 1024} KB)")
    print(f"  umas Global: {sum(1 for u in datos['umas'] if u['rel'] and u['rel'] <= hoy)} de {len(datos['umas'])}")
    print(f"  cartas Global: {sum(1 for c in datos['cards'] if c['rel'] and c['rel'] <= hoy)} de {len(datos['cards'])}")
    print(f"  habilidades: {len(datos['skills'])} · Champions Meeting: {len(datos['cm'])}")
    cm_texto = json.dumps({"nota": "Generado por actualizar_datos.py a partir de GameTora. skills.course: dependen de la "
                           "pista; skills.distance: piden esta distancia o superficie; skills.green: subidas de stats que "
                           "activan aqui. Son IDs de habilidad.", "cm": datos["cm"]}, ensure_ascii=False, indent=1)
    if not CM_JSON.exists() or CM_JSON.read_text(encoding="utf-8") != cm_texto + "\n":
        CM_JSON.write_text(cm_texto + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
