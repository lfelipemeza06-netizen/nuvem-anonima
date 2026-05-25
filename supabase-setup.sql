-- Execute esse SQL no painel do Supabase (SQL Editor)

CREATE TABLE messages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Habilita segurança por linha
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Qualquer pessoa pode LER as mensagens
CREATE POLICY "Leitura pública" ON messages
  FOR SELECT USING (true);

-- Qualquer pessoa pode INSERIR (máx 400 caracteres, mínimo 1)
CREATE POLICY "Inserção pública anônima" ON messages
  FOR INSERT WITH CHECK (
    char_length(text) >= 1 AND char_length(text) <= 400
  );

-- Habilita real-time para a tabela
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
