// La lista de canciones de una playlist o álbum público, para poder editarla en el juego.
export async function canciones(ruta) {
  const m = ruta.match(/^\/canciones\/(playlist|album)\/([A-Za-z0-9]{10,40})$/); if (!m) return null;
  const r = await fetch(`https://open.spotify.com/embed/${m[1]}/${m[2]}`), t = (await r.text()).match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  let l; try { l = JSON.parse(t[1]).props.pageProps.state.data.entity.trackList; } catch { return []; }
  return (l || []).filter(c => c.isPlayable && /^spotify:track:/.test(c.uri)).map(c => [c.uri, String(c.title), String(c.subtitle || '').replace(/\u00a0/g, ' ')]);
}
