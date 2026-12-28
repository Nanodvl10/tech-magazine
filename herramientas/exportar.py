#!/usr/bin/env python3
"""Pasa la base de datos de Tech Magazine a la carpeta datos/ del repositorio.

Uso: python3 herramientas/exportar.py CARPETA
CARPETA tiene un archivo por colección (noticias.jsonl, ediciones.jsonl, radar.jsonl, empresas.jsonl,
fotos.jsonl, sistema.jsonl) con lo que devuelve db_list o db_query con as_file: un documento por línea.
Noticias y ediciones se suman a lo que ya hay; las demás colecciones se sustituyen enteras.
"""
import json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATOS, ARCHIVO = RAIZ / 'datos', RAIZ / 'datos' / 'archivo'

def leer(carpeta, coleccion):
    f = carpeta / f'{coleccion}.jsonl'
    if not f.exists():
        sys.exit(f'Falta {f}')
    docs = [json.loads(l) for l in f.read_text(encoding='utf-8').splitlines() if l.strip()]
    malos = [d.get('id') for d in docs if 'data' not in d]
    if malos:
        sys.exit(f'{coleccion}: documentos sin datos: {malos}')
    return {d['id']: {'id': d['id'], 'data': d['data']} for d in docs}

def escribir(f, x):
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')

def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    c = Path(sys.argv[1])
    nuevos = {k: leer(c, k) for k in ('noticias', 'ediciones', 'radar', 'empresas', 'fotos', 'sistema')}
    if not nuevos['ediciones'] or not nuevos['noticias']:
        sys.exit('No hay ediciones o noticias: no se cambia nada')
    meses = {}
    for f in ARCHIVO.glob('*.json'):
        a = json.loads(f.read_text(encoding='utf-8'))
        meses[f.stem] = {k: {d['id']: d for d in a.get(k, [])} for k in ('noticias', 'ediciones')}
    for k in ('noticias', 'ediciones'):
        for i, d in nuevos[k].items():
            if not re.match(r'\d{4}-\d{2}-\d{2}', i):
                sys.exit(f'{k}: identificador sin fecha: {i}')
            meses.setdefault(i[:7], {'noticias': {}, 'ediciones': {}})[k][i] = d
    todo = {k: {i: d for m in meses.values() for i, d in m[k].items()} for k in ('noticias', 'ediciones')}
    eds = sorted(todo['ediciones'].values(), key=lambda d: d['data']['fecha'], reverse=True)
    falta = [i for i in eds[0]['data']['noticias'] if i not in todo['noticias']]
    if falta:
        sys.exit(f'La última edición cita noticias que no están: {falta}')
    fotos = nuevos['fotos'].values()
    sin = [d['data']['asset'] for d in fotos if not (RAIZ / 'fotos' / f"{d['data']['asset']}.jpg").exists()]
    for m, a in meses.items():
        escribir(ARCHIVO / f'{m}.json', {k: sorted(v.values(), key=lambda d: d['id']) for k, v in a.items()})
    nots = sorted(todo['noticias'].values(), key=lambda d: d['data'].get('tocada', ''), reverse=True)
    escribir(DATOS / 'reciente.json', {'meses': sorted(meses), 'ediciones': eds[:3], 'noticias': nots[:45],
             **{k: list(nuevos[k].values()) for k in ('radar', 'empresas', 'fotos', 'sistema')}})
    print(f"Edición {eds[0]['id']}: {len(eds[0]['data']['noticias'])} noticias. En total, {len(todo['noticias'])} noticias y {len(eds)} ediciones.")
    print('Fotos que faltan en fotos/:', ', '.join(sin) if sin else 'ninguna')

main()
