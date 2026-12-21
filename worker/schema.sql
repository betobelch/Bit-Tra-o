-- Banco D1 do contador de visitas (binding DB do Worker "any").
-- Aplicar: npx wrangler d1 execute bittraco-visitas --remote --file worker/schema.sql

-- Uma linha por pessoa por dia. "visitante" é um código embaralhado do IP com um
-- sal aleatório do dia; o sal é apagado no dia seguinte, então não dá para
-- voltar ao IP. Nenhum IP é gravado.
CREATE TABLE IF NOT EXISTS visitantes (
  dia TEXT NOT NULL,            -- AAAA-MM-DD, horário de Brasília
  visitante TEXT NOT NULL,
  pais TEXT NOT NULL DEFAULT '', -- código do país informado pela Cloudflare (BR, PT...)
  origem TEXT NOT NULL DEFAULT '', -- site de onde veio (google.com, linkedin.com) ou '' = direto
  pagina TEXT NOT NULL DEFAULT '', -- primeira página vista no dia
  PRIMARY KEY (dia, visitante)
);

-- Visualizações de cada página por dia.
CREATE TABLE IF NOT EXISTS paginas (
  dia TEXT NOT NULL,
  caminho TEXT NOT NULL,
  vistas INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, caminho)
);

-- Sal do dia (só o de hoje fica guardado).
CREATE TABLE IF NOT EXISTS sais (
  dia TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
