// Base de datos de cuentas en SQLite. El mismo SQL sirve en Cloudflare y en Node; ejecutar(sql, ...valores) devuelve filas.
export function almacenSQL(ejecutar) {
  ejecutar('CREATE TABLE IF NOT EXISTS perfiles (id TEXT PRIMARY KEY, huella TEXT UNIQUE NOT NULL, codigo TEXT UNIQUE NOT NULL, datos TEXT NOT NULL)');
  const uno = (campo, v) => { const f = ejecutar(`SELECT datos FROM perfiles WHERE ${campo} = ?`, v)[0]; return f ? JSON.parse(f.datos) : null; };
  return {
    porId: v => uno('id', v), porHuella: v => uno('huella', v), porCodigo: v => uno('codigo', v),
    guardar: p => { ejecutar('INSERT INTO perfiles (id, huella, codigo, datos) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET datos = excluded.datos', p.id, p.huella, p.codigo, JSON.stringify(p)); },
  };
}
