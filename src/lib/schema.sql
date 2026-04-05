CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT,
  condition TEXT,
  storage_location TEXT,
  image_url TEXT,
  play_mechanic TEXT,
  sensory_intensity TEXT,
  age_range TEXT,
  rishaan_suitable TEXT,
  yashu_suitable TEXT,
  supports_joint_play BOOLEAN,
  description TEXT,
  for_rishaan TEXT,
  for_yashu TEXT,
  play_together TEXT,
  aac_vocabulary_domains TEXT[],
  sensory_channels TEXT[],
  last_used_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS items_title_unique ON items (title);

CREATE TABLE IF NOT EXISTS tags ( id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL );

CREATE TABLE IF NOT EXISTS item_tags ( item_id INT REFERENCES items(id) ON DELETE CASCADE, tag_id INT REFERENCES tags(id) ON DELETE CASCADE, PRIMARY KEY (item_id, tag_id) );

CREATE TABLE IF NOT EXISTS skill_domains ( id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL );

CREATE TABLE IF NOT EXISTS item_domains ( item_id INT REFERENCES items(id) ON DELETE CASCADE, domain_id INT REFERENCES skill_domains(id) ON DELETE CASCADE, PRIMARY KEY (item_id, domain_id) );

CREATE TABLE IF NOT EXISTS aac_words ( id SERIAL PRIMARY KEY, item_id INT REFERENCES items(id) ON DELETE CASCADE, word TEXT NOT NULL, icon TEXT );

CREATE TABLE IF NOT EXISTS sessions ( id SERIAL PRIMARY KEY, date DATE NOT NULL, duration_minutes INT, kids_involved TEXT[], notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW() );

CREATE TABLE IF NOT EXISTS session_items ( session_id INT REFERENCES sessions(id) ON DELETE CASCADE, item_id INT REFERENCES items(id) ON DELETE CASCADE, PRIMARY KEY (session_id, item_id) );

CREATE TABLE IF NOT EXISTS session_outcomes ( id SERIAL PRIMARY KEY, session_id INT REFERENCES sessions(id) ON DELETE CASCADE UNIQUE, engagement_rating INT CHECK (engagement_rating BETWEEN 1 AND 5), regulation_success TEXT, language_attempts TEXT[] );

CREATE INDEX IF NOT EXISTS items_search_idx ON items USING GIN( to_tsvector('english', title || ' ' || COALESCE(description,'') || ' ' || COALESCE(play_mechanic,'')) );
